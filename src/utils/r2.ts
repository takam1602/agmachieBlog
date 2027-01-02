import crypto from 'node:crypto'

export function getR2ConfigError() {
  if (!process.env.CLOUDFLARE_ACCOUNT_ID) return 'CLOUDFLARE_ACCOUNT_ID is required.'
  if (!process.env.CLOUDFLARE_R2_ACCESS_KEY_ID) return 'CLOUDFLARE_R2_ACCESS_KEY_ID is required.'
  if (!process.env.CLOUDFLARE_R2_SECRET_ACCESS_KEY) return 'CLOUDFLARE_R2_SECRET_ACCESS_KEY is required.'
  if (!process.env.CLOUDFLARE_R2_BUCKET) return 'CLOUDFLARE_R2_BUCKET is required.'
  if (!process.env.CLOUDFLARE_R2_PUBLIC_BASE_URL) return 'CLOUDFLARE_R2_PUBLIC_BASE_URL is required.'
  return null
}

function hash(value: crypto.BinaryLike) {
  return crypto.createHash('sha256').update(value).digest('hex')
}

function hmac(key: crypto.BinaryLike | crypto.KeyObject, value: string) {
  return crypto.createHmac('sha256', key).update(value).digest()
}

function encodePathPart(value: string) {
  return encodeURIComponent(value).replace(/[!'()*]/g, (char) => '%' + char.charCodeAt(0).toString(16).toUpperCase())
}

export function publicUrl(key: string) {
  const baseUrl = (process.env.CLOUDFLARE_R2_PUBLIC_BASE_URL as string).replace(/\/+$/g, '')
  return baseUrl + '/' + key.split('/').map(encodePathPart).join('/')
}

// The inverse of publicUrl. Refuses anything outside our own bucket.
export function keyFromPublicUrl(value: string) {
  const base = publicUrl('')
  if (!value.startsWith(base) || /[?#]/.test(value)) throw new Error('Image is not in the R2 bucket')
  const key = decodeURIComponent(value.slice(base.length))
  if (!key || key.split('/').some(part => !part || part === '.' || part === '..')) throw new Error('Invalid R2 key')
  return key
}

async function r2Request(method: 'PUT' | 'DELETE', key: string, body?: Buffer, contentType?: string) {
  const accountId = process.env.CLOUDFLARE_ACCOUNT_ID as string
  const accessKeyId = process.env.CLOUDFLARE_R2_ACCESS_KEY_ID as string
  const secretAccessKey = process.env.CLOUDFLARE_R2_SECRET_ACCESS_KEY as string
  const bucket = process.env.CLOUDFLARE_R2_BUCKET as string
  const region = 'auto'
  const service = 's3'
  const host = accountId + '.r2.cloudflarestorage.com'
  const canonicalUri = '/' + encodePathPart(bucket) + '/' + key.split('/').map(encodePathPart).join('/')
  const url = 'https://' + host + canonicalUri
  const now = new Date()
  const amzDate = now.toISOString().replace(/[:-]|\.\d{3}/g, '')
  const dateStamp = amzDate.slice(0, 8)
  const payloadHash = hash(body ?? '')
  const credentialScope = dateStamp + '/' + region + '/' + service + '/aws4_request'
  const signedHeaders = 'host;x-amz-content-sha256;x-amz-date'
  const canonicalHeaders = [
    'host:' + host,
    'x-amz-content-sha256:' + payloadHash,
    'x-amz-date:' + amzDate,
    '',
  ].join('\n')
  const canonicalRequest = [
    method,
    canonicalUri,
    '',
    canonicalHeaders,
    signedHeaders,
    payloadHash,
  ].join('\n')
  const stringToSign = [
    'AWS4-HMAC-SHA256',
    amzDate,
    credentialScope,
    hash(canonicalRequest),
  ].join('\n')
  const signingKey = hmac(
    hmac(hmac(hmac('AWS4' + secretAccessKey, dateStamp), region), service),
    'aws4_request',
  )
  const signature = crypto.createHmac('sha256', signingKey).update(stringToSign).digest('hex')
  const authorization = [
    'AWS4-HMAC-SHA256 Credential=' + accessKeyId + '/' + credentialScope,
    'SignedHeaders=' + signedHeaders,
    'Signature=' + signature,
  ].join(', ')

  return fetch(url, {
    method,
    headers: {
      Authorization: authorization,
      ...(contentType && { 'Content-Type': contentType }),
      ...(body && { 'Content-Length': String(body.length) }),
      'x-amz-content-sha256': payloadHash,
      'x-amz-date': amzDate,
    },
    body,
  })
}

export function putR2Object(input: { key: string; body: Buffer; contentType: string }) {
  return r2Request('PUT', input.key, input.body, input.contentType)
}

// Deleting an object that is already gone also succeeds, so this is safe to retry.
export async function deleteR2Object(key: string) {
  const response = await r2Request('DELETE', key)
  if (!response.ok && response.status !== 404) throw new Error('R2 delete failed: ' + response.status)
}
