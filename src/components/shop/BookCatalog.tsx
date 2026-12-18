'use client'

import { useState } from 'react'

import { BOOK_CATEGORIES } from '@/lib/catalog'
import type { Tier } from '@/lib/pricing'

import { ShopBookCard } from './ShopBookCard'
import type { ShopBook } from './shared'

const ALL = 'all'

/** Filter tabs + grid of shop cards. Filtering is instant; the URL keeps ?category= for sharing. */
export function BookCatalog({
  books,
  tiers,
  initialCategory,
  syncUrl = false,
}: {
  books: ShopBook[]
  tiers: Tier[]
  initialCategory?: string
  syncUrl?: boolean
}) {
  const valid = BOOK_CATEGORIES.some((c) => c.value === initialCategory)
  const [active, setActive] = useState<string>(valid ? initialCategory! : ALL)
  const tabs = [{ label: 'All Publications', value: ALL }, ...BOOK_CATEGORIES]
  const shown = active === ALL ? books : books.filter((b) => b.category === active)

  function choose(value: string) {
    setActive(value)
    if (syncUrl) {
      const url = new URL(window.location.href)
      if (value === ALL) url.searchParams.delete('category')
      else url.searchParams.set('category', value)
      window.history.replaceState(null, '', url)
    }
  }

  return (
    <div>
      <div className="-mx-5 overflow-x-auto px-5 sm:mx-0 sm:px-0">
        <div role="tablist" aria-label="Filter publications" className="flex w-max gap-1 border-b border-line sm:w-auto">
          {tabs.map((t) => {
            const count = t.value === ALL ? books.length : books.filter((b) => b.category === t.value).length
            const selected = active === t.value
            return (
              <button
                key={t.value}
                type="button"
                role="tab"
                aria-selected={selected}
                onClick={() => choose(t.value)}
                className={`relative -mb-px whitespace-nowrap border-b-2 px-4 py-3 text-sm transition-colors ${
                  selected ? 'border-pen font-semibold text-ink' : 'border-transparent text-muted hover:text-ink'
                }`}
              >
                {t.label}
                <span className={`ml-1.5 font-mono text-[11px] ${selected ? 'text-ink/60' : 'text-muted/70'}`}>{count}</span>
              </button>
            )
          })}
        </div>
      </div>

      <div role="tabpanel" className="mt-8">
        {shown.length ? (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {shown.map((book) => (
              <ShopBookCard key={book.id} book={book} tiers={tiers} />
            ))}
          </div>
        ) : (
          <p className="py-10 text-center text-muted">No publications in this category yet.</p>
        )}
      </div>
    </div>
  )
}
