import initial from '../../data/catalogs.json'
import { githubHeaders, repoApiUrl } from './githubNotes'
import { getGithubWriteConfigError } from './githubNotesAuth'
import { deleteR2Object, keyFromPublicUrl } from './r2'

export type Visibility = 'public' | 'private'

export type Catalog = {
  id: string
  maker: string
  model: string
  category?: string
  version: string
  comment: string
  url: string
  thumb: string
  frontId?: string
  // Omitted means public.
  visibility?: Visibility
}

export class InvalidPair extends Error {}
export class CatalogConflict extends Error {}
export class CatalogMissing extends Error {}

export type Details = Pick<Catalog, 'maker' | 'model' | 'version' | 'comment' | 'visibility'> & { category: string }

export function details(item: Catalog): Details {
  const { maker, model, category = '', version, comment, visibility } = item
  return { maker, model, category, version, comment, ...(visibility && { visibility }) }
}

function isVisibility(value: unknown): value is Visibility {
  return value === 'public' || value === 'private'
}

// A back is hidden with its cover even if only the cover carries the label.
export function publicCatalogs(items: Catalog[]) {
  const hidden = new Set(items.filter(item => item.visibility === 'private').map(item => item.id))
  return items.filter(item => !hidden.has(item.id) && !(item.frontId && hidden.has(item.frontId)))
}

export function parseDetails(value: unknown): Details | null {
  if (!value || typeof value !== 'object') return null
  const fields = value as Record<string, unknown>
  for (const [key, limit] of Object.entries({ ...limits, category: 200 })) {
    const field = fields[key]
    if (typeof field !== 'string' || field.length > limit) return null
  }
  if (fields.visibility !== undefined && !isVisibility(fields.visibility)) return null
  return details(fields as Catalog)
}

function sameDetails(a: Catalog, b: Details) {
  // Desktop scanners do not send visibility. Only compare it when the caller knows it.
  if (b.visibility && b.visibility !== (a.visibility ?? 'public')) return false
  return JSON.stringify({ ...details(a), visibility: undefined }) === JSON.stringify({ ...b, visibility: undefined })
}

export function editCatalog(items: Catalog[], id: string, before: Details, after: Details) {
  const cover = items.find(item => item.id === id && !item.frontId)
  if (!cover) throw new CatalogMissing()
  // Only metadata can change here. Keep both sides and all image links intact.
  return items.map(item => {
    if (item.id !== id && item.frontId !== id) return item
    if (!sameDetails(item, before) && !sameDetails(item, after)) throw new CatalogConflict()
    return { ...item, ...after }
  })
}

// Removes the cover and its back together.
export function removeCatalog(items: Catalog[], id: string, before: Details) {
  const cover = items.find(item => item.id === id && !item.frontId)
  if (!cover) throw new CatalogMissing()
  if (!sameDetails(cover, before)) throw new CatalogConflict()
  return items.filter(item => item.id !== id && item.frontId !== id)
}

const file = 'data/catalogs.json'
const limits = { maker: 200, model: 300, version: 200, comment: 4000 }

function publicImage(value: unknown, base: URL) {
  if (typeof value !== 'string' || value.length > 1500) return false
  try {
    const url = new URL(value)
    return url.protocol === 'https:' && url.origin === base.origin &&
      !url.username && !url.password && !url.search && !url.hash &&
      url.pathname.startsWith(base.pathname.replace(/\/+$/, '') + '/') &&
      /\.jpe?g$/i.test(url.pathname)
  } catch {
    return false
  }
}

export function parseBatch(value: unknown, base: URL): Catalog[] | null {
  if (!Array.isArray(value) || value.length === 0 || value.length > 100) return null
  const ids = new Set<string>()
  const result: Catalog[] = []
  for (const row of value) {
    if (!row || typeof row.id !== 'string' || !/^[0-9a-f]{32}$/.test(row.id) ||
        ids.has(row.id) || !publicImage(row.url, base) || !publicImage(row.thumb, base)) return null
    for (const [field, limit] of Object.entries(limits)) {
      if (typeof row[field] !== 'string' || row[field].length > limit) return null
    }
    const { id, maker, model, version, comment, url, thumb } = row
    const item: Catalog = { id, maker, model, version, comment, url, thumb }
    if (row.category !== undefined) {
      if (typeof row.category !== 'string' || row.category.length > 200) return null
      item.category = row.category.trim()
    }
    if (row.visibility !== undefined) {
      if (!isVisibility(row.visibility)) return null
      item.visibility = row.visibility
    }
    if (row.frontId !== undefined) {
      if (typeof row.frontId !== 'string' || !/^[0-9a-f]{32}$/.test(row.frontId) || row.frontId === id) return null
      item.frontId = row.frontId
    }
    ids.add(id)
    result.push(item)
  }
  return result
}

