'use client'

import { useEffect, useId, useRef, useState } from 'react'
import { ChevronDown, X } from 'lucide-react'

type Props = {
  label: string
  options: string[]
  selected: string[]
  onChange: (values: string[]) => void
  alignRight?: boolean
}

export default function CatalogFilter({ label, options, selected, onChange, alignRight }: Props) {
  const [open, setOpen] = useState(false)
  const [search, setSearch] = useState('')
  const container = useRef<HTMLDivElement>(null)
  const trigger = useRef<HTMLButtonElement>(null)
  const panelId = useId()

  function close() {
    setOpen(false)
    setSearch('')
  }

  useEffect(() => {
    if (!open) return
    function outside(event: Event) {
      if (event.target instanceof Node && !container.current?.contains(event.target)) close()
    }
    document.addEventListener('pointerdown', outside)
    document.addEventListener('focusin', outside)
    return () => {
      document.removeEventListener('pointerdown', outside)
      document.removeEventListener('focusin', outside)
    }
  }, [open])

  const term = search.trim().normalize('NFKC').toLowerCase()
  const matches = options.filter(name => name.normalize('NFKC').toLowerCase().includes(term))
  function toggle(name: string) {
    onChange(selected.includes(name) ? selected.filter(value => value !== name) : [...selected, name])
  }

  return (
    <div ref={container} className="relative min-w-0" onKeyDown={event => {
      if (event.key === 'Escape' && open) {
        event.preventDefault()
        close()
        trigger.current?.focus()
      }
    }}>
      <button ref={trigger} type="button" aria-label={label + 'で絞り込み'} aria-expanded={open}
        aria-controls={open ? panelId : undefined} onClick={() => open ? close() : setOpen(true)}
        className={`flex h-full w-full cursor-pointer items-center justify-between gap-1 border px-3 py-2.5 text-sm hover:border-brand ${selected.length ? 'border-brand bg-band text-brand-text' : 'border-line-strong bg-surface'}`}>
        <span>{label}</span>
        {selected.length > 0 && <span className="ml-auto text-xs font-bold">{selected.length}件</span>}
        <ChevronDown aria-hidden size={16} className={open ? 'rotate-180' : ''} />
      </button>
      {open && <div id={panelId} className={`absolute top-full z-30 mt-1 w-[min(20rem,calc(100vw-2rem))] border border-line-strong bg-surface p-3 shadow-lg ${alignRight ? 'right-0' : 'left-0'}`}>
        <div className="mb-2 flex items-center justify-between gap-2 text-sm">
          <span className="font-bold">{label}を複数選択</span>
          <button type="button" className="cursor-pointer text-xs text-brand-text underline disabled:opacity-50"
            disabled={!selected.length} onClick={() => onChange([])}>すべて解除</button>
        </div>
        {options.length > 8 && <input type="search" aria-label={label + 'の候補を検索'} placeholder="候補を検索"
          value={search} onChange={e => setSearch(e.target.value)}
          className="mb-2 w-full border border-line bg-surface px-2 py-1.5 text-base" />}
        <div role="group" aria-label={label} className="max-h-[min(40dvh,19rem)] overflow-y-auto overscroll-contain">
          {matches.map(name => (
            <label key={name} className="flex min-h-10 cursor-pointer items-center gap-3 px-2 py-2 text-sm hover:bg-band">
              <input type="checkbox" checked={selected.includes(name)} onChange={() => toggle(name)}
                className="size-4 shrink-0 cursor-pointer accent-brand" />
              <span className="[overflow-wrap:anywhere]">{name}</span>
            </label>
          ))}
          {!matches.length && <p className="py-3 text-sm text-ink-2">該当する候補がありません。</p>}
        </div>
        <button type="button" className="mt-2 flex w-full cursor-pointer items-center justify-center gap-1 bg-band py-2 text-sm font-bold"
          onClick={() => {close(); trigger.current?.focus()}}><X size={15} aria-hidden />閉じる</button>
      </div>}
    </div>
  )
}
