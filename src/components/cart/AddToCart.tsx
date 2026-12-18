'use client'

import Link from 'next/link'
import { useState } from 'react'

import { CURRENCIES, CURRENCY_ORDER, formatMoney, onlineProvider, type CurrencyCode } from '@/lib/currency'
import { QUICK_QUANTITIES } from '@/lib/catalog'
import { discountFor, round, type Format, type Tier } from '@/lib/pricing'

import { MAX_QTY, useCart } from './CartProvider'

type Prices = Record<Format, Partial<Record<CurrencyCode, number>>>

export function AddToCart({
  book,
  prices,
  tiers,
  printAvailable,
  ebookAvailable,
  preset = 1,
}: {
  book: { id: number; slug: string; title: string }
  prices: Prices
  tiers: Tier[]
  printAvailable: boolean
  ebookAvailable: boolean
  preset?: number
}) {
  const { add, currency, setCurrency, openBag, items, checkoutMode } = useCart()
  const [format, setFormat] = useState<Format>(printAvailable ? 'print' : 'ebook')
  const [qty, setQty] = useState(preset)
  const [added, setAdded] = useState(false)

  const unit = prices[format][currency] ?? null
  const quantity = format === 'ebook' ? 1 : qty
  // Bulk tiers count every printed copy in the bag, so preview the tier after adding these.
  const inBag = items.filter((i) => i.format === 'print').reduce((n, i) => n + i.quantity, 0)
  const bagTotal = format === 'print' ? inBag + quantity : 0
  const discount = format === 'print' ? discountFor(bagTotal, tiers) : 0
  const total = unit ? round(unit * quantity * (1 - discount / 100), currency) : null
  const nextTier = format === 'print' ? tiers.find((t) => t.minQuantity > bagTotal) : undefined

  const otherCurrencyHasPrice = CURRENCY_ORDER.some((c) => c !== currency && prices[format][c] !== undefined)

  return (
    <div className="card p-6">
      {printAvailable && ebookAvailable && (
        <div className="mb-5 grid grid-cols-2 gap-1 rounded-lg bg-paper p-1" role="radiogroup" aria-label="Format">
          {(['print', 'ebook'] as const).map((f) => (
            <button
              key={f}
              type="button"
              role="radio"
              aria-checked={format === f}
              onClick={() => {
                setFormat(f)
                setAdded(false)
              }}
              className={`rounded-md py-2 text-sm font-semibold ${format === f ? 'bg-white shadow-sm' : 'text-muted'}`}
            >
              {f === 'print' ? 'Printed book' : 'Ebook (PDF)'}
            </button>
          ))}
        </div>
      )}

      <div className="mb-5 flex items-center justify-between gap-3">
        <label htmlFor="currency" className="text-sm text-muted">Pay in</label>
        <select
          id="currency"
          value={currency}
          onChange={(e) => setCurrency(e.target.value as CurrencyCode)}
          className="rounded-md border border-line bg-white px-2 py-1.5 text-sm"
        >
          {CURRENCY_ORDER.map((c) => (
            <option key={c} value={c}>{CURRENCIES[c].label}</option>
          ))}
        </select>
      </div>

      {unit === null ? (
        <p className="rounded-md bg-paper p-4 text-sm">
          This {format === 'print' ? 'printed book' : 'ebook'} is not priced in {currency} yet.
          {otherCurrencyHasPrice ? ' Switch currency above, or ' : ' '}
          <Link href="/contact" className="underline">contact us</Link> to order.
        </p>
      ) : (
        <>
          <p className="font-display text-3xl">{formatMoney(unit, currency)}</p>
          <p className="text-sm text-muted">{format === 'print' ? 'per copy' : checkoutMode === 'whatsapp' ? 'single-user licence, emailed once paid' : 'single-user licence, instant download'}</p>

          {format === 'print' && (
            <div className="mt-5">
              <label htmlFor="qty" className="field-label">Quantity</label>
              <div className="flex items-center gap-2">
                <button type="button" className="btn-outline h-11 w-11 p-0" onClick={() => setQty((q) => Math.max(1, q - 1))} aria-label="Decrease quantity">−</button>
                <input
                  id="qty"
                  type="number"
                  inputMode="numeric"
                  min={1}
                  max={MAX_QTY}
                  value={qty}
                  onChange={(e) => setQty(Math.min(MAX_QTY, Math.max(1, Number(e.target.value) || 1)))}
                  className="field h-11 w-28 text-center"
                />
                <button type="button" className="btn-outline h-11 w-11 p-0" onClick={() => setQty((q) => Math.min(MAX_QTY, q + 1))} aria-label="Increase quantity">+</button>
              </div>
              <div className="mt-3 flex flex-wrap gap-1.5">
                {QUICK_QUANTITIES.map((n) => (
                  <button key={n} type="button" onClick={() => setQty(n)} className="rounded-full border border-line px-3 py-1 text-xs hover:border-ink">
                    {n} {n === 1 ? 'copy' : 'copies'}
                  </button>
                ))}
              </div>
            </div>
          )}

          <div className="mt-5 border-t border-line pt-4">
            <div className="flex items-baseline justify-between">
              <span className="text-sm">Total</span>
              <span className="text-xl font-semibold">{formatMoney(total!, currency)}</span>
            </div>
            {discount > 0 && (
              <p className="mt-1 text-sm font-medium text-forest">
                {discount}% bulk discount{inBag > 0 ? ` (${bagTotal} copies in your bag)` : ''}
              </p>
            )}
            {nextTier && (
              <p className="mt-1 text-xs text-muted">
                {nextTier.minQuantity - bagTotal} more {nextTier.minQuantity - bagTotal === 1 ? 'copy' : 'copies'} (any titles) unlocks {nextTier.discountPercent}% off.
              </p>
            )}
          </div>

          <button
            type="button"
            className="btn-primary mt-5 w-full"
            onClick={() => {
              add({ bookId: book.id, slug: book.slug, title: book.title, format, quantity })
              setAdded(true)
              openBag()
            }}
          >
            {format === 'print' ? 'Add to Bulk Order' : 'Add to order bag'}
          </button>
          {!onlineProvider(currency) && (
            <p className="mt-3 text-center text-xs text-muted">
              {CURRENCIES[currency].name} orders are paid by invoice / bank transfer.
            </p>
          )}
          {added && (
            <p className="mt-3 text-center text-sm" role="status">
              Added. <button type="button" onClick={openBag} className="font-semibold underline">View order bag →</button>
            </p>
          )}
        </>
      )}
    </div>
  )
}
