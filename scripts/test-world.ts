import assert from 'node:assert/strict'
import fs from 'node:fs'
import { worldCat } from '../src/data/worldCat'

const catalogs = new Map((JSON.parse(fs.readFileSync('data/catalogs.json', 'utf8')) as { id: string, frontId?: string }[]).map(c => [c.id, c]))
const ids = new Set(worldCat.nodes.map(n => n.id))
assert.equal(ids.size, worldCat.nodes.length, 'duplicate node id')
const article = (href: string) => {
  const [path, query] = href.split('?item=')
  if (path === '/catalogs') return catalogs.has(query) || console.warn('missing catalog', query)
  const base = 'content/' + path.replace(/^\/docs\/|\/$/g, '')
  assert.ok(fs.existsSync(base + '.md') || fs.existsSync(base + '/index.md'), 'missing article ' + href)
}
const linked = new Set<string>(), seen = new Set<string>()
for (const l of worldCat.links) {
  assert.ok(ids.has(l.source) && ids.has(l.target), `unknown node: ${l.source} -> ${l.target}`)
  const key = [l.source, l.target, l.type].join()
  assert.ok(!seen.has(key), 'duplicate link ' + key)
  seen.add(key); linked.add(l.source); linked.add(l.target)
  article(l.evidence.href)
}
for (const n of worldCat.nodes) {
  assert.ok(linked.has(n.id), 'isolated node ' + n.id)
  if (n.href) article(n.href)
  // 削除されたカタログは画面に出ないだけなので、警告にとどめる。
  for (const id of n.catalogs ?? []) if (!catalogs.has(id) || catalogs.get(id)!.frontId) console.warn('missing catalog cover', n.id, id)
}
console.log(`World data OK: ${ids.size} nodes, ${worldCat.links.length} links, ${worldCat.links.filter(l => l.estimated).length} estimated`)
