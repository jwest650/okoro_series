import 'server-only'

import crypto from 'crypto'
import type { Payload } from 'payload'

import type { Agent, Book, Order } from '@/payload-types'

import { commissionRateFor } from './commission'
import type { CurrencyCode } from './currency'
import { basePrice, discountFor, isAvailable, nextTierFor, priceLine, ratesFrom, round, siteTiers, type Format, type Tier } from './pricing'

export type CartLineInput = { bookId: number; format: Format; quantity: number }

export type QuotedLine = {
  bookId: number
  title: string
  slug: string
  format: Format
  quantity: number
  unitPrice: number
  discountPercent: number
  lineTotal: number
  gross: number
}

export type Quote = {
  currency: CurrencyCode
  lines: QuotedLine[]
  unavailable: CartLineInput[]
  subtotal: number
  discountTotal: number
  total: number
  hasPrint: boolean
  hasEbook: boolean
  /** Printed copies in the bag; the bulk tier is chosen from this total. */
  printQuantity: number
  /** Bulk discount applied to every printed line. */
  discountPercent: number
  nextTier: Tier | null
  tiers: Tier[]
}

export function sanitizeCart(input: unknown): CartLineInput[] {
  if (!Array.isArray(input)) return []
  const seen = new Set<string>()
  const out: CartLineInput[] = []
  for (const raw of input.slice(0, 50)) {
    const bookId = Number(raw?.bookId)
    const format = raw?.format === 'ebook' ? 'ebook' : raw?.format === 'print' ? 'print' : null
    const quantity = Math.floor(Number(raw?.quantity))
    if (!Number.isInteger(bookId) || bookId <= 0 || !format) continue
    const key = `${bookId}:${format}`
    if (seen.has(key)) continue
    seen.add(key)
    out.push({
      bookId,
      format,
      quantity: format === 'ebook' ? 1 : Math.min(10000, Math.max(1, quantity || 1)),
    })
  }
  return out
}

/** Prices a cart from the database. Never trusts prices sent by the browser. */
export async function quote(payload: Payload, items: CartLineInput[], currency: CurrencyCode): Promise<Quote> {
  const settings = await payload.findGlobal({ slug: 'site-settings', depth: 0 })
  const rates = ratesFrom(settings)
  const tiers = siteTiers(settings)

  const ids = [...new Set(items.map((i) => i.bookId))]
  const books = ids.length
    ? (
        await payload.find({
          collection: 'books',
          where: { and: [{ id: { in: ids } }, { _status: { equals: 'published' } }] },
          limit: ids.length,
          depth: 0,
        })
      ).docs
    : []
  const byId = new Map<number, Book>(books.map((b) => [b.id, b]))

  // The bulk tier is chosen from the total printed copies across the whole bag.
  const printQuantity = items.reduce((n, item) => {
    const book = byId.get(item.bookId)
    const sellable = item.format === 'print' && book && isAvailable(book, 'print') && basePrice(book, 'print', currency, rates) !== null
    return sellable ? n + item.quantity : n
  }, 0)
  const printDiscount = discountFor(printQuantity, tiers)

  const lines: QuotedLine[] = []
  const unavailable: CartLineInput[] = []
  for (const item of items) {
    const book = byId.get(item.bookId)
    const priced = book ? priceLine(book, item.format, item.quantity, currency, { printDiscount, rates }) : null
    if (!book || !priced) {
      unavailable.push(item)
      continue
    }
    lines.push({
      bookId: book.id,
      title: book.title,
      slug: book.slug ?? '',
      format: item.format,
      quantity: item.format === 'ebook' ? 1 : item.quantity,
      ...priced,
    })
  }

  const subtotal = round(lines.reduce((s, l) => s + l.gross, 0), currency)
  const total = round(lines.reduce((s, l) => s + l.lineTotal, 0), currency)
  return {
    currency,
    lines,
    unavailable,
    subtotal,
    discountTotal: round(subtotal - total, currency),
    total,
    hasPrint: lines.some((l) => l.format === 'print'),
    hasEbook: lines.some((l) => l.format === 'ebook'),
    printQuantity,
    discountPercent: printDiscount,
    nextTier: nextTierFor(printQuantity, tiers),
    tiers,
  }
}