// Preserve scan order and other libraries' entries. Retrying an identical batch is a no-op.
export function mergeCatalogs(current: Catalog[], updates: Catalog[]) {
  const entries = new Map(current.map(item => [item.id, item]))
  for (const item of updates) {
    // Older scanners omit category. An explicit empty string clears it.
    const category = item.category ?? entries.get(item.id)?.category
    // Likewise, a re-sync without visibility must never republish a private catalog.
    const visibility = item.visibility ?? entries.get(item.id)?.visibility
    entries.set(item.id, {
      ...item,
      ...(category !== undefined && { category }),
      ...(visibility && { visibility }),
    })
  }
  // A front may already exist from an earlier upload or a previous batch.
  const updatedIds = new Set(updates.map(item => item.id))
  const paired = new Set<string>()
  for (const item of entries.values()) {
    const { frontId } = item
    if (!frontId) continue
    const front = entries.get(frontId)
    // Some older backs lost their covers. Preserve them without blocking unrelated uploads.
    // A submitted back still requires a cover, even when its ID already exists.
    if (!front && !updatedIds.has(item.id)) continue
    if (!front || front.frontId || paired.has(frontId)) throw new InvalidPair('Invalid catalog pairing')
    paired.add(frontId)
    // The cover decides the label for both sides.
    if ((front.visibility ?? 'public') !== (item.visibility ?? 'public')) {
      entries.set(item.id, { ...item, visibility: front.visibility ?? 'public' })
    }
  }
  return Array.from(entries.values())
}

async function readIndex() {
  const url = repoApiUrl('contents/' + file)
  const branch = process.env.GITHUB_REPO_BRANCH
  if (branch) url.searchParams.set('ref', branch)
  const options = { headers: githubHeaders(), cache: 'no-store' } as const
  const response = await fetch(url, options)
  if (!response.ok) throw new Error('Catalog read failed: ' + response.status)
  const meta = await response.json()
  if (!meta.sha) throw new Error('Missing catalog revision')
  let source = meta
  if (meta.encoding === 'none') {
    const blob = await fetch(repoApiUrl('git/blobs/' + meta.sha), options)
    if (!blob.ok) throw new Error('Catalog blob read failed: ' + blob.status)
    source = await blob.json()
  }
  if (source.encoding !== 'base64' || !source.content) throw new Error('Missing catalog data')
  const items: Catalog[] = JSON.parse(Buffer.from(source.content, 'base64').toString('utf8'))
  if (!Array.isArray(items) || new Set(items.map(i => i.id)).size !== items.length) {
    throw new Error('Invalid catalog index')
  }
  return { items, sha: meta.sha }
}

export async function listCatalogs(includePrivate: boolean) {
  const items = await loadCatalogs()
  return includePrivate ? items : publicCatalogs(items)
}

// The home page is static, so it uses the index bundled with each deployment.
export function recentCatalogs(limit: number) {
  return bundledTiles().slice(-limit).reverse()
}

export function catalogTiles(ids: string[]) {
  const wanted = new Set(ids)
  return bundledTiles().filter(item => wanted.has(item.id))
}

function bundledTiles() {
  return publicCatalogs(initial as Catalog[]).filter(item => !item.frontId)
    .map(({ id, maker, model, thumb }) => ({ id, maker, model, thumb }))
}

async function loadCatalogs(): Promise<Catalog[]> {
  if (!getGithubWriteConfigError()) {
    try {
      return (await readIndex()).items
    } catch (error) {
      console.warn('Showing bundled catalog snapshot', error instanceof Error ? error.message : '')
    }
  }
  return initial as Catalog[]
}

export async function saveCatalogs(updates: Catalog[], previous?: Map<string, Details>) {
  return writeIndex(items => {
    if (previous) {
      const stored = new Map(items.map(item => [item.id, item]))
      for (const item of updates) {
        const old = stored.get(item.id)
        const base = previous.get(item.id)
        if (old && !sameDetails(old, details(item)) && (!base || !sameDetails(old, base))) {
          throw new CatalogConflict()
        }
      }
    }
    return mergeCatalogs(items, updates)
  }, 'Sync catalog library (' + updates.length + ')')
}

export async function saveDetails(id: string, before: Details, after: Details) {
  return writeIndex(items => editCatalog(items, id, before, after), 'Update catalog details')
}

export async function deleteCatalog(id: string, before: Details) {
  const { items } = await readIndex()
  const kept = removeCatalog(items, id, before)
  const inUse = new Set(kept.flatMap(item => [item.url, item.thumb]))
  const keys = items.filter(item => !kept.includes(item)).flatMap(item => [item.url, item.thumb])
    .filter(url => !inUse.has(url)).map(keyFromPublicUrl)
  // Images go first. If anything fails, the entry is still listed and deletion can be retried.
  await Promise.all(keys.map(deleteR2Object))
  await writeIndex(current => removeCatalog(current, id, before), 'Delete catalog')
}

export async function latestDetails(includePrivate: boolean) {
  const { items } = await readIndex()
  return (includePrivate ? items : publicCatalogs(items)).map(item => ({ id: item.id, ...details(item) }))
}

async function writeIndex(update: (items: Catalog[]) => Catalog[], message: string) {
  for (let attempt = 0; attempt < 3; attempt++) {
    // Never write from the bundled fallback. Merge against the latest GitHub revision.
    const { items, sha } = await readIndex()
    const merged = update(items)
    if (JSON.stringify(items) === JSON.stringify(merged)) return
    const response = await fetch(repoApiUrl('contents/' + file), {
      method: 'PUT',
      headers: { ...githubHeaders(), 'Content-Type': 'application/json' },
      body: JSON.stringify({
        message,
        content: Buffer.from(JSON.stringify(merged, null, 2) + '\n').toString('base64'),
        sha,
        branch: process.env.GITHUB_REPO_BRANCH,
      }),
    })
    if (response.ok) return
    if (![409, 422].includes(response.status)) throw new Error('Catalog write failed: ' + response.status)
  }
  throw new Error('Concurrent catalog edits')
}
