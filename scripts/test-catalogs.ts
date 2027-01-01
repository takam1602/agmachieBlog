import assert from 'node:assert/strict'
const initial = [{
  id: '1'.repeat(32), maker: 'Test', model: 'JD', version: '', comment: '',
  url: 'https://assets.example.org/scan.jpg', thumb: 'https://assets.example.org/thumb.jpg'
}]
import { parseBatch, mergeCatalogs, saveCatalogs } from '../src/utils/catalogs'

async function check() {
  const base = new URL(initial[0].url).origin
  const items = parseBatch(initial, new URL(base))!
  assert.deepEqual(items, initial)
  const update = { ...items[0], comment: '変更' }
  assert.equal(parseBatch([{ ...update, url: 'https://example.org/test.jpg' }], new URL(base)), null)
  assert.equal(parseBatch([update, update], new URL(base)), null)
  assert.deepEqual(mergeCatalogs(items, [update]), [update, ...items.slice(1)])
  const typed = { ...update, category: 'コンバイン' }
  assert.deepEqual(parseBatch([typed], new URL(base)), [typed])
  assert.equal(parseBatch([{ ...typed, category: 123 }], new URL(base)), null)
  assert.equal(parseBatch([{ ...typed, category: 'x'.repeat(201) }], new URL(base)), null)
  assert.deepEqual(mergeCatalogs([typed], [update]), [typed])
  assert.equal(mergeCatalogs([typed], [{ ...update, category: '' }])[0].category, '')
  const fresh = { ...update, id: 'f'.repeat(32) }
  const other = { ...update, id: 'a'.repeat(32) }
  const back = { ...fresh, frontId: update.id }
  assert.deepEqual(parseBatch([back], new URL(base)), [back])
  assert.equal(parseBatch([{ ...back, frontId: back.id }], new URL(base)), null)
  assert.equal(parseBatch([{ ...back, frontId: 'bad' }], new URL(base)), null)
  assert.deepEqual(mergeCatalogs([update], [back]), [update, back])
  assert.throws(() => mergeCatalogs([], [back]))
  assert.throws(() => mergeCatalogs([update, back], [{ ...other, frontId: back.id }]))
  assert.throws(() => mergeCatalogs([update, back], [{ ...other, frontId: update.id }]))
  let current = items
  let writes = 0
  process.env.GITHUB_REPO_OWNER = 'example'
  process.env.GITHUB_REPO_NAME = 'test'
  globalThis.fetch = async (_, options) => {
    if (options?.method === 'PUT') {
      const payload = JSON.parse(String(options.body))
      assert.equal(payload.sha, String(writes))
      writes++
      if (writes === 1) {
        current = [...current, other]
        return new Response(null, { status: 409 })
      }
      current = JSON.parse(Buffer.from(payload.content, 'base64').toString())
      return new Response(null, { status: 200 })
    }
    return Response.json({ sha: String(writes), encoding: 'base64', content: Buffer.from(JSON.stringify(current)).toString('base64') })
  }
  await saveCatalogs([fresh])
  await saveCatalogs([fresh])
  assert.deepEqual(current, [...items, other, fresh])
  assert.equal(writes, 2)
  console.log('Catalog validation, concurrent append, edit, and retry OK')
}

check().catch(error => { console.error(error); process.exitCode = 1 })
