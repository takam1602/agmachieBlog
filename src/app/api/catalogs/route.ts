import { NextResponse } from 'next/server'
import { InvalidPair, parseBatch, saveCatalogs } from '@/utils/catalogs'
import { getGithubNotesUser, getGithubWriteConfigError, isAllowedGithubLogin } from '@/utils/githubNotesAuth'

export const runtime = 'nodejs'

export async function POST(req: Request) {
  const user = await getGithubNotesUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  if (!isAllowedGithubLogin(user.login)) return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
  const base = process.env.CLOUDFLARE_R2_PUBLIC_BASE_URL
  if (!base || getGithubWriteConfigError()) {
    return NextResponse.json({ error: 'Catalog publishing is not configured' }, { status: 503 })
  }
  if (req.headers.get('content-type')?.split(';')[0] !== 'application/json') {
    return NextResponse.json({ error: 'Expected JSON' }, { status: 415 })
  }
  const body = await req.json().catch(() => null)
  const updates = parseBatch(body?.items, new URL(base))
  if (!updates) return NextResponse.json({ error: 'Invalid catalog entries' }, { status: 400 })
  try {
    await saveCatalogs(updates)
    return NextResponse.json({ saved: updates.map(item => item.id) })
  } catch (error) {
    if (error instanceof InvalidPair) return NextResponse.json({ error: 'Invalid catalog pairing' }, { status: 400 })
    console.error('Catalog synchronization failed', error instanceof Error ? error.message : '')
    return NextResponse.json({ error: 'Catalog save failed' }, { status: 502 })
  }
}
