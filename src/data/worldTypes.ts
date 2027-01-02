export const nodeTypes = {
  company: { label: '企業', color: '#fdda01' },
  brand: { label: 'ブランド', color: '#ff9fc4' },
  machine: { label: '機械', color: '#62c94f' },
  tech: { label: '技術', color: '#4da3ff' },
  engine: { label: 'エンジン', color: '#b388ff' },
  factory: { label: '工場', color: '#ff9d3c' },
  event: { label: '出来事', color: '#ff5b55' },
} as const
export type NodeType = keyof typeof nodeTypes

export const linkTypes = {
  brand: { label: 'ブランド・シリーズ', color: '#8fdc80' },
  make: { label: '製造・組立', color: '#ffb066' },
  oem: { label: 'OEM・共通部品', color: '#4da3ff' },
  engine: { label: 'エンジン搭載', color: '#b388ff' },
  tech: { label: '技術の採用・開発', color: '#6fe0f5' },
  next: { label: '後継・発展', color: '#f2f2f2' },
  deal: { label: '提携・買収', color: '#ff6f69' },
  sell: { label: '販売', color: '#fdda01' },
} as const
export type LinkType = keyof typeof linkTypes

export type WorldNode = {
  id: string
  type: NodeType
  name: string
  desc: string
  /** 登場した年。年代スライダーで使う。 */
  year?: number
  /** サイト内の関連記事 */
  href?: string
  /** data/catalogs.json の ID。private や削除済みのものは表示されない。 */
  catalogs?: string[]
}

export type WorldLink = {
  source: string
  target: string
  type: LinkType
  /** source から見た関係の説明 */
  label: string
  year?: number
  /** true: 推定（破線で表示） */
  estimated?: boolean
  evidence: { label: string; href: string }
}

export type World = { title: string; nodes: WorldNode[]; links: WorldLink[] }
