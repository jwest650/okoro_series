'use client'

import Link from 'next/link'
import { useRef, useState } from 'react'

import { CopyButton } from '@/components/CopyButton'
import { DESK_TABS } from '@/lib/desk'

export type DeskItem = {
  id: number
  slug: string
  title: string
  excerpt: string
  tab: string
  tabLabel: string
  tone: 'forest' | 'oxblood' | 'ochre'
  date: string
  dateTime: string
  minutes: number
  body: React.ReactNode
}

const BADGE: Record<DeskItem['tone'], string> = {
  forest: 'bg-forest/10 text-forest',
  oxblood: 'bg-oxblood/10 text-oxblood',
  ochre: 'bg-ochre/15 text-ochre-deep',
}

/** Next steps under each note, depending on what it is about. */
const NEXT: Record<string, { label: string; href: string }[]> = {
  tips: [
    { label: 'Browse the books', href: '/books' },
    { label: 'Book a pre-exam clinic', href: '/talks#book' },
  ],
  marking: [
    { label: 'Book a marking workshop', href: '/talks#book' },
    { label: 'Get the e-books', href: '/ebooks' },
  ],
  news: [
    { label: 'Request a tour date', href: '/talks#book' },
    { label: 'Apply as Country Agent', href: '/agents#apply' },
  ],
}

function Meta({ item }: { item: DeskItem }) {
  return (
    <div className="flex flex-col items-start gap-2 text-xs">
      <span className={`rounded-full px-2.5 py-1 font-semibold ${BADGE[item.tone]}`}>{item.tabLabel}</span>
      <span className="whitespace-nowrap text-muted">
        <time dateTime={item.dateTime}>{item.date}</time>
        <span aria-hidden className="mx-1.5">·</span>
        <span className="font-mono">{item.minutes} min read</span>
      </span>
    </div>
  )
}

export function DeskGrid({ items, tabs }: { items: DeskItem[]; tabs: boolean }) {
  const [active, setActive] = useState('all')
  const [open, setOpen] = useState<DeskItem | null>(null)
  const dialogRef = useRef<HTMLDialogElement>(null)
  const shown = active === 'all' ? items : items.filter((i) => i.tab === active)

  function read(item: DeskItem) {
    setOpen(item)
    dialogRef.current?.showModal()
  }

  return (
    <div>
      {tabs && (
        <div className="-mx-5 mb-8 overflow-x-auto px-5 sm:mx-0 sm:px-0">
          <div role="tablist" aria-label="Filter notes" className="flex w-max gap-1 border-b border-line sm:w-auto">
            {[{ key: 'all', label: 'All Updates' }, ...DESK_TABS].map((t) => {
              const selected = active === t.key
              const count = t.key === 'all' ? items.length : items.filter((i) => i.tab === t.key).length
              return (
                <button
                  key={t.key}
                  type="button"
                  role="tab"
                  aria-selected={selected}
                  onClick={() => setActive(t.key)}
                  className={`-mb-px whitespace-nowrap border-b-2 px-4 py-3 text-sm transition-colors ${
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
      )}

      {shown.length ? (
        <div role={tabs ? 'tabpanel' : undefined} className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {shown.map((item) => (
            <article key={item.id} className="card group relative flex flex-col p-6 transition-shadow hover:shadow-[0_18px_40px_-24px_rgba(20,33,61,.45)] sm:p-7">
              <Meta item={item} />
              <h3 className="mt-4 text-[1.35rem] font-semibold leading-snug">
                {/* A real link (for search engines and new tabs) that opens the reader on a normal click. */}
                <Link
                  href={`/insights/${item.slug}`}
                  onClick={(e) => {
                    if (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return
                    e.preventDefault()
                    read(item)
                  }}
                  className="after:absolute after:inset-0 after:rounded-xl focus-visible:outline-none group-focus-within:underline"
                >
                  {item.title}
                </Link>
              </h3>
              <p className="mt-3 line-clamp-3 text-[15px] leading-relaxed text-muted">{item.excerpt}</p>
              <p className="mt-auto pt-6 text-sm font-semibold text-ink">
                <span className="underline decoration-line decoration-2 underline-offset-4 transition-colors group-hover:decoration-ink">Read the note</span>
                <span aria-hidden> →</span>
              </p>
            </article>
          ))}
        </div>
      ) : (
        <p className="py-10 text-center text-muted">No notes in this category yet.</p>
      )}

      {/* Reading modal */}
      <dialog
        ref={dialogRef}
        aria-label={open ? open.title : 'Note'}
        onClick={(e) => e.target === e.currentTarget && e.currentTarget.close()}
        onClose={() => setOpen(null)}
        className="m-auto h-[min(92dvh,880px)] w-[min(720px,calc(100vw-1.5rem))] max-w-none overflow-hidden rounded-xl bg-[#fdfbf7] p-0 text-charcoal shadow-2xl backdrop:bg-ink/70 backdrop:backdrop-blur-sm open:flex open:flex-col"
      >
        {open && (
          <>
            <header className="flex flex-none items-center justify-between gap-4 border-b border-line px-5 py-3 sm:px-8">
              <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-ochre-deep">The Examiner’s Desk</p>
              <form method="dialog">
                <button className="rounded-md p-2 text-ink hover:bg-paper-deep" aria-label="Close">
                  <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden>
                    <path d="M6 6l12 12M18 6L6 18" strokeLinecap="round" />
                  </svg>
                </button>
              </form>
            </header>
            <div className="flex-1 overflow-y-auto">
              <div className="mx-auto max-w-[62ch] px-5 py-8 sm:px-8 sm:py-10">
                <Meta item={open} />
                <h2 className="mt-4 text-3xl leading-tight sm:text-[2.1rem]">{open.title}</h2>
                <p className="mt-4 border-l-2 border-ochre pl-4 text-lg leading-relaxed text-charcoal">{open.excerpt}</p>
                {open.body && <div className="mt-8">{open.body}</div>}
              </div>
            </div>
            <footer className="flex flex-none flex-col gap-3 border-t border-line bg-white px-5 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-8">
              <div className="flex flex-wrap gap-2">
                {(NEXT[open.tab] ?? NEXT.tips).map((l, i) => (
                  <Link key={l.href + l.label} href={l.href} className={i === 0 ? 'btn-primary py-2.5' : 'btn-outline py-2.5'}>
                    {l.label}
                  </Link>
                ))}
              </div>
              <div className="flex items-center gap-3 text-sm">
                <CopyButton value={typeof window === 'undefined' ? '' : `${window.location.origin}/insights/${open.slug}`} label="Copy link" />
                <Link href={`/insights/${open.slug}`} className="font-semibold text-ink underline underline-offset-4">Open page</Link>
              </div>
            </footer>
          </>
        )}
      </dialog>
    </div>
  )
}
