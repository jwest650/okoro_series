import { RichText } from '@/components/RichText'
import { sampleUrl } from '@/components/ui'
import { bookCategoryLabel } from '@/lib/catalog'
import type { ExchangeRates } from '@/lib/currency'
import { pricesFor } from '@/lib/pricing'
import type { Book } from '@/payload-types'

import { EbookCard, type EbookCardProps } from './EbookCard'
import { EbookTabs } from './EbookTabs'

export const EBOOK_COPY = {
  eyebrow: 'Instant Digital Access',
  // Non-breaking hyphen so narrow screens never split "E-" / "Book".
  heading: 'Okoro Series E‑Book Library',
  intro:
    'Prefer studying on your tablet, laptop, or smartphone? Download DRM-friendly digital editions with searchable past questions, clickable marking rubrics, and instant global delivery.',
}

export const DEFAULT_EBOOK_TAGS = ['Printable Worksheets Included', 'Lifetime Updates']

/** Shapes published ebooks for the cards, rendering each excerpt on the server. */
export function toEbookCards(
  books: Book[],
  { rates, tags }: { rates?: ExchangeRates | null; tags?: string[] } = {},
): (EbookCardProps & { category: string | null })[] {
  return books
    .filter((b) => b.ebookAvailable)
    .map((book) => ({
      category: book.category ?? null,
      book: {
        id: book.id,
        slug: book.slug ?? '',
        title: book.title,
        summary: book.summary,
        categoryLabel: bookCategoryLabel(book.category),
        pages: book.pages ?? null,
        cover: { title: book.title, subtitle: book.subtitle, cover: book.cover, coverColor: book.coverColor, exams: book.exams },
      },
      prices: pricesFor(book, 'ebook', rates),
      formatTag: book.epubFile ? 'Instant PDF + EPUB' : 'Instant PDF',
      tags: tags ?? DEFAULT_EBOOK_TAGS,
      samplePdf: sampleUrl(book),
      excerpt: book.excerpt ? <RichText data={book.excerpt} className="reader-prose" /> : null,
    }))
}

/** Grid of ebook cards, optionally with category filter tabs. */
export function EbookLibrary({
  books,
  rates,
  tags,
  limit,
  tabs = false,
}: {
  books: Book[]
  rates?: ExchangeRates | null
  tags?: string[]
  limit?: number
  tabs?: boolean
}) {
  const cards = toEbookCards(books, { rates, tags }).slice(0, limit)
  if (!cards.length) return <p className="text-muted">E-books are coming soon.</p>

  const items = cards.map(({ category, ...props }) => ({ key: props.book.id, category, node: <EbookCard {...props} /> }))
  if (tabs) return <EbookTabs items={items} />
  return <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">{items.map((i) => <div key={i.key} className="flex">{i.node}</div>)}</div>
}
