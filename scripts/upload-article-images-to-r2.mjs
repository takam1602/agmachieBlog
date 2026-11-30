#!/usr/bin/env node
/**
 * 記事フォルダの Markdown が相対参照している画像を Cloudflare R2 にアップロードし、
 * Markdown 内の参照を R2 の公開 URL に書き換える。
 *
 *   node scripts/upload-article-images-to-r2.mjs <記事フォルダ> <R2プレフィックス>           # ドライラン
 *   node scripts/upload-article-images-to-r2.mjs <記事フォルダ> <R2プレフィックス> --apply   # 実行
 *
 *   例: node scripts/upload-article-images-to-r2.mjs content/ag/china docs/ciame2026 --apply
 *
 * オプション:
 *   --file <name>   対象の Markdown（既定 index.md）
 *   --overwrite     R2 に同じキーが既にあっても上書きする（既定はスキップ）
 *
 * ローカルの画像ファイルは削除しない。表示を確認してから手動で削除すること。
 * 必要な環境変数は scripts/migrate-docs-to-r2.mjs と同じ（.env.local から読み込む）。
 */

import crypto from 'node:crypto'
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, join, normalize, relative, resolve, sep } from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = join(fileURLToPath(import.meta.url), '..', '..')

const CONTENT_TYPES = {
  png: 'image/png',
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  gif: 'image/gif',
  webp: 'image/webp',
  avif: 'image/avif',
  svg: 'image/svg+xml',
}

function parseArgs() {
  const args = process.argv.slice(2)
  const opts = { apply: false, overwrite: false, file: 'index.md', positional: [] }
  for (let i = 0; i < args.length; i++) {
    const a = args[i]
    if (a === '--apply') opts.apply = true
    else if (a === '--overwrite') opts.overwrite = true
    else if (a === '--file') opts.file = args[++i]
    else opts.positional.push(a)
  }
  if (opts.positional.length !== 2) {
    console.error('使い方: node scripts/upload-article-images-to-r2.mjs <記事フォルダ> <R2プレフィックス> [--apply] [--file index.md] [--overwrite]')
    process.exit(1)
  }
  opts.dir = resolve(opts.positional[0])
  opts.prefix = opts.positional[1].replace(/^\/+|\/+$/g, '')
  return opts
}

