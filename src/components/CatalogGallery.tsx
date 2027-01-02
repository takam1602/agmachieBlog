'use client'

import { useEffect, useMemo, useRef, useState } from 'react'
import Image from 'next/image'
import { ArrowUpDown, ChevronLeft, ChevronRight, ExternalLink, Lock, Pencil, Search, X } from 'lucide-react'
import CatalogEditor from './CatalogEditor'
import CatalogFilter from './CatalogFilter'
import type { Catalog, Details, Visibility } from '@/utils/catalogs'

const compare = new Intl.Collator('ja', { numeric: true, sensitivity: 'base' }).compare
const normalize = (text: string) => text.normalize('NFKC').toLowerCase().trim()
const title = (item: Catalog) => [item.maker, item.model].filter(Boolean).join(' ') || 'カタログ'

// Only rendered for signed-in editors.
function VisibilityBadge({ item, className = '' }: { item: Catalog, className?: string }) {
  const hidden = item.visibility === 'private'
  return (
    <span className={`inline-flex items-center gap-1 px-2 py-0.5 text-xs font-bold ${hidden ? 'bg-yellow text-on-yellow' : 'border border-line-strong bg-surface text-ink-2'} ${className}`}>
      {hidden && <Lock size={12} aria-hidden />}{hidden ? 'private' : 'public'}
    </span>
  )
}

type Page = Catalog & { side?: '表' | '裏' }

type ViewerProps = {
  items: Page[]
  start: number
  categories: string[]
  canEdit: boolean
  onClose: () => void
  onSave: (id: string, values: Details) => void
  onDelete: (id: string) => void
}

function Viewer({ items, start, categories, canEdit, onClose, onSave, onDelete }: ViewerProps) {
  const [editing, setEditing] = useState(false)
  const [saving, setSaving] = useState(false)
  const [saved, setSaved] = useState(false)
  const info = useRef<HTMLDivElement>(null)
  const content = useRef<HTMLDivElement>(null)
  const swipe = useRef<{ x: number, y: number, atTop: boolean } | null>(null)
  const close = () => {
    if (!saving && (!editing || window.confirm('編集を破棄して閉じますか？'))) onClose()
  }
  const dialog = useRef<HTMLDialogElement>(null)
  const [index, setIndex] = useState(start)
  const [loaded, setLoaded] = useState('')
  const item = items[index]
  function step(delta: number) {
    if (editing) return
    setSaved(false)
    setIndex(i => (i + items.length + delta) % items.length)
    content.current?.scrollTo(0, 0)
    info.current?.scrollTo(0, 0)
  }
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
    <dialog ref={dialog} aria-labelledby="catalog-title" onCancel={e => { e.preventDefault(); close() }}
      onClick={e => { if (e.target === e.currentTarget) close() }}
      onTouchStart={e => {
        swipe.current = null
        if (editing || e.touches.length !== 1 || e.target === e.currentTarget) return
        const { clientX: x, clientY: y } = e.touches[0]
        const atTop = content.current!.scrollTop <= 0 && info.current!.scrollTop <= 0
        swipe.current = { x, y, atTop }
      }}
      onTouchCancel={() => { swipe.current = null }}
      onTouchEnd={e => {
        const start = swipe.current
        swipe.current = null
        if (!start || editing || e.touches.length) return
        const dx = e.changedTouches[0].clientX - start.x
        const dy = e.changedTouches[0].clientY - start.y
        if (Math.abs(dx) >= 50 && Math.abs(dx) > Math.abs(dy) * 1.5) {
          e.preventDefault()
          step(dx < 0 ? 1 : -1)
        } else if (start.atTop && dy >= 80 && dy > Math.abs(dx) * 1.5) {
          e.preventDefault()
          close()
        }
      }}
      onKeyDown={e => {
        if (e.key === 'ArrowLeft') step(-1)
        if (e.key === 'ArrowRight') step(1)
      }}
      className="m-auto w-[96vw] max-w-6xl max-h-[94dvh] overscroll-contain bg-surface text-ink backdrop:bg-black/80">
      <div className="flex max-h-[94dvh] flex-col">
        <div className="flex items-center justify-between border-b border-line px-3 py-2">
          <div className="flex items-center gap-3">
            <button type="button" aria-label="前の画像" disabled={editing} className="cursor-pointer p-2 hover:bg-band disabled:opacity-40" onClick={() => step(-1)}><ChevronLeft /></button>
            <span className="text-sm font-bold tabular-nums" aria-live="polite">{item.side && <span className="mr-2 bg-band px-2 py-1 text-brand-text">{item.side}面</span>}{index+1} / {items.length}</span>
            <button type="button" aria-label="次の画像" disabled={editing} className="flex cursor-pointer items-center gap-1 p-2 text-sm font-bold hover:bg-band disabled:opacity-40" onClick={() => step(1)}>
              {item.side === '表' ? '裏面へ' : '次へ'}<ChevronRight />
            </button>
          </div>
          <button type="button" aria-label="閉じる" className="cursor-pointer p-2 hover:bg-band disabled:opacity-40" disabled={saving} onClick={close}><X /></button>
        </div>
        <div ref={content} className="grid overflow-auto overscroll-contain md:grid-cols-[minmax(0,1fr)_320px]">
          <a className="relative block h-[54dvh] cursor-zoom-in bg-band md:h-[78dvh]" href={item.url}
            target="_blank" rel="noopener noreferrer" aria-label="原寸画像を新しいタブで開く">
            <Image unoptimized fill src={item.thumb} className="object-contain" alt="" />
            <Image key={item.id} unoptimized fill loading="eager" src={item.url} alt={title(item)}
              onLoad={() => setLoaded(item.id)}
              className={`object-contain transition-opacity ${loaded === item.id ? 'opacity-100' : 'opacity-0'}`} />
          </a>
          <div ref={info} className="min-w-0 p-5 md:overflow-auto md:p-6 [overflow-wrap:anywhere]">
            <p className="text-xs font-bold tracking-widest text-brand-text">CATALOG</p>
            <h2 id="catalog-title" className="mt-2 text-2xl">{title(item)}</h2>
            {canEdit && !editing && <VisibilityBadge item={item} className="mt-3 mr-3" />}
            {editing ? (
              <CatalogEditor item={item} categories={categories} saving={saving} setSaving={setSaving}
                onCancel={() => setEditing(false)}
                onDelete={() => onDelete(item.frontId || item.id)}
                onSave={values => {
                  onSave(item.frontId || item.id, values)
                  setEditing(false)
                  setSaved(true)
                  info.current?.scrollTo(0, 0)
                }} />
            ) : <>
              {canEdit && <button type="button"
                className="mt-3 inline-flex cursor-pointer items-center gap-2 border border-brand px-3 py-2 text-sm font-bold text-brand-text hover:bg-band"
                onClick={() => {setEditing(true); setSaved(false)}}>
                <Pencil size={16} />情報を編集
              </button>}
              {saved && <p role="status" className="mt-2 text-sm text-brand-text">{item.visibility === 'private' ? '非公開で保存しました。' : '変更を公開しました。'}</p>}
              <dl className="my-5 divide-y divide-line border-y border-line">
                {[['メーカー', item.maker], ['型式', item.model], ['種類', item.category], ['カタログバージョン', item.version], ['コメント', item.comment]].map(([key, value]) => (
                  <div className="py-3" key={key}>
                    <dt className="text-xs font-bold text-ink-3">{key}</dt>
                    <dd className="mt-1 whitespace-pre-wrap">{value || '—'}</dd>
                  </div>
                ))}
              </dl>
            </>}
            <a href={item.url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 text-sm font-bold hover:underline">
              原寸画像を開く <ExternalLink size={16} />
            </a>
          </div>
        </div>
      </div>
    </dialog>
  )
}

