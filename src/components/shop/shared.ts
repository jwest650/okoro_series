/** Server-safe helpers shared by the bookshop components and the pages that use them. */
import { bookCategoryLabel, DEFAULT_BULK_PRESET } from '@/lib/catalog'
import type { CurrencyCode, ExchangeRates } from '@/lib/currency'
import { pricesFor, type Tier } from '@/lib/pricing'
import type { Book } from '@/payload-types'

export const SHOP_COPY = {
  eyebrow: 'School & Bookstore Supply',
  heading: 'Physical Textbooks & Annotated Past Questions',
  bannerLead: 'Bulk School & Distributor Discounts Applied Automatically',
}

export type CoverBook = Pick<Book, 'title' | 'subtitle' | 'cover' | 'coverColor' | 'exams'>

export type ShopBook = {
  id: number
  slug: string
  title: string
  category: string | null
  categoryLabel: string | null
  exams: string[]
  prices: Partial<Record<CurrencyCode, number>>
  preset: number
  cover: CoverBook
}

/** Printed books, shaped for the client-side catalogue. */
export function toShopBooks(books: Book[], rates?: ExchangeRates | null): ShopBook[] {
  return books
    .filter((b) => b.printAvailable)
    .map((b) => ({
      id: b.id,
      slug: b.slug ?? '',
      title: b.title,
      category: b.category ?? null,
      categoryLabel: bookCategoryLabel(b.category),
      exams: b.exams ?? [],
      prices: pricesFor(b, 'print', rates),
      preset: b.bulkPreset && b.bulkPreset > 0 ? b.bulkPreset : DEFAULT_BULK_PRESET,
      cover: { title: b.title, subtitle: b.subtitle, cover: b.cover, coverColor: b.coverColor, exams: b.exams },
    }))
}

export type { Tier }
