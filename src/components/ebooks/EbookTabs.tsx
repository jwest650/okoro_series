'use client'

import { useState } from 'react'

import { BOOK_CATEGORIES } from '@/lib/catalog'

const ALL = 'all'

/** Category filter for the ebook grid. Cards are rendered on the server and passed in. */
export function EbookTabs({ items }: { items: { key: number; category: string | null; node: React.ReactNode }[] }) {
  const [active, setActive] = useState(ALL)
  // Only offer tabs that have at least one ebook.
  const tabs = [{ label: 'All E-Books', value: ALL }, ...BOOK_CATEGORIES.filter((c) => items.some((i) => i.category === c.value))]
  const shown = active === ALL ? items : items.filter((i) => i.category === active)

  return (
    <div>
      {tabs.length > 2 && (
        <div className="-mx-5 overflow-x-auto px-5 sm:mx-0 sm:px-0">
          <div role="tablist" aria-label="Filter e-books" className="flex w-max gap-2">
            {tabs.map((t) => {
              const selected = active === t.value
              const count = t.value === ALL ? items.length : items.filter((i) => i.category === t.value).length
              return (
                <button
                  key={t.value}
                  type="button"
                  role="tab"
                  aria-selected={selected}
                  onClick={() => setActive(t.value)}
                  className={`whitespace-nowrap rounded-full border px-4 py-2 text-sm transition-colors ${
                    selected ? 'border-ink bg-ink text-paper' : 'border-line bg-white text-charcoal hover:border-ink/40'
                  }`}
                >
                  {t.label}
                  <span className={`ml-1.5 font-mono text-[11px] ${selected ? 'text-paper/60' : 'text-muted'}`}>{count}</span>
                </button>
              )
            })}
          </div>
        </div>
      )}
      <div role="tabpanel" className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {shown.map((i) => (
          <div key={i.key} className="flex">{i.node}</div>
        ))}
      </div>
    </div>
  )
}
