import Link from 'next/link'
import WorldExplorer from '@/components/world/WorldExplorer'
import { worldCat } from '@/data/worldCat'
import { catalogTiles } from '@/utils/catalogs'

export const metadata = {
  title: 'Caterpillar 農業機械の3Dネットワーク',
  description: 'Challenger、LEXION などの機械と、企業・工場・エンジン・技術のつながりを3Dで探索できます。',
}

export default function WorldCatPage() {
  const names = new Map(worldCat.nodes.map(node => [node.id, node.name]))
  return (
    <section className="mx-auto max-w-[96rem] px-4 py-8 sm:px-6 sm:py-10">
      <p className="flex items-center gap-2 text-xs font-bold tracking-[0.18em] text-brand-text">
        <span aria-hidden="true" className="h-1 w-8 bg-yellow" />AG MACHINE WORLD
      </p>
      <h1 className="mt-2 text-[clamp(1.3rem,4vw,2.25rem)]">{worldCat.title}</h1>
      <p className="mb-5 mt-2 text-sm leading-7 text-ink-2">サイト内の記事とカタログに書かれている関係をつないだ3Dネットワークです。</p>
      <WorldExplorer world={worldCat} catalogs={catalogTiles(worldCat.nodes.flatMap(node => node.catalogs ?? []))} />

      {/* 3Dを使えない環境や検索エンジンでも読めるよう、同じ内容を表でも載せる。 */}
      <details className="mt-8 border-y border-line">
        <summary className="cursor-pointer py-4 font-bold">関係を一覧で見る（{worldCat.links.length}件）</summary>
        <div className="mb-6 overflow-x-auto">
          <table className="w-full min-w-[44rem] text-left text-sm">
            <thead><tr className="border-b-2 border-line-strong">
              {['項目', '関係', '相手', '確かさ', '根拠'].map(label => <th key={label} scope="col" className="px-2 py-2">{label}</th>)}
            </tr></thead>
            <tbody>
              {worldCat.links.map(link => (
                <tr key={link.source + link.target + link.type} className="border-b border-line">
                  <td className="px-2 py-2 font-bold">{names.get(link.source)}</td>
                  <td className="px-2 py-2">{link.label}</td>
                  <td className="px-2 py-2 font-bold">{names.get(link.target)}</td>
                  <td className="px-2 py-2">{link.estimated ? '推定' : '記載あり'}</td>
                  <td className="px-2 py-2"><Link prefetch={false} href={link.evidence.href} className="underline underline-offset-2">{link.evidence.label}</Link></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>
    </section>
  )
}