function loadEnvLocal() {
  let text
  try {
    text = readFileSync(join(ROOT, '.env.local'), 'utf8')
  } catch {
    return
  }
  for (const line of text.split(/\r?\n/)) {
    const m = line.match(/^\s*(?:export\s+)?([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*)$/)
    if (!m) continue
    let value = m[2].trim()
    if (/^(['"]).*\1$/s.test(value)) value = value.slice(1, -1)
    else value = value.replace(/\s+#.*$/, '').trim()
    if (process.env[m[1]] === undefined) process.env[m[1]] = value
  }
}

function requireEnv() {
  const missing = [
    'CLOUDFLARE_ACCOUNT_ID',
    'CLOUDFLARE_R2_ACCESS_KEY_ID',
    'CLOUDFLARE_R2_SECRET_ACCESS_KEY',
    'CLOUDFLARE_R2_BUCKET',
    'CLOUDFLARE_R2_PUBLIC_BASE_URL',
  ].filter((k) => !process.env[k])
  if (missing.length) {
    console.error('環境変数が不足しています: ' + missing.join(', '))
    process.exit(1)
  }
}

/* ---------- R2 (S3 互換) SigV4 ---------- */

const hash = (v) => crypto.createHash('sha256').update(v).digest('hex')
const hmac = (k, v) => crypto.createHmac('sha256', k).update(v).digest()
const encodePathPart = (v) =>
  encodeURIComponent(v).replace(/[!'()*]/g, (c) => '%' + c.charCodeAt(0).toString(16).toUpperCase())
const encodeKey = (key) => key.split('/').map(encodePathPart).join('/')

function publicUrl(key) {
  return process.env.CLOUDFLARE_R2_PUBLIC_BASE_URL.replace(/\/+$/g, '') + '/' + encodeKey(key)
}

async function r2Request(method, key, body, contentType) {
  const accountId = process.env.CLOUDFLARE_ACCOUNT_ID
  const accessKeyId = process.env.CLOUDFLARE_R2_ACCESS_KEY_ID
  const secretAccessKey = process.env.CLOUDFLARE_R2_SECRET_ACCESS_KEY
  const bucket = process.env.CLOUDFLARE_R2_BUCKET
  const region = 'auto'
  const service = 's3'
  const host = accountId + '.r2.cloudflarestorage.com'
  const canonicalUri = '/' + encodePathPart(bucket) + '/' + encodeKey(key)
  const amzDate = new Date().toISOString().replace(/[:-]|\.\d{3}/g, '')
  const dateStamp = amzDate.slice(0, 8)
  const payloadHash = hash(body ?? Buffer.alloc(0))
  const credentialScope = dateStamp + '/' + region + '/' + service + '/aws4_request'
  const signedHeaders = 'host;x-amz-content-sha256;x-amz-date'
  const canonicalHeaders = ['host:' + host, 'x-amz-content-sha256:' + payloadHash, 'x-amz-date:' + amzDate, ''].join('\n')
  const canonicalRequest = [method, canonicalUri, '', canonicalHeaders, signedHeaders, payloadHash].join('\n')
  const stringToSign = ['AWS4-HMAC-SHA256', amzDate, credentialScope, hash(canonicalRequest)].join('\n')
  const signingKey = hmac(hmac(hmac(hmac('AWS4' + secretAccessKey, dateStamp), region), service), 'aws4_request')
  const signature = crypto.createHmac('sha256', signingKey).update(stringToSign).digest('hex')
  const headers = {
    Authorization: `AWS4-HMAC-SHA256 Credential=${accessKeyId}/${credentialScope}, SignedHeaders=${signedHeaders}, Signature=${signature}`,
    'x-amz-content-sha256': payloadHash,
    'x-amz-date': amzDate,
  }
  if (body) {
    headers['Content-Type'] = contentType || 'application/octet-stream'
    headers['Content-Length'] = String(body.length)
  }
  return fetch('https://' + host + canonicalUri, { method, headers, body: body ?? undefined })
}

/* ---------- メイン ---------- */

async function main() {
  const opts = parseArgs()
  loadEnvLocal()
  requireEnv()

  const mdPath = join(opts.dir, opts.file)
  const text = readFileSync(mdPath, 'utf8')

  // Markdown 画像 ![alt](path "title") と <img src="path"> の相対パスを拾う
  const pattern = /(!\[[^\]]*\]\()([^)\s]+)((?:\s+"[^"]*")?\))|(<img\b[^>]*?\bsrc=["'])([^"']+)(["'])/g
  const targets = new Map() // 元パス -> { file, key, url }
  for (const m of text.matchAll(pattern)) {
    const ref = m[2] ?? m[5]
    if (/^(?:[a-z][a-z0-9+.-]*:|\/\/|\/|#)/i.test(ref)) continue // 絶対URL・ルート相対は対象外
    let decoded
    try {
      decoded = decodeURIComponent(ref)
    } catch {
      decoded = ref
    }
    const file = normalize(join(opts.dir, decoded))
    const rel = relative(opts.dir, file)
    if (rel.startsWith('..')) {
      console.error('記事フォルダ外の参照はスキップ: ' + ref)
      continue
    }
    const ext = (file.split('.').pop() || '').toLowerCase()
    if (!CONTENT_TYPES[ext]) continue
    // images/IMG_1.jpeg -> <prefix>/IMG_1.jpeg（images/ 以下の階層は保持）
    const subPath = rel.split(sep).slice(rel.split(sep)[0] === 'images' ? 1 : 0).join('/')
    const key = opts.prefix + '/' + subPath
    targets.set(ref, { file, key, url: publicUrl(key), contentType: CONTENT_TYPES[ext] })
  }

  if (targets.size === 0) {
    console.log('相対参照の画像は見つかりませんでした。')
    return
  }

  const missing = [...targets.values()].filter((t) => !existsSync(t.file))
  if (missing.length) {
    console.error('ローカルに存在しない画像があります:')
    for (const t of missing) console.error('  ' + t.file)
    process.exit(1)
  }

  console.log(`${opts.apply ? '' : '[ドライラン] '}${targets.size} 件`)
  for (const [ref, t] of targets) console.log(`  ${ref}\n    -> ${t.url}`)

  if (!opts.apply) {
    console.log('\n--apply を付けると、アップロードと参照の書き換えを行います。')
    return
  }

  for (const [ref, t] of targets) {
    if (!opts.overwrite) {
      const head = await r2Request('HEAD', t.key)
      if (head.ok) {
        console.log(`既存のためスキップ: ${t.key}（上書きは --overwrite）`)
        continue
      }
    }
    const body = readFileSync(t.file)
    const res = await r2Request('PUT', t.key, body, t.contentType)
    if (!res.ok) {
      console.error(`アップロード失敗: ${ref} (${res.status}) ${await res.text()}`)
      process.exit(1)
    }
    console.log(`アップロード: ${t.key} (${(body.length / 1024).toFixed(0)} KB)`)
  }

  const next = text.replace(pattern, (whole, a1, p1, a3, b1, p2, b3) => {
    const ref = p1 ?? p2
    const t = targets.get(ref)
    if (!t) return whole
    return p1 !== undefined ? a1 + t.url + a3 : b1 + t.url + b3
  })
  writeFileSync(mdPath, next)
  console.log(`\n${relative(ROOT, mdPath)} の参照を書き換えました。ローカルの画像は削除していません。`)
}

main().catch((err) => {
  console.error(err)
  process.exit(1)
})
