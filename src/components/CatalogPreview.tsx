import Image from 'next/image'
import Link from 'next/link'
import { ArrowRight } from 'lucide-react'

export type CatalogTile = { id: string; maker: string; model: string; thumb: string }

export default function CatalogPreview({ items }: { items: CatalogTile[] }) {
  return (
    <>
      <ul className="grid grid-cols-2 gap-4 sm:grid-cols-4 lg:grid-cols-6">
        {items.map(({ id, maker, model, thumb }) => {
          const name = [maker, model].filter(Boolean).join(' ') || 'カタログ'
          return (
            <li key={id} className="min-w-0">
              <Link href={'/catalogs?item=' + id} prefetch={false} className="group block text-ink hover:text-ink">
                <span className="relative block aspect-[.728] bg-band ring-1 ring-line transition group-hover:ring-2 group-hover:ring-brand">
                  <Image unoptimized fill src={thumb} alt="" className="object-contain" />
                </span>
                <span className="mt-2 line-clamp-2 text-sm font-bold leading-5 group-hover:text-brand-text group-hover:underline">{name}</span>
              </Link>
            </li>
          )
        })}
      </ul>
      <div className="mt-8 flex justify-center">
        <Link href="/catalogs" className="btn-primary">
          全てのカタログを見る <ArrowRight size={16} aria-hidden="true" />
        </Link>
      </div>
    </>
  )
}
