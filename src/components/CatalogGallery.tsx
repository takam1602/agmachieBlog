'use client'

import { useEffect, useMemo, useRef, useState } from 'react'
import Image from 'next/image'
import { ArrowUpDown, ChevronLeft, ChevronRight, ExternalLink, Search, X } from 'lucide-react'
import type { Catalog } from '@/utils/catalogs'

const compare = new Intl.Collator('ja', { numeric: true, sensitivity: 'base' }).compare
const normalize = (text: string) => text.normalize('NFKC').toLowerCase().trim()
const title = (item: Catalog) => [item.maker, item.model].filter(Boolean).join(' ') || 'カタログ'

type Page = Catalog & { side?: '表' | '裏' }

function Viewer({ items, start, onClose }: { items: Page[], start: number, onClose: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null)
  const [index, setIndex] = useState(start)
  const [loaded, setLoaded] = useState('')
  const item = items[index]
  const step = (delta: number) => setIndex(i => (i + items.length + delta) % items.length)
  useEffect(() => {
    const element = dialog.current!
    const overflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    element.showModal()
    return () => {
      element.close()
      document.body.style.overflow = overflow
    }
  }, [])

  return (
    <dialog ref={dialog} aria-labelledby="catalog-title" onCancel={onClose}
      onClick={e => { if (e.target === e.currentTarget) onClose() }}
      onKeyDown={e => {
        if (e.key === 'ArrowLeft') step(-1)
        if (e.key === 'ArrowRight') step(1)
      }}
      className="m-auto w-[96vw] max-w-6xl max-h-[94dvh] bg-surface text-ink backdrop:bg-black/80">
      <div className="flex max-h-[94dvh] flex-col">
        <div className="flex items-center justify-between border-b border-line px-3 py-2">
          <div className="flex items-center gap-3">
            <button type="button" aria-label="前の画像" className="cursor-pointer p-2 hover:bg-band" onClick={() => step(-1)}><ChevronLeft /></button>
            <span className="text-sm font-bold tabular-nums" aria-live="polite">{item.side && <span className="mr-2 bg-band px-2 py-1 text-brand-text">{item.side}面</span>}{index+1} / {items.length}</span>
            <button type="button" aria-label="次の画像" className="flex cursor-pointer items-center gap-1 p-2 text-sm font-bold hover:bg-band" onClick={() => step(1)}>
              {item.side === '表' ? '裏面へ' : '次へ'}<ChevronRight />
            </button>
          </div>
          <button type="button" aria-label="閉じる" className="cursor-pointer p-2 hover:bg-band" onClick={onClose}><X /></button>
        </div>
        <div className="grid overflow-auto md:grid-cols-[minmax(0,1fr)_320px]">
          <a className="relative block h-[54dvh] cursor-zoom-in bg-band md:h-[78dvh]" href={item.url}
            target="_blank" rel="noopener noreferrer" aria-label="原寸画像を新しいタブで開く">
            <Image unoptimized fill src={item.thumb} className="object-contain" alt="" />
            <Image key={item.id} unoptimized fill loading="eager" src={item.url} alt={title(item)}
              onLoad={() => setLoaded(item.id)}
              className={`object-contain transition-opacity ${loaded === item.id ? 'opacity-100' : 'opacity-0'}`} />
          </a>
          <div className="p-5 md:overflow-auto md:p-7 [overflow-wrap:anywhere]">
            <p className="text-xs font-bold tracking-widest text-brand-text">CATALOG</p>
            <h2 id="catalog-title" className="mt-2 text-2xl">{title(item)}</h2>
            <dl className="my-5 divide-y divide-line border-y border-line">
              {[['メーカー', item.maker], ['型式', item.model], ['種類', item.category], ['カタログバージョン', item.version], ['コメント', item.comment]].map(([key, value]) => (
                <div className="py-3" key={key}>
                  <dt className="text-xs font-bold text-ink-3">{key}</dt>
                  <dd className="mt-1 whitespace-pre-wrap">{value || '—'}</dd>
                </div>
              ))}
            </dl>
            <a href={item.url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 text-sm font-bold hover:underline">
              原寸画像を開く <ExternalLink size={16} />
            </a>
          </div>
        </div>
      </div>
    </dialog>
  )
}

export default function CatalogGallery({ items }: { items: Catalog[] }) {
  const [query, setQuery] = useState('')
  const [maker, setMaker] = useState('')
  const [category, setCategory] = useState('')
  const [sort, setSort] = useState('old')
  const [active, setActive] = useState<number | null>(null)
  const covers = useMemo(() => items.filter(item => !item.frontId), [items])
  const backs = useMemo(() => new Map(items.filter(item => item.frontId).map(item => [item.frontId, item])), [items])
  const makers = useMemo(() => [...new Set(covers.map(item => item.maker).filter(Boolean))].sort(compare), [covers])
  const categories = useMemo(() => [...new Set(covers.map(item => item.category || '').filter(Boolean))].sort(compare), [covers])
  const visible = useMemo(() => {
    const words = normalize(query).split(/\s+/)
    const list = covers.filter(item => {
      if (maker && item.maker !== maker) return false
      if (category && item.category !== category) return false
      const text = normalize([item.maker, item.model, item.category, item.version, item.comment].join(' '))
      return words.every(word => text.includes(word))
    })
    if (sort === 'new') return list.reverse()
    if (sort === 'maker' || sort === 'model' || sort === 'category' || sort === 'version') {
      list.sort((a, b) => {
        const left = a[sort] || '', right = b[sort] || ''
        return Number(!left) - Number(!right) || compare(left, right) || compare(a.model, b.model)
      })
    }
    return list
  }, [covers, maker, category, query, sort])
  // Expand only after filtering and sorting, so a back always follows its cover.
  const pages = useMemo(() => visible.flatMap<Page>(cover => {
    const back = backs.get(cover.id)
    return back ? [
      { ...cover, side: '表' },
      { ...cover, side: '裏', id: back.id, url: back.url, thumb: back.thumb },
    ] : [cover]
  }), [visible, backs])

  return (
    <section className="mx-auto max-w-7xl px-4 py-9 sm:px-6 sm:py-12">
      <div className="flex items-end justify-between gap-2">
        <div>
          <p className="flex items-center gap-2 text-xs font-bold tracking-[0.18em] text-brand-text">
            <span aria-hidden="true" className="h-1 w-8 bg-yellow" />CATALOG LIBRARY
          </p>
          <h1 className="mt-2 text-[clamp(1.3rem,4vw,2.25rem)]">カタログライブラリー</h1>
        </div>
        <p aria-live="polite" className="shrink-0 text-sm tabular-nums text-ink-2">
          <strong className="text-lg text-ink">{visible.length}</strong> / {covers.length} 件
        </p>
      </div>
      <div className="mt-6 grid grid-cols-2 gap-3 border-y border-line py-4 lg:grid-cols-[minmax(0,1fr)_14rem_15rem_12rem]">
        <label className="col-span-2 flex items-center gap-2 border border-line-strong px-3 lg:col-span-1">
          <Search size={18} className="text-ink-3" />
          <input type="search" aria-label="カタログ検索" value={query} onChange={e => setQuery(e.target.value)}
            placeholder="メーカー・型式・種類で検索" className="min-w-0 flex-1 bg-transparent py-2.5 text-sm" />
        </label>
        <select aria-label="メーカーで絞り込み" value={maker} onChange={e => setMaker(e.target.value)}
          className="min-w-0 border border-line-strong bg-surface px-2 py-2.5 text-sm">
          <option value="">全メーカー</option>
          {makers.map(name => <option key={name}>{name}</option>)}
        </select>
        <select aria-label="種類で絞り込み" value={category} onChange={e => setCategory(e.target.value)}
          className="min-w-0 border border-line-strong bg-surface px-2 py-2.5 text-sm">
          <option value="">すべての種類</option>
          {categories.map(name => <option key={name}>{name}</option>)}
        </select>
        <label className="col-span-2 flex items-center gap-1 border border-line-strong px-2 lg:col-span-1">
          <ArrowUpDown size={16} className="text-brand-text" />
          <select aria-label="並び順" className="min-w-0 flex-1 bg-surface py-2.5 text-sm" value={sort} onChange={e => setSort(e.target.value)}>
            <option value="new">追加が新しい順</option>
            <option value="old">追加が古い順</option>
            <option value="maker">メーカー名順</option>
            <option value="model">型式順</option>
            <option value="category">種類順</option>
            <option value="version">バージョン順</option>
          </select>
        </label>
      </div>
      <div className="mt-7 grid grid-cols-2 gap-4 sm:grid-cols-3 sm:gap-6 lg:grid-cols-4">
        {visible.map((item, index) => (
          <button key={item.id} type="button" onClick={() => setActive(pages.findIndex(page => page.id === item.id))}
            aria-label={title(item) + ' を拡大（' + (index + 1) + '件目）'}
            className="relative aspect-[.728] cursor-zoom-in bg-band shadow-sm ring-1 ring-line transition hover:shadow-lg hover:ring-2 hover:ring-brand motion-safe:hover:-translate-y-1">
            <Image unoptimized src={item.thumb} alt={title(item)} fill className="object-contain" />
          </button>
        ))}
      </div>
      {!visible.length && <div className="py-16 text-center">
        <p>{items.length ? '条件に一致するカタログはありません。' : '現在、カタログはありません。'}</p>
        {items.length > 0 && <button type="button" className="btn-primary mt-5" onClick={() => {setQuery(''); setMaker(''); setCategory('')}}>条件をクリア</button>}
      </div>}
      {active !== null && <Viewer items={pages} start={active} onClose={() => setActive(null)} />}
    </section>
  )
}
