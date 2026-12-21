'use client'

import Link from 'next/link'
import { useState } from 'react'

import { BookMockup } from '@/components/BookMockup'
import { useCart } from '@/components/cart/CartProvider'
import { Price } from '@/components/cart/Price'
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
      <Link href={`/books/${book.slug}`} className="relative block bg-paper-deep/70 px-6 pt-12 pb-5" aria-label={book.title}>
        <div className="absolute inset-x-3 top-3 flex items-start justify-between gap-2">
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
        <BookMockup book={book.cover} angle={-16} className="mx-auto w-[38%] max-w-[110px] text-[8px] transition-transform duration-300 group-hover:-translate-y-1" />
      </Link>

      {/* Title, price and quantity. Summary, pages and edition are on the book page. */}
      <div className="flex flex-1 flex-col px-4 pt-4 pb-4">
        <h3 className="line-clamp-2 text-[17px] leading-snug" title={book.title}>
          <Link href={`/books/${book.slug}`} className="hover:underline">{book.title}</Link>
        </h3>
        {priced ? (
          <div className="mt-auto pt-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="leading-tight">
                <span className="block font-display text-xl text-ink">
                  <Price prices={book.prices} />
                </span>
                <span className={`text-[11px] ${tierAfterAdd > 0 ? 'font-semibold text-forest' : 'text-muted'}`}>
                  {tierAfterAdd > 0 ? `${tierAfterAdd}% bulk off` : 'per copy'}
                </span>
              </p>
              <QuantityStepper value={qty} onChange={setQty} label={`Copies of ${book.title}`} />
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
          </div>
        ) : (
          <div className="mt-auto pt-3">
            <Link href="/contact" className="btn-outline w-full">Request a quote</Link>
          </div>
        )}
      </div>
    </article>
  )
}
