'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import dynamic from 'next/dynamic'
import Image from 'next/image'
import Link from 'next/link'
import { ArrowRight, MousePointerClick, RotateCcw, Search, X } from 'lucide-react'
import { nodeTypes, linkTypes, type NodeType, type World, type WorldNode } from '@/data/worldTypes'
import type { CatalogTile } from '@/components/CatalogPreview'

const WorldGraph = dynamic(() => import('./WorldGraph'), {
  ssr: false,
  loading: () => <p className="absolute inset-0 grid place-items-center text-sm text-[#c4c4c4]">3Dネットワークを読み込み中…</p>,
})

const allTypes = Object.keys(nodeTypes) as NodeType[]

type Props = {
  world: World
  /** 渡すと、選択した機械に関連するカタログを表示する。 */
  catalogs?: CatalogTile[]
  /** トップページ用の簡易表示。クリックするまで操作を受け付けず、ページのスクロールを妨げない。 */
  compact?: boolean
}

export default function WorldExplorer({ world, catalogs = [], compact }: Props) {
  const byId = useMemo(() => new Map(world.nodes.map(node => [node.id, node])), [world])
  const [minYear, maxYear] = useMemo(() => {
    const years = [...world.nodes, ...world.links].flatMap(item => item.year ?? [])
    return [Math.min(...years), Math.max(...years)]
  }, [world])
  const [supported, setSupported] = useState<boolean | null>(null)
  const [active, setActive] = useState(!compact)
  const [selected, setSelected] = useState<string | null>(null)
  const [types, setTypes] = useState<NodeType[]>(allTypes)
  const [year, setYear] = useState(maxYear)
  const [query, setQuery] = useState('')

  useEffect(() => {
    try {
      setSupported(Boolean(document.createElement('canvas').getContext('webgl2')))
    } catch {
      setSupported(false)
    }
    const id = window.location.hash.slice(1)
    if (!compact && byId.has(id)) setSelected(id)
  }, [byId, compact])

  const isVisible = useCallback((node: WorldNode) => types.includes(node.type) && (node.year ?? minYear) <= year, [types, year, minYear])
  const isLinkVisible = useCallback((link: { source: string, target: string, year?: number }) => (
    (link.year ?? minYear) <= year && isVisible(byId.get(link.source)!) && isVisible(byId.get(link.target)!)
  ), [byId, isVisible, minYear, year])

  const select = useCallback((id: string | null) => {
    setSelected(id)
    if (!compact) window.history.replaceState(window.history.state, '', id ? '#' + id : window.location.pathname)
  }, [compact])

  // 一覧や検索から選んだときは、絞り込みで隠れていても見えるようにする。
  const reveal = (id: string) => {
    const node = byId.get(id)!
    setTypes(current => current.includes(node.type) ? current : [...current, node.type])
    setYear(current => Math.max(current, node.year ?? minYear))
    select(id)
  }

  const term = query.normalize('NFKC').toLowerCase().trim()
  const matches = term ? world.nodes.filter(node => node.name.normalize('NFKC').toLowerCase().includes(term)).slice(0, 8) : []
  const node = selected ? byId.get(selected) : undefined
  const shown = world.nodes.filter(isVisible).length

  return (
    <div className="border border-line bg-surface">
      {!compact && (
        <div className="grid gap-4 border-b border-line p-4 lg:grid-cols-[16rem_minmax(0,1fr)_18rem] lg:items-center">
          <div className="relative">
            <label className="flex items-center gap-2 border border-line-strong px-3">
              <Search size={17} className="shrink-0 text-ink-3" aria-hidden />
              <input type="search" aria-label="機械・企業・技術を検索" placeholder="機械・企業・技術を検索" value={query}
                onChange={event => setQuery(event.target.value)}
                onKeyDown={event => { if (event.key === 'Enter' && matches[0]) { reveal(matches[0].id); setQuery('') } }}
                className="min-w-0 flex-1 bg-transparent py-2 text-base" />
            </label>
            {term && <ul className="absolute inset-x-0 top-full z-20 mt-1 border border-line-strong bg-surface shadow-lg">
              {matches.map(item => (
                <li key={item.id}><button type="button" onClick={() => { reveal(item.id); setQuery('') }}
                  className="flex w-full cursor-pointer items-center gap-2 px-3 py-2 text-left text-sm hover:bg-band">
                  <Dot type={item.type} />{item.name}</button></li>
              ))}
              {!matches.length && <li className="px-3 py-2 text-sm text-ink-3">見つかりませんでした。</li>}
            </ul>}
          </div>
          <div className="flex flex-wrap gap-2" role="group" aria-label="表示する種類">
            {allTypes.map(type => {
              const on = types.includes(type)
              return <button key={type} type="button" aria-pressed={on}
                onClick={() => setTypes(on ? types.filter(item => item !== type) : [...types, type])}
                className={`flex min-h-9 cursor-pointer items-center gap-2 border px-3 text-sm ${on ? 'border-line-strong bg-band text-ink' : 'border-line text-ink-3 line-through'}`}>
                <Dot type={type} />{nodeTypes[type].label}
              </button>
            })}
          </div>
          <label className="block text-sm">
            <span className="flex justify-between"><span>年代</span><strong className="tabular-nums">{year >= maxYear ? '全期間' : year + '年まで'}</strong></span>
            <input type="range" min={minYear} max={maxYear} value={year} onChange={event => setYear(Number(event.target.value))}
              aria-valuetext={year >= maxYear ? '全期間' : year + '年まで'} className="mt-1 w-full cursor-pointer accent-brand" />
          </label>
        </div>
      )}

      <div className={compact ? '' : 'lg:grid lg:grid-cols-[minmax(0,1fr)_22rem]'}>
        <div className={`relative bg-[#0c120e] ${compact ? 'h-[min(65dvh,30rem)]' : 'h-[62dvh] min-h-[22rem] lg:h-[72dvh]'}`}>
          {supported && (
            <div className={`absolute inset-0 ${active ? '' : 'pointer-events-none'}`} aria-hidden>
              <WorldGraph world={world} isVisible={isVisible} isLinkVisible={isLinkVisible}
                selected={selected} onSelect={select} preview={!active} />
            </div>
          )}
          {supported === false && <p className="absolute inset-0 grid place-items-center p-6 text-center text-sm leading-7 text-[#c4c4c4]">
            このブラウザでは3D表示を利用できません。{compact ? '専用ページの一覧をご覧ください。' : 'ページ下の関係一覧をご覧ください。'}
          </p>}
          {supported && !active && (
            <button type="button" onClick={() => setActive(true)}
              className="absolute bottom-4 left-1/2 flex min-h-11 -translate-x-1/2 cursor-pointer items-center gap-2 whitespace-nowrap bg-yellow px-5 text-sm font-bold text-on-yellow hover:bg-yellow-hover">
              <MousePointerClick size={17} aria-hidden />クリックして操作する
            </button>
          )}
          {supported && active && (
            <div className="absolute right-3 top-3 flex gap-2">
              {selected && <button type="button" onClick={() => select(null)} className="flex min-h-10 cursor-pointer items-center gap-1.5 bg-[#26302a] px-3 text-sm text-white hover:bg-[#3a473f]">
                <RotateCcw size={15} aria-hidden />全体表示</button>}
              {compact && <button type="button" onClick={() => { select(null); setActive(false) }} className="flex min-h-10 cursor-pointer items-center gap-1.5 bg-[#26302a] px-3 text-sm text-white hover:bg-[#3a473f]">
                <X size={15} aria-hidden />操作を終了</button>}
            </div>
          )}
          {!compact && <p className="pointer-events-none absolute bottom-2 left-3 text-xs tabular-nums text-[#a3a3a3]">{shown} / {world.nodes.length} 項目</p>}
        </div>

        {(!compact || node) && (
          <div className={`min-w-0 p-5 [overflow-wrap:anywhere] ${compact ? 'border-t border-line' : 'border-t border-line lg:h-[72dvh] lg:overflow-y-auto lg:border-l lg:border-t-0'}`} aria-live="polite">
            {node
              ? <Details node={node} world={world} byId={byId} catalogs={catalogs} compact={compact} onSelect={reveal} />
              : <Guide />}
          </div>
        )}
      </div>
    </div>
  )
}