export default function CatalogGallery({ items: initial, canEdit, openId }: { items: Catalog[], canEdit: boolean, openId?: string }) {
  const [items, setItems] = useState(initial)
  const [query, setQuery] = useState('')
  const [selectedMakers, setSelectedMakers] = useState<string[]>([])
  const [selectedCategories, setSelectedCategories] = useState<string[]>([])
  const [label, setLabel] = useState<Visibility | ''>('')
  function clearFilters() {
    setQuery('')
    setLabel('')
    setSelectedMakers([])
    setSelectedCategories([])
  }
  const [sort, setSort] = useState('old')
  const [columns, setColumns] = useState(0)
  function save(id: string, values: Details) {
    const update = (p: Page) => p.id === id || p.frontId === id ? { ...p, ...values } : p
    replaceItems(items.map(update))
    setActive(view => view && { ...view, pages: view.pages.map(update) })
  }
  function remove(id: string) {
    replaceItems(items.filter(item => item.id !== id && item.frontId !== id))
    setActive(null)
  }
  function replaceItems(updated: Catalog[]) {
    setItems(updated)
    // Only drop a checked option when its last cover was reclassified.
    setSelectedMakers(names => names.filter(name => updated.some(row => !row.frontId && row.maker === name)))
    setSelectedCategories(names => names.filter(name => updated.some(row => !row.frontId && row.category === name)))
  }
  const covers = useMemo(() => items.filter(item => !item.frontId), [items])
  const backs = useMemo(() => new Map(items.filter(item => item.frontId).map(item => [item.frontId, item])), [items])
  const makers = useMemo(() => [...new Set(covers.map(item => item.maker).filter(Boolean))].sort(compare), [covers])
  const categories = useMemo(() => [...new Set(covers.map(item => item.category || '').filter(Boolean))].sort(compare), [covers])
  const visible = useMemo(() => {
    const words = normalize(query).split(/\s+/)
    const list = covers.filter(item => {
      if (label && (item.visibility ?? 'public') !== label) return false
      if (selectedMakers.length && !selectedMakers.includes(item.maker)) return false
      if (selectedCategories.length && !selectedCategories.includes(item.category || '')) return false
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
  }, [covers, selectedMakers, selectedCategories, label, query, sort])
  // Expand only after filtering and sorting, so a back always follows its cover.
  const pages = useMemo(() => visible.flatMap<Page>(cover => {
    const back = backs.get(cover.id)
    return back ? [
      { ...cover, side: '表' },
      { ...cover, side: '裏', frontId: cover.id, id: back.id, url: back.url, thumb: back.thumb },
    ] : [cover]
  }), [visible, backs])
  // Keep the viewer stable when saving an edit changes the order or the active filter.
  const [active, setActive] = useState<{ pages: Page[], start: number } | null>(() => {
    const start = pages.findIndex(page => page.id === openId)
    return start < 0 ? null : { pages, start }
  })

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
      <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-2 text-sm text-ink-2">
        {canEdit ? <>
          <span>画像を開くと「情報を編集」から種類・コメント・公開ラベルを変更できます。</span>
          <label className="flex items-center gap-2">公開ラベル
            <select className="border border-line-strong bg-surface px-2 py-1.5 text-ink" value={label}
              onChange={e => setLabel(e.target.value as Visibility | '')}>
              <option value="">すべて</option>
              <option value="public">public</option>
              <option value="private">private</option>
            </select>
          </label>
        </> :
          <a href="/api/auth/github/login?from=catalogs" className="underline underline-offset-4 hover:text-brand-text">編集者ログイン（GitHub）</a>}
      </div>
      <div className="mt-4 grid grid-cols-2 gap-3 border-y border-line py-4 lg:grid-cols-[minmax(0,1fr)_11rem_11rem_12rem_8rem]">
        <label className="col-span-2 flex items-center gap-2 border border-line-strong px-3 lg:col-span-1">
          <Search size={18} className="text-ink-3" />
          <input type="search" aria-label="カタログ検索" value={query} onChange={e => setQuery(e.target.value)}
            placeholder="メーカー・型式・種類で検索" className="min-w-0 flex-1 bg-transparent py-2.5 text-sm" />
        </label>
        <CatalogFilter label="メーカー" options={makers} selected={selectedMakers} onChange={setSelectedMakers} />
        <CatalogFilter label="種類" options={categories} selected={selectedCategories} onChange={setSelectedCategories} alignRight />
        <label className="flex items-center gap-1 border border-line-strong px-2">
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
        <label className="flex items-center gap-2 border border-line-strong px-2 text-sm">
          <span className="shrink-0 text-ink-2">横並び</span>
          <select aria-label="横並びの枚数" className="min-w-0 flex-1 bg-surface py-2.5"
            value={columns} onChange={e => setColumns(Number(e.target.value))}>
            <option value={0}>自動</option>
            {[1, 2, 3, 4, 5, 6, 7, 8].map(count => (
              <option key={count} value={count}>{count}枚</option>
            ))}
          </select>
        </label>
      </div>
      {(selectedMakers.length > 0 || selectedCategories.length > 0) && (
        <div className="mt-3 flex flex-wrap items-center gap-2 text-sm">
          {[
            { label: 'メーカー', selected: selectedMakers, change: setSelectedMakers },
            { label: '種類', selected: selectedCategories, change: setSelectedCategories },
          ].map(({ label, selected, change }) => selected.map(name => (
            <button type="button" key={label + name} aria-label={label + '「' + name + '」を解除'}
              onClick={() => change(selected.filter(value => value !== name))}
              className="flex max-w-full cursor-pointer items-center gap-2 bg-band px-3 py-1.5 text-brand-text hover:underline">
              <span className="[overflow-wrap:anywhere]">{name}</span><X className="shrink-0" size={14} aria-hidden />
            </button>
          )))}
          <button type="button" className="cursor-pointer px-2 py-1.5 underline underline-offset-4" onClick={clearFilters}>条件をクリア</button>
        </div>
      )}
      <div className={`mt-7 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 ${columns >= 5 ? 'gap-1 sm:gap-3' : 'gap-4 sm:gap-6'}`}
        style={columns ? { gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))` } : undefined}>
        {visible.map((item, index) => (
          <button key={item.id} type="button" onClick={() => setActive({ pages, start: pages.findIndex(page => page.id === item.id) })}
            aria-label={title(item) + ' を拡大（' + (index + 1) + '件目）'}
            className="relative aspect-[.728] cursor-zoom-in bg-band shadow-sm ring-1 ring-line transition hover:shadow-lg hover:ring-2 hover:ring-brand motion-safe:hover:-translate-y-1">
            <Image unoptimized src={item.thumb} alt={title(item)} fill className="object-contain" />
            {canEdit && <VisibilityBadge item={item} className="absolute left-1 top-1" />}
          </button>
        ))}
      </div>
      {!visible.length && <div className="py-16 text-center">
        <p>{items.length ? '条件に一致するカタログはありません。' : '現在、カタログはありません。'}</p>
        {items.length > 0 && !selectedMakers.length && !selectedCategories.length &&
          <button type="button" className="btn-primary mt-5" onClick={clearFilters}>条件をクリア</button>}
      </div>}
      {active && <Viewer items={active.pages} start={active.start} categories={categories}
        canEdit={canEdit} onSave={save} onDelete={remove} onClose={() => setActive(null)} />}
    </section>
  )
}