export async function findApprovedAgent(payload: Payload, code: string | undefined | null): Promise<Agent | null> {
  const clean = (code ?? '').trim().toUpperCase()
  if (!/^[A-Z0-9]{4,16}$/.test(clean)) return null
  const res = await payload.find({
    collection: 'agents',
    where: { and: [{ referralCode: { equals: clean } }, { status: { equals: 'approved' } }] },
    limit: 1,
    depth: 0,
    overrideAccess: true,
  })
  return res.docs[0] ?? null
}

function newOrderNumber(): string {
  const d = new Date()
  const ymd = `${String(d.getUTCFullYear()).slice(2)}${String(d.getUTCMonth() + 1).padStart(2, '0')}${String(d.getUTCDate()).padStart(2, '0')}`
  return `OS-${ymd}-${crypto.randomBytes(3).toString('hex').toUpperCase()}`
}

export type CustomerInput = {
  name: string
  email: string
  phone?: string
  organisation?: string
  country: string
  address?: string
  notes?: string
}

export async function createOrder(
  payload: Payload,
  args: {
    quote: Quote
    customer: CustomerInput
    paymentMethod: 'online' | 'invoice' | 'whatsapp'
    provider?: 'paystack' | 'stripe' | 'test'
    referralCode?: string | null
    proforma?: boolean
  },
): Promise<Order> {
  const { quote: q } = args
  const agent = await findApprovedAgent(payload, args.referralCode)
  const rate = agent ? commissionRateFor(agent, q.printQuantity) : 0

  return payload.create({
    collection: 'orders',
    overrideAccess: true,
    data: {
      orderNumber: newOrderNumber(),
      status: 'pending',
      paymentMethod: args.paymentMethod,
      provider: args.provider,
      proforma: Boolean(args.proforma),
      customer: args.customer,
      buyer: args.customer.name,
      items: q.lines.map((l) => ({
        book: l.bookId,
        title: l.title,
        format: l.format,
        quantity: l.quantity,
        unitPrice: l.unitPrice,
        discountPercent: l.discountPercent,
        lineTotal: l.lineTotal,
      })),
      currency: q.currency,
      subtotal: q.subtotal,
      discountTotal: q.discountTotal,
      total: q.total,
      agent: agent?.id,
      referralCode: agent?.referralCode,
      commissionRate: agent ? rate : undefined,
      commissionAmount: agent ? round((q.total * rate) / 100, q.currency) : 0,
      commissionStatus: 'none',
    },
  })
}

/**
 * Marks an order paid after the provider confirms it. Idempotent, and
 * refuses if the amount/currency paid doesn't match the order.
 */
export async function markOrderPaid(
  payload: Payload,
  args: {
    where: { id: number } | { orderNumber: string }
    provider: 'paystack' | 'stripe' | 'test'
    reference: string
    amountMinor?: number
    currency?: string
  },
): Promise<Order | null> {
  const res = await payload.find({
    collection: 'orders',
    where: 'id' in args.where ? { id: { equals: args.where.id } } : { orderNumber: { equals: args.where.orderNumber } },
    limit: 1,
    depth: 0,
    overrideAccess: true,
  })
  const order = res.docs[0]
  if (!order) return null
  if (order.status === 'paid' || order.status === 'fulfilled') return order

  if (args.amountMinor !== undefined && args.amountMinor !== Math.round(order.total * 100)) {
    payload.logger.error(`Amount mismatch for ${order.orderNumber}: paid ${args.amountMinor}, expected ${order.total * 100}`)
    return null
  }
  if (args.currency && args.currency.toUpperCase() !== order.currency) {
    payload.logger.error(`Currency mismatch for ${order.orderNumber}: ${args.currency} vs ${order.currency}`)
    return null
  }

  return payload.update({
    collection: 'orders',
    id: order.id,
    overrideAccess: true,
    data: { status: 'paid', provider: args.provider, providerReference: args.reference },
  })
}
