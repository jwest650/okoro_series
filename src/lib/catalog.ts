import type { CurrencyCode } from './currency'

/** Who a book is for. Stored values; do not rename. */
export const BOOK_LEVELS = [
  { label: 'Junior secondary', value: 'junior' },
  { label: 'Senior secondary', value: 'senior' },
  { label: 'Final exam (all levels)', value: 'final' },
  { label: 'Teachers', value: 'teachers' },
] as const

/** Bookshop filter tabs. "All Publications" is the absence of a category filter. */
export const BOOK_CATEGORIES = [
  { label: 'Past Questions', value: 'past-questions' },
  { label: 'Essay & Summary', value: 'essay-summary' },
  { label: 'Grammar & Lexis', value: 'grammar-lexis' },
] as const

export type BookCategory = (typeof BOOK_CATEGORIES)[number]['value']

export function bookCategoryLabel(value: string | null | undefined): string | null {
  return BOOK_CATEGORIES.find((c) => c.value === value)?.label ?? null
}

/** Delivery countries offered in the order bag, with the currency usually used there. */
export const DELIVERY_COUNTRIES: { name: string; currency: CurrencyCode }[] = [
  { name: 'Nigeria', currency: 'NGN' },
  { name: 'Ghana', currency: 'GHS' },
  { name: 'The Gambia', currency: 'GMD' },
  { name: 'Sierra Leone', currency: 'SLE' },
  { name: 'Liberia', currency: 'USD' },
  { name: 'Cameroon', currency: 'USD' },
  { name: 'United Kingdom', currency: 'USD' },
  { name: 'United States', currency: 'USD' },
  { name: 'Other country', currency: 'USD' },
]

export const QUICK_QUANTITIES = [1, 20, 50, 100] as const
export const DEFAULT_BULK_PRESET = 20
