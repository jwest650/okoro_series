import type { Book } from '@/payload-types'

import { CURRENCIES, CURRENCY_ORDER, type CurrencyCode, type ExchangeRates } from './currency'

export type Format = 'print' | 'ebook'
export type Tier = { minQuantity: number; discountPercent: number }

export const FALLBACK_TIERS: Tier[] = [
  { minQuantity: 20, discountPercent: 10 },
  { minQuantity: 50, discountPercent: 20 },
  { minQuantity: 100, discountPercent: 30 },
]

export function round(amount: number, currency: CurrencyCode): number {
  const factor = 10 ** CURRENCIES[currency].decimals
  return Math.round(amount * factor) / factor
}

type PriceFields = Pick<Book, 'printPriceNGN' | 'printPriceUSD' | 'ebookPriceNGN' | 'ebookPriceUSD'>

/** A price typed in on the book itself (only NGN and USD have fields). */
function ownPrice(book: PriceFields, format: Format, currency: CurrencyCode): number | null {
  const value = (book as Record<string, unknown>)[`${format}Price${currency}`]
  return typeof value === 'number' && value > 0 ? value : null
}

/**
 * Unit price in a currency: the book's own price if set, otherwise converted
 * with the Site settings exchange rates (rounded up to a whole unit so
 * converted prices look tidy). Converts from the $ price, or from the ₦ price
 * when there is no $ price. Null if it can't be priced.
 */
export function basePrice(
  book: PriceFields,
  format: Format,
  currency: CurrencyCode,
  rates?: ExchangeRates | null,
): number | null {
  const own = ownPrice(book, format, currency)
  if (own !== null) return own
  let usd = ownPrice(book, format, 'USD')
  if (usd === null) {
    // Only a naira price: turn it into dollars with the naira rate first.
    const ngn = ownPrice(book, format, 'NGN')
    const ngnRate = rates?.NGN
    if (ngn !== null && ngnRate && ngnRate > 0) usd = ngn / ngnRate
  }
  const rate = currency === 'USD' ? 1 : rates?.[currency]
  if (usd === null || !rate || rate <= 0) return null
  return Math.ceil(usd * rate)
}

/** Unit prices in every currency that can be priced, for client-side display. */
export function pricesFor(
  book: PriceFields,
  format: Format,
  rates?: ExchangeRates | null,
): Partial<Record<CurrencyCode, number>> {
  const out: Partial<Record<CurrencyCode, number>> = {}
  for (const c of CURRENCY_ORDER) {
    const p = basePrice(book, format, c, rates)
    if (p !== null) out[c] = p
  }
  return out
}

export function isAvailable(book: Book, format: Format): boolean {
  return format === 'print' ? Boolean(book.printAvailable) : Boolean(book.ebookAvailable)
}

export function tiersFor(book: Pick<Book, 'bulkTiers'>, defaultTiers?: Tier[] | null): Tier[] {
  const own = (book.bulkTiers ?? []).map((t) => ({
    minQuantity: t.minQuantity,
    discountPercent: t.discountPercent,
  }))
  const tiers = own.length ? own : defaultTiers?.length ? defaultTiers : FALLBACK_TIERS
  return [...tiers].sort((a, b) => a.minQuantity - b.minQuantity)
}

export function discountFor(quantity: number, tiers: Tier[]): number {
  let discount = 0
  for (const tier of tiers) if (quantity >= tier.minQuantity) discount = tier.discountPercent
  return discount
}

/** The next tier above a quantity, if any (for "add N more copies" nudges). */
export function nextTierFor(quantity: number, tiers: Tier[]): Tier | null {
  return tiers.find((t) => t.minQuantity > quantity) ?? null
}

/** Site-wide tiers from Site settings, falling back to the built-in defaults. */
export function siteTiers(settings: { defaultBulkTiers?: Tier[] | null }): Tier[] {
  return tiersFor({ bulkTiers: [] }, settings.defaultBulkTiers)
}

/** "20–49 Copies (10% Off)", "100+ Copies (30% Off)" for each tier. */
export function tierRanges(tiers: Tier[]): { label: string; discountPercent: number; minQuantity: number }[] {
  return tiers.map((t, i) => {
    const next = tiers[i + 1]
    const range = next ? `${t.minQuantity}–${next.minQuantity - 1}` : `${t.minQuantity}+`
    return { label: `${range} Copies`, discountPercent: t.discountPercent, minQuantity: t.minQuantity }
  })
}

export type PricedLine = {
  unitPrice: number
  discountPercent: number
  lineTotal: number
  gross: number
}

/**
 * Ebooks are single-licence (qty 1, no bulk discount). Print copies get the
 * bulk discount for the whole bag (`printDiscount`), worked out by the caller
 * from the total number of printed copies ordered.
 */
export function priceLine(
  book: Book,
  format: Format,
  quantity: number,
  currency: CurrencyCode,
  opts: { printDiscount?: number; rates?: ExchangeRates | null } = {},
): PricedLine | null {
  const { printDiscount = 0, rates } = opts
  const unit = basePrice(book, format, currency, rates)
  if (unit === null || !isAvailable(book, format)) return null
  const qty = format === 'ebook' ? 1 : quantity
  const discountPercent = format === 'print' ? printDiscount : 0
  const gross = round(unit * qty, currency)
  const lineTotal = round(gross * (1 - discountPercent / 100), currency)
  return { unitPrice: unit, discountPercent, lineTotal, gross }
}

/** Reads the exchange-rate group from Site settings. */
export function ratesFrom(settings: {
  exchangeRates?: { ghs?: number | null; gmd?: number | null; sle?: number | null; ngn?: number | null } | null
}): ExchangeRates {
  const r = settings.exchangeRates ?? {}
  return { GHS: r.ghs, GMD: r.gmd, SLE: r.sle, NGN: r.ngn }
}
