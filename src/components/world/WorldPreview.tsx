'use client'

import WorldExplorer from './WorldExplorer'
import { worldCat } from '@/data/worldCat'

export default function WorldPreview() {
  return (
    <>
      <h3 className="mb-3 text-lg font-bold text-ink">{worldCat.title}</h3>
      <WorldExplorer world={worldCat} compact />
    </>
  )
}
