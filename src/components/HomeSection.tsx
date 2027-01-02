'use client'

import { createContext, useContext } from 'react'
import { ChevronDown } from 'lucide-react'

export const OpenSections = createContext<{
  open: string[]
  setOpen: (id: string, open: boolean) => void
}>({ open: [], setOpen: () => {} })

/** トップページの各コンテンツ。最初は見出しだけを表示し、クリックで中身を開く。 */
export default function HomeSection({ id, title, description, count, children }: {
  id: string
  title: string
  description: string
  count?: string
  children: React.ReactNode
}) {
  const { open, setOpen } = useContext(OpenSections)
  return (
    <details
      id={id}
      data-home-section
      open={open.includes(id)}
      onToggle={event => setOpen(id, event.currentTarget.open)}
      className="group/section -scroll-mt-7 border-b border-line bg-page"
    >
      <summary className="cursor-pointer list-none transition-colors hover:bg-band group-open/section:bg-band [&::-webkit-details-marker]:hidden">
        <div className="mx-auto flex max-w-7xl items-center gap-4 px-4 py-4 sm:px-6 sm:py-5">
          <span className="h-9 w-1 shrink-0 bg-yellow" aria-hidden="true" />
          <div className="min-w-0 flex-1 sm:flex sm:items-baseline sm:gap-5">
            <h2 className="shrink-0 text-lg font-bold text-ink sm:text-2xl">{title}</h2>
            <p className="truncate text-sm text-ink-3">{description}</p>
          </div>
          {count && <span className="shrink-0 text-sm tabular-nums text-ink-3">{count}</span>}
          <ChevronDown size={22} className="shrink-0 text-brand-text transition-transform group-open/section:rotate-180 motion-reduce:transition-none" aria-hidden="true" />
        </div>
      </summary>
      <div className="mx-auto max-w-7xl px-4 pb-12 pt-7 sm:px-6 sm:pb-16 sm:pt-9">{children}</div>
    </details>
  )
}
