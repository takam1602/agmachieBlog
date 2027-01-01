import initial from '../../data/catalogs.json'
import { githubHeaders, repoApiUrl } from './githubNotes'
import { getGithubWriteConfigError } from './githubNotesAuth'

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
}

export class InvalidPair extends Error {}
export class CatalogConflict extends Error {}
export class CatalogMissing extends Error {}

export type Details = Pick<Catalog, 'maker' | 'model' | 'version' | 'comment'> & { category: string }

export function details(item: Catalog): Details {
  const { maker, model, category = '', version, comment } = item
  return { maker, model, category, version, comment }
}

export function parseDetails(value: unknown): Details | null {
  if (!value || typeof value !== 'object') return null
  const fields = value as Record<string, unknown>
  for (const [key, limit] of Object.entries({ ...limits, category: 200 })) {
    const field = fields[key]
    if (typeof field !== 'string' || field.length > limit) return null
  }
  return details(fields as Catalog)
}

function sameDetails(a: Catalog, b: Details) {
  return JSON.stringify(details(a)) === JSON.stringify(b)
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
    entries.set(item.id, category === undefined ? item : { ...item, category })
  }
  // A front may already exist from an earlier upload or a previous batch.
  const paired = new Set<string>()
  for (const { frontId } of entries.values()) {
    if (!frontId) continue
    const front = entries.get(frontId)
    if (!front || front.frontId || paired.has(frontId)) throw new InvalidPair('Invalid catalog pairing')
    paired.add(frontId)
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

export async function listCatalogs() {
  if (!getGithubWriteConfigError()) {
    try {
      return (await readIndex()).items
    } catch (error) {
      console.warn('Showing bundled catalog snapshot', error instanceof Error ? error.message : '')
    }
  }
  return initial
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

export async function latestDetails() {
  const { items } = await readIndex()
  return items.map(item => ({ id: item.id, ...details(item) }))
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
