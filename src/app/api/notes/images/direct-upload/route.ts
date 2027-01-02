import crypto from 'node:crypto'

import { NextResponse } from 'next/server'

import { getGithubNotesUser } from '@/utils/githubNotesAuth'
import { getR2ConfigError, publicUrl, putR2Object } from '@/utils/r2'

export const runtime = 'nodejs'

function sanitizeFilename(filename: string) {
  const cleaned = filename
    .trim()
    .replace(/[/\\?%*:|"<>]/g, '-')
    .replace(/\s+/g, '-')
    .slice(0, 120)
  return cleaned || 'image'
}

function createObjectKey(filename: string) {
  const now = new Date()
  const year = String(now.getUTCFullYear())
  const month = String(now.getUTCMonth() + 1).padStart(2, '0')
  const prefix = (process.env.CLOUDFLARE_R2_PREFIX || 'notes').replace(/^\/+|\/+$/g, '')
  return prefix + '/' + year + '/' + month + '/' + crypto.randomUUID() + '-' + sanitizeFilename(filename)
}

export async function POST(req: Request) {
  const user = await getGithubNotesUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const configError = getR2ConfigError()
  if (configError) return NextResponse.json({ error: configError }, { status: 500 })

  const form = await req.formData().catch(() => null)
  const file = form?.get('file')
  if (!(file instanceof File)) {
    return NextResponse.json({ error: 'Image file is required.' }, { status: 400 })
  }
  if (!file.type.startsWith('image/')) {
    return NextResponse.json({ error: 'Only image uploads are allowed.' }, { status: 400 })
  }

  const maxBytes = Number(process.env.CLOUDFLARE_R2_MAX_BYTES || 10 * 1024 * 1024)
  if (file.size > maxBytes) {
    return NextResponse.json({ error: 'Image is too large. Max ' + Math.floor(maxBytes / 1024 / 1024) + ' MB.' }, { status: 400 })
  }

  const key = createObjectKey(file.name)
  const buffer = Buffer.from(await file.arrayBuffer())
  const response = await putR2Object({
    key,
    body: buffer,
    contentType: file.type || 'application/octet-stream',
  })

  if (!response.ok) {
    const detail = await response.text().catch(() => '')
    return NextResponse.json(
      { error: 'Failed to upload image to R2: ' + response.status + ' ' + detail.slice(0, 200) },
      { status: 400 },
    )
  }

  return NextResponse.json({
    key,
    imageUrl: publicUrl(key),
  })
}
