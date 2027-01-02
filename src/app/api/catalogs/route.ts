import { NextResponse } from 'next/server'
import { CatalogConflict, CatalogMissing, InvalidPair, deleteCatalog, latestDetails, parseBatch, parseDetails, saveCatalogs, saveDetails, type Details } from '@/utils/catalogs'
import { getR2ConfigError } from '@/utils/r2'
import { getGithubNotesUser, getGithubWriteConfigError, isAllowedGithubLogin, isGithubEditor } from '@/utils/githubNotesAuth'

export const runtime = 'nodejs'

export async function GET() {
  try {
    // Desktop synchronization needs only text fields and IDs. Private entries require an editor session.
    return NextResponse.json({ items: await latestDetails(await isGithubEditor()) }, { headers: { 'Cache-Control': 'no-store' } })
  } catch {
    return NextResponse.json({ error: 'Catalog unavailable' }, { status: 503 })
  }
}

async function authorize(req: Request) {
  const user = await getGithubNotesUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  if (!isAllowedGithubLogin(user.login)) return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
  if (getGithubWriteConfigError()) {
    return NextResponse.json({ error: 'Catalog publishing is not configured' }, { status: 503 })
  }
  if (req.headers.get('content-type')?.split(';')[0] !== 'application/json') {
    return NextResponse.json({ error: 'Expected JSON' }, { status: 415 })
  }
  return null
}

export async function PATCH(req: Request) {
  const denied = await authorize(req)
  if (denied) return denied
  const body = await req.json().catch(() => null)
  const before = parseDetails(body?.before)
  const after = parseDetails(body?.after)
  if (typeof body?.id !== 'string' || !/^[0-9a-f]{32}$/.test(body.id) || !before || !after) {
    return NextResponse.json({ error: 'Invalid details' }, { status: 400 })
  }
  try {
    after.category = after.category.trim()
    await saveDetails(body.id, before, after)
    return NextResponse.json({ id: body.id, details: after })
  } catch (error) {
    if (error instanceof CatalogMissing) return NextResponse.json({ error: 'Not found' }, { status: 404 })
    if (error instanceof CatalogConflict) return NextResponse.json({ error: 'Conflict' }, { status: 409 })
    return NextResponse.json({ error: 'Save failed' }, { status: 502 })
  }
}

export async function DELETE(req: Request) {
  const denied = await authorize(req)
  if (denied) return denied
  if (getR2ConfigError()) return NextResponse.json({ error: 'R2 unavailable' }, { status: 503 })
  const body = await req.json().catch(() => null)
  const before = parseDetails(body?.before)
  if (typeof body?.id !== 'string' || !/^[0-9a-f]{32}$/.test(body.id) || !before) {
    return NextResponse.json({ error: 'Invalid request' }, { status: 400 })
  }
  try {
    await deleteCatalog(body.id, before)
    return NextResponse.json({ deleted: body.id })
  } catch (error) {
    if (error instanceof CatalogMissing) return NextResponse.json({ error: 'Not found' }, { status: 404 })
    if (error instanceof CatalogConflict) return NextResponse.json({ error: 'Conflict' }, { status: 409 })
    console.error('Catalog deletion failed', error instanceof Error ? error.message : '')
    return NextResponse.json({ error: 'Delete failed' }, { status: 502 })
  }
}

export async function POST(req: Request) {
  const denied = await authorize(req)
  if (denied) return denied
  const base = process.env.CLOUDFLARE_R2_PUBLIC_BASE_URL
  if (!base) return NextResponse.json({ error: 'R2 unavailable' }, { status: 503 })
  const body = await req.json().catch(() => null)
  const updates = parseBatch(body?.items, new URL(base))
  if (!updates) return NextResponse.json({ error: 'Invalid catalog entries' }, { status: 400 })
  const previous = new Map<string, Details>()
  if (body.previous !== undefined) {
    if (!Array.isArray(body.previous) || body.previous.length > 100) {
      return NextResponse.json({ error: 'Invalid previous entries' }, { status: 400 })
    }
    for (const entry of body.previous) {
      const fields = parseDetails(entry)
      if (!fields || typeof entry.id !== 'string') return NextResponse.json({ error: 'Invalid previous entry' }, { status: 400 })
      previous.set(entry.id, fields)
    }
  }
  try {
    await saveCatalogs(updates, body.previous === undefined ? undefined : previous)
    return NextResponse.json({ saved: updates.map(item => item.id) })
  } catch (error) {
    if (error instanceof CatalogConflict) return NextResponse.json({ error: 'Conflict' }, { status: 409 })
    if (error instanceof InvalidPair) return NextResponse.json({ error: 'Invalid catalog pairing' }, { status: 400 })
    console.error('Catalog synchronization failed', error instanceof Error ? error.message : '')
    return NextResponse.json({ error: 'Catalog save failed' }, { status: 502 })
  }
}
