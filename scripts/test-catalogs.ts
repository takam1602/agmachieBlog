import assert from 'node:assert/strict'
const initial = [{
  id: '1'.repeat(32), maker: 'Test', model: 'JD', version: '', comment: '',
  url: 'https://assets.example.org/scan.jpg', thumb: 'https://assets.example.org/thumb.jpg'
}]
import { keyFromPublicUrl } from '../src/utils/r2'
import { parseBatch, mergeCatalogs, saveCatalogs, saveDetails, editCatalog, details, parseDetails, publicCatalogs, latestDetails, removeCatalog, deleteCatalog, CatalogConflict, CatalogMissing } from '../src/utils/catalogs'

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
  const before = details(update)
  const after = { ...before, category: '穀物乾燥機', comment: '追記\n2行目' }
  assert.deepEqual(parseDetails({ ...after, url: 'ignored', id: 'ignored' }), after)
  assert.equal(parseDetails({ ...before, comment: 'x'.repeat(4001) }), null)
  assert.equal(parseDetails({ ...before, category: [] }), null)
  const edited = editCatalog([update, back, other], update.id, before, after)
  assert.deepEqual(edited, [{ ...update, ...after }, { ...back, ...after }, other])
  assert.throws(() => editCatalog(edited, update.id, before, { ...after, model: 'conflict' }), CatalogConflict)
  assert.throws(() => editCatalog(edited, back.id, before, after), CatalogMissing)
  // Visibility: public by default, both sides together, and kept by scanners that do not know it.
  const hide = { ...before, visibility: 'private' as const }
  assert.deepEqual(parseDetails(hide), hide)
  assert.equal(parseDetails({ ...before, visibility: 'secret' }), null)
  assert.equal(parseBatch([{ ...update, visibility: 'secret' }], new URL(base)), null)
  const hidden = editCatalog([update, back, other], update.id, { ...before, visibility: 'public' }, hide)
  assert.deepEqual(hidden.map(item => item.visibility), ['private', 'private', undefined])
  assert.deepEqual(publicCatalogs(hidden), [other])
  assert.deepEqual(publicCatalogs([hidden[0], back, other]), [other])
  assert.deepEqual(mergeCatalogs(hidden, [update, back]).map(item => item.visibility), ['private', 'private', undefined])
  assert.equal(mergeCatalogs([hidden[0]], [back])[1].visibility, 'private')
  assert.throws(() => editCatalog(hidden, update.id, { ...before, visibility: 'public' }, { ...after, visibility: 'public' }), CatalogConflict)
  assert.deepEqual(publicCatalogs(editCatalog(hidden, update.id, hide, { ...before, visibility: 'public' })).length, 3)
  assert.deepEqual(removeCatalog([update, back, other], update.id, before), [other])
  assert.throws(() => removeCatalog([update, back], update.id, after), CatalogConflict)
  assert.throws(() => removeCatalog([update, back], back.id, before), CatalogMissing)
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
  await saveDetails(fresh.id, before, after)
  await saveDetails(fresh.id, before, after)
  assert.equal(writes, 3)
  await assert.rejects(saveCatalogs([fresh], new Map([[fresh.id, before]])), CatalogConflict)
  assert.equal(writes, 3)
  await saveDetails(fresh.id, { ...after, visibility: 'public' }, { ...after, visibility: 'private' })
  assert.equal(writes, 4)
  await saveCatalogs([{ ...fresh, ...after }], new Map())
  assert.equal(writes, 4)
  assert.equal((await latestDetails(false)).some(item => item.id === fresh.id), false)
  assert.equal((await latestDetails(true)).find(item => item.id === fresh.id)?.visibility, 'private')

  // Deletion: images first, index last, shared images kept, and retryable after an R2 failure.
  Object.assign(process.env, {
    CLOUDFLARE_ACCOUNT_ID: 'acct', CLOUDFLARE_R2_ACCESS_KEY_ID: 'id', CLOUDFLARE_R2_SECRET_ACCESS_KEY: 'secret',
    CLOUDFLARE_R2_BUCKET: 'bucket', CLOUDFLARE_R2_PUBLIC_BASE_URL: base,
  })
  assert.equal(keyFromPublicUrl(base + '/notes/a%20b.jpg'), 'notes/a b.jpg')
  for (const bad of ['https://example.org/a.jpg', base + '/', base + '/a/%2e%2e/b.jpg', base + '/a.jpg?x']) {
    assert.throws(() => keyFromPublicUrl(bad))
  }
  const github = globalThis.fetch
  const removed: string[] = []
  let broken = true
  globalThis.fetch = async (url, options) => {
    if (!String(url).startsWith('https://acct.r2.cloudflarestorage.com/')) return github(url, options)
    assert.equal(options?.method, 'DELETE')
    if (broken) return new Response(null, { status: 500 })
    removed.push(new URL(String(url)).pathname)
    return new Response(null, { status: 204 })
  }
  const front = { ...update, url: base + '/notes/front.jpg' } // thumb is shared with other
  current = [front, { ...back, url: base + '/notes/back.jpg', thumb: base + '/notes/back-thumb.jpg' }, other]
  await assert.rejects(deleteCatalog(front.id, after), CatalogConflict)
  await assert.rejects(deleteCatalog(front.id, before), /R2 delete failed/)
  assert.equal(current.length, 3)
  broken = false
  await deleteCatalog(front.id, before)
  assert.deepEqual(removed.sort(), ['/bucket/notes/back-thumb.jpg', '/bucket/notes/back.jpg', '/bucket/notes/front.jpg'])
  assert.deepEqual(current, [other])
  await assert.rejects(deleteCatalog(front.id, before), CatalogMissing)
  console.log('Catalog validation, concurrent append, edit, delete, and retry OK')
}

check().catch(error => { console.error(error); process.exitCode = 1 })
