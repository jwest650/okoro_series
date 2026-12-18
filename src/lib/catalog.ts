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

/** Delivery countries offered in the order bag, with the currency usually used there and the phone calling code. */
export const DELIVERY_COUNTRIES: { name: string; currency: CurrencyCode; dial?: string }[] = [
  { name: 'Nigeria', currency: 'NGN', dial: '234' },
  { name: 'Ghana', currency: 'GHS', dial: '233' },
  { name: 'The Gambia', currency: 'GMD', dial: '220' },
  { name: 'Sierra Leone', currency: 'SLE', dial: '232' },
  { name: 'Liberia', currency: 'USD', dial: '231' },
  { name: 'Cameroon', currency: 'USD', dial: '237' },
  { name: 'United Kingdom', currency: 'USD', dial: '44' },
  { name: 'United States', currency: 'USD', dial: '1' },
  { name: 'Other country', currency: 'USD' },
]

/**
 * A customer's phone number in the international digits-only form WhatsApp
 * links need. Local numbers ("0558 207 772") get the calling code of their
 * delivery country. Returns null when it can't be worked out.
 */
export function internationalPhone(phone: string | null | undefined, country: string | null | undefined): string | null {
  const raw = (phone ?? '').trim()
  if (!raw) return null
  const digits = raw.replace(/\D/g, '')
  if (!digits) return null
  if (raw.startsWith('+')) return digits
  if (digits.startsWith('00')) return digits.slice(2)
  const dial = DELIVERY_COUNTRIES.find((c) => c.name === country)?.dial
  if (digits.startsWith('0')) return dial ? dial + digits.slice(1) : null
  // Already starts with the calling code (e.g. "233558207772").
  if (dial && digits.startsWith(dial) && digits.length > 9) return digits
  return dial ? dial + digits : digits.length > 9 ? digits : null
}

export const QUICK_QUANTITIES = [1, 20, 50, 100] as const
export const DEFAULT_BULK_PRESET = 20