function Dot({ type }: { type: NodeType }) {
  return <span aria-hidden className="size-3 shrink-0 rounded-full border border-black/20" style={{ background: nodeTypes[type].color }} />
}

function Guide() {
  return (
    <div className="text-sm leading-7 text-ink-2">
      <h2 className="text-lg text-ink">使い方</h2>
      <p className="mt-2">点をクリックすると、説明と関係する機械・企業が表示されます。ドラッグで回転、ホイールやピンチで拡大します。</p>
      <h3 className="mt-5 text-base text-ink">線の意味</h3>
      <ul className="mt-2 space-y-1">
        {Object.entries(linkTypes).map(([type, { label, color }]) => (
          <li key={type} className="flex items-center gap-3">
            <span aria-hidden className="flex h-5 w-9 items-center bg-[#0c120e] px-1"><span className="h-0.5 w-full" style={{ background: color }} /></span>{label}
          </li>
        ))}
      </ul>
      <p className="mt-4">実線は資料に記載がある関係、<strong>破線は推定</strong>です。</p>
    </div>
  )
}

function Details({ node, world, byId, catalogs, compact, onSelect }: {
  node: WorldNode
  world: World
  byId: Map<string, WorldNode>
  catalogs: CatalogTile[]
  compact?: boolean
  onSelect: (id: string) => void
}) {
  const relations = world.links.filter(link => link.source === node.id || link.target === node.id)
  const tiles = (node.catalogs ?? []).flatMap(id => catalogs.find(item => item.id === id) ?? [])
  return (
    <>
      <p className="flex items-center gap-2 text-xs font-bold text-ink-3"><Dot type={node.type} />{nodeTypes[node.type].label}{node.year && <span className="tabular-nums">・{node.year}年〜</span>}</p>
      <h2 className="mt-1 text-xl">{node.name}</h2>
      <p className="mt-2 text-sm leading-7 text-ink-2">{node.desc}</p>
      <div className="mt-3 flex flex-wrap gap-x-5 gap-y-2 text-sm">
        {node.href && <Link href={node.href} className="link-more">記事を読む <ArrowRight size={15} aria-hidden /></Link>}
        {compact && <Link href={'/world/cat#' + node.id} className="link-more">関係と根拠を詳しく見る <ArrowRight size={15} aria-hidden /></Link>}
      </div>
      {tiles.length > 0 && <>
        <h3 className="mt-6 text-sm">カタログ</h3>
        <ul className="mt-2 grid grid-cols-4 gap-2 lg:grid-cols-3">
          {tiles.map(tile => (
            <li key={tile.id}><Link href={'/catalogs?item=' + tile.id} prefetch={false} title={tile.model}
              className="relative block aspect-[.728] bg-band ring-1 ring-line hover:ring-2 hover:ring-brand">
              <Image unoptimized fill src={tile.thumb} alt={tile.maker + ' ' + tile.model + ' のカタログ'} className="object-contain" />
            </Link></li>
          ))}
        </ul>
      </>}
      {!compact && <>
        <h3 className="mt-6 text-sm">関係（{relations.length}）</h3>
        <ul className="mt-2 divide-y divide-line border-y border-line text-sm">
          {relations.map(link => {
            const outgoing = link.source === node.id
            const other = byId.get(outgoing ? link.target : link.source)!
            return (
              <li key={link.source + link.target + link.type} className="py-2.5">
                <span className="text-xs text-ink-3">{outgoing ? link.label : `${other.name} の「${link.label}」`}{link.year && `・${link.year}年`}</span>
                <button type="button" onClick={() => onSelect(other.id)} className="mt-0.5 flex w-full cursor-pointer items-center gap-2 text-left font-bold text-brand-text hover:underline">
                  <Dot type={other.type} />{other.name}
                  {link.estimated && <span className="border border-dashed border-line-strong px-1.5 text-xs font-normal text-ink-2">推定</span>}
                </button>
                <Link href={link.evidence.href} className="mt-0.5 block text-xs text-ink-3 underline underline-offset-2">根拠: {link.evidence.label}</Link>
              </li>
            )
          })}
        </ul>
      </>}
    </>
  )
}
