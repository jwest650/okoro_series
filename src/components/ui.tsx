import Link from 'next/link'

import { deskTabFor } from '@/lib/desk'
import type { ExchangeRates } from '@/lib/currency'
import { pricesFor } from '@/lib/pricing'
import type { Book, Post, SampleFile } from '@/payload-types'

import { BookCover } from './BookCover'
import { Price } from './cart/Price'

export function PageHeader({
  eyebrow,
  title,
  intro,
  children,
}: {
  eyebrow?: string
  title: string
  intro?: string | null
  children?: React.ReactNode
}) {
  return (
    <section className="border-b border-line bg-paper-deep/50">
      <div className="container-x py-14 sm:py-20">
        {eyebrow && <p className="eyebrow mb-3">{eyebrow}</p>}
        <h1 className="max-w-3xl text-4xl leading-[1.08] sm:text-5xl">{title}</h1>
        {intro && <p className="mt-5 max-w-2xl text-lg leading-relaxed text-muted">{intro}</p>}
        {children}
      </div>
    </section>
  )
}

export function SectionHeading({
  eyebrow,
  title,
  intro,
  action,
}: {
  eyebrow?: string
  title: string
  intro?: string
  action?: React.ReactNode
}) {
  return (
    <div className="mb-10 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div className="max-w-2xl">
        {eyebrow && <p className="eyebrow mb-3">{eyebrow}</p>}
        <h2 className="text-3xl leading-tight sm:text-4xl">{title}</h2>
        {intro && <p className="mt-3 text-muted">{intro}</p>}
      </div>
      {action}
    </div>
  )
}

export function BookCard({ book, rates }: { book: Book; rates?: ExchangeRates | null }) {
  return (
    <Link href={`/books/${book.slug}`} className="group flex flex-col">
      <BookCover book={book} className="text-[15px] transition-transform duration-300 group-hover:-translate-y-1" />
      <div className="mt-4 flex flex-wrap gap-1.5">
        {book.printAvailable && <span className="rounded bg-ink/5 px-2 py-0.5 text-[11px] font-medium text-ink">Print</span>}
        {book.ebookAvailable && <span className="rounded bg-ochre/15 px-2 py-0.5 text-[11px] font-medium text-ochre-deep">Ebook</span>}
      </div>
      <h3 className="mt-2 text-lg leading-snug group-hover:underline">{book.title}</h3>
      <p className="mt-1 line-clamp-2 text-sm text-muted">{book.summary}</p>
      <p className="mt-2 text-sm font-semibold">
        <Price prices={pricesFor(book, book.printAvailable ? 'print' : 'ebook', rates)} />
      </p>
    </Link>
  )
}

/** URL of a book's public sample chapter, if one is uploaded. */
export function sampleUrl(book: Pick<Book, 'sampleChapter'>): string | null {
  const file = typeof book.sampleChapter === 'object' ? (book.sampleChapter as SampleFile | null) : null
  return file?.url ?? null
}

export function SampleLink({ book, className = 'btn-outline w-full' }: { book: Pick<Book, 'sampleChapter'>; className?: string }) {
  const url = sampleUrl(book)
  if (!url) return null
  return (
    <a href={url} target="_blank" rel="noopener noreferrer" className={className}>
      <svg viewBox="0 0 20 20" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden>
        <path d="M4 3h8l4 4v10H4z" strokeLinejoin="round" />
        <path d="M12 3v4h4M7 11h6M7 14h4" strokeLinecap="round" />
      </svg>
      Read a free sample (PDF)
    </a>
  )
}

export function categoryLabel(value: string | null | undefined): string {
  return deskTabFor(value).label
}

export function formatDate(value: string | null | undefined): string {
  if (!value) return ''
  return new Date(value).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })
}

export function PostCard({ post }: { post: Post }) {
  return (
    <Link href={`/insights/${post.slug}`} className="card group flex flex-col p-6 transition-shadow hover:shadow-md">
      <div className="flex items-center gap-3 text-xs">
        <span className="font-semibold uppercase tracking-wider text-ochre-deep">{categoryLabel(post.category)}</span>
        <span className="text-muted">{formatDate(post.publishedAt)}</span>
      </div>
      <h3 className="mt-3 text-xl leading-snug group-hover:underline">{post.title}</h3>
      <p className="mt-2 line-clamp-3 text-sm leading-relaxed text-muted">{post.excerpt}</p>
    </Link>
  )
}

export function Check() {
  return (
    <svg viewBox="0 0 20 20" className="mt-0.5 h-5 w-5 flex-none text-ochre" fill="currentColor" aria-hidden>
      <path
        fillRule="evenodd"
        d="M16.7 5.3a1 1 0 0 1 0 1.4l-8 8a1 1 0 0 1-1.4 0l-4-4a1 1 0 1 1 1.4-1.4L8 12.6l7.3-7.3a1 1 0 0 1 1.4 0z"
        clipRule="evenodd"
      />
    </svg>
  )
}

export function Notice({ tone = 'info', children }: { tone?: 'info' | 'success' | 'error'; children: React.ReactNode }) {
  const styles = {
    info: 'border-ochre/40 bg-ochre/10',
    success: 'border-forest/30 bg-forest/10 text-forest',
    error: 'border-oxblood/30 bg-oxblood/10 text-oxblood',
  }[tone]
  return <div className={`rounded-md border px-4 py-3 text-sm ${styles}`}>{children}</div>
}
