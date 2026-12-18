'use client'

import Link from 'next/link'
import { useState } from 'react'

import { BookMockup } from '@/components/BookMockup'
import { useCart } from '@/components/cart/CartProvider'
import { Price } from '@/components/cart/Price'
import { QUICK_QUANTITIES } from '@/lib/catalog'
import { discountFor, type Tier } from '@/lib/pricing'

import { QuantityStepper } from './QuantityStepper'
import type { ShopBook } from './shared'

export function ShopBookCard({ book, tiers }: { book: ShopBook; tiers: Tier[] }) {
  const { add, openBag, items } = useCart()
  const [qty, setQty] = useState(book.preset)
  const inBag = items.filter((i) => i.format === 'print').reduce((n, i) => n + i.quantity, 0)
  const tierAfterAdd = discountFor(inBag + qty, tiers)
  const priced = Object.keys(book.prices).length > 0

  return (
    <article className="card group flex flex-col overflow-hidden transition-shadow hover:shadow-[0_20px_44px_-24px_rgba(20,33,61,.45)]">
      {/* Top: cover on a soft stage, category pill + exam badge */}
      <Link href={`/books/${book.slug}`} className="relative block bg-paper-deep/70 px-6 pt-14 pb-7" aria-label={book.title}>
        <div className="absolute inset-x-4 top-4 flex items-start justify-between gap-2">
          {book.categoryLabel ? (
            <span className="whitespace-nowrap rounded-full border border-ink/15 bg-white px-2.5 py-0.5 text-[11px] font-semibold text-ink">{book.categoryLabel}</span>
          ) : (
            <span />
          )}
          {book.exams.length > 0 && (
            <span className="whitespace-nowrap rounded bg-ink px-2 py-0.5 font-mono text-[10px] font-medium text-paper">
              {book.exams.slice(0, 2).join('/')}
            </span>
          )}
        </div>
        <BookMockup book={book.cover} angle={-16} className="mx-auto w-[46%] max-w-[150px] text-[10px] transition-transform duration-300 group-hover:-translate-y-1" />
      </Link>

      {/* Middle: title, description, metadata, unit price */}
      <div className="flex flex-1 flex-col px-5 pt-5">
        {book.badge && <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-ochre-deep">{book.badge}</p>}
        <h3 className="mt-1.5 text-[19px] leading-snug">
          <Link href={`/books/${book.slug}`} className="hover:underline">{book.title}</Link>
        </h3>
        <p className="mt-2 line-clamp-2 text-sm leading-relaxed text-muted">{book.summary}</p>
        {(book.pages || book.edition) && (
          <p className="mt-3 font-mono text-[11px] uppercase tracking-wide text-muted">
            {[book.pages && `${book.pages} pages`, book.edition].filter(Boolean).join(' · ')}
          </p>
        )}
        <p className="mt-auto flex items-baseline gap-1.5 pt-4">
          <span className="font-display text-2xl text-ink">
            <Price prices={book.prices} />
          </span>
          <span className="text-xs text-muted">per copy</span>
        </p>
      </div>

      {/* Bottom: quick quantity + add */}
      <div className="mt-4 border-t border-line bg-paper/60 px-5 py-4">
        {priced ? (
          <>
            <div className="flex items-center justify-between gap-2">
              <QuantityStepper value={qty} onChange={setQty} label={`Copies of ${book.title}`} />
              {tierAfterAdd > 0 && (
                <span className="text-right text-[11px] font-semibold leading-tight text-forest">{inBag > 0 ? `Bag → ${tierAfterAdd}% off` : `${tierAfterAdd}% bulk tier`}</span>
              )}
            </div>
            <div className="mt-2.5 flex gap-1.5" role="group" aria-label="Quick quantity">
              {QUICK_QUANTITIES.map((n) => (
                <button
                  key={n}
                  type="button"
                  onClick={() => setQty(n)}
                  aria-pressed={qty === n}
                  className={`flex-1 rounded-full border py-1 font-mono text-xs transition-colors ${
                    qty === n ? 'border-ink bg-ink text-paper' : 'border-line bg-white text-charcoal hover:border-ink/50'
                  }`}
                >
                  {n}
                </button>
              ))}
            </div>
            <button
              type="button"
              className="btn-primary mt-3 w-full"
              onClick={() => {
                add({ bookId: book.id, slug: book.slug, title: book.title, format: 'print', quantity: qty })
                openBag()
              }}
            >
              Add to Bulk Order
            </button>
          </>
        ) : (
          <Link href="/contact" className="btn-outline w-full">Request a quote</Link>
        )}
      </div>
    </article>
  )
}
