'use client'

import Link from 'next/link'
import { useEffect, useState, useTransition } from 'react'

import { getQuote, placeOrder } from '@/app/(frontend)/actions/checkout'
import { Notice } from '@/components/ui'
import { CURRENCIES, CURRENCY_ORDER, formatMoney, onlineProvider } from '@/lib/currency'
import type { Quote } from '@/lib/orders'

import { MAX_QTY, useCart } from './CartProvider'

function Input({
  name,
  label,
  errors,
  required,
  className = '',
  ...rest
}: { name: string; label: string; errors?: Record<string, string>; className?: string } & React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <div className={className}>
      <label htmlFor={name} className="field-label">
        {label}
        {required && <span className="text-oxblood"> *</span>}
      </label>
      <input id={name} name={name} className={`field ${errors?.[name] ? 'border-oxblood' : ''}`} aria-invalid={Boolean(errors?.[name]) || undefined} {...rest} />
      {errors?.[name] && <p className="mt-1 text-sm text-oxblood">{errors[name]}</p>}
    </div>
  )
}

export function CartView({ deliveryNote, cancelled }: { deliveryNote?: string | null; cancelled?: boolean }) {
  const cart = useCart()
  // The quote is tagged with the cart it was computed for; while they differ, we are loading.
  const cartKey = JSON.stringify([cart.items, cart.currency])
  const [quoted, setQuoted] = useState<{ key: string; quote: Quote | null } | null>(null)
  const q = quoted?.quote ?? null
  const loadingQuote = quoted?.key !== cartKey
  const [chosenMethod, setMethod] = useState<'online' | 'invoice'>('online')
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [message, setMessage] = useState<string | null>(null)
  const [submitting, startSubmit] = useTransition()

  useEffect(() => {
    if (!cart.ready) return
    let alive = true
    const key = cartKey
    const t = setTimeout(async () => {
      const result = await getQuote(cart.items, cart.currency)
      if (alive) setQuoted({ key, quote: result })
    }, 250)
    return () => {
      alive = false
      clearTimeout(t)
    }
  }, [cart.items, cart.currency, cart.ready, cartKey])

  if (!cart.ready) return <p className="text-muted">Loading your order bag…</p>

  if (!cart.items.length) {
    return (
      <div className="card p-10 text-center">
        <h2 className="text-2xl">Your order bag is empty</h2>
        <p className="mt-2 text-muted">Browse the Okoro Series to add printed books or ebooks.</p>
        <div className="mt-6 flex justify-center gap-3">
          <Link href="/books" className="btn-dark">Bookshop</Link>
          <Link href="/ebooks" className="btn-outline">Ebooks</Link>
        </div>
      </div>
    )
  }

  const lineFor = (bookId: number, format: string) => q?.lines.find((l) => l.bookId === bookId && l.format === format)
  const unavailable = (bookId: number, format: string) => q?.unavailable.some((u) => u.bookId === bookId && u.format === format)
  const providerName = onlineProvider(cart.currency)
  const canPayOnline = providerName !== null
  // Currencies without an online provider can only be paid by invoice.
  const method = canPayOnline ? chosenMethod : 'invoice'
  const provider = providerName === 'stripe' ? 'Stripe (card)' : 'Paystack (card, bank, transfer)'
  const whatsapp = cart.checkoutMode === 'whatsapp'

  function submit(form: HTMLFormElement) {
    const fd = new FormData(form)
    setMessage(null)
    startSubmit(async () => {
      const result = await placeOrder({
        items: cart.items,
        currency: cart.currency,
        paymentMethod: method,
        customer: Object.fromEntries(fd.entries()),
      })
      if (!result.ok) {
        setErrors(result.errors ?? {})
        setMessage(result.message)
        return
      }
      cart.clear()
      window.location.href = result.redirectTo
    })
  }

  return (
    <div className="grid gap-10 lg:grid-cols-[1.4fr_1fr]">
      {/* Items */}
      <div>
        {cancelled && (
          <div className="mb-5">
            <Notice>Payment was cancelled. Your order bag is still here whenever you are ready.</Notice>
          </div>
        )}
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-2xl">Your order bag</h2>
          <select
            value={cart.currency}
            onChange={(e) => cart.setCurrency(e.target.value as typeof cart.currency)}
            className="rounded-md border border-line bg-white px-2 py-1.5 text-sm"
            aria-label="Currency"
          >
            {CURRENCY_ORDER.map((c) => (
              <option key={c} value={c}>{CURRENCIES[c].label}</option>
            ))}
          </select>
        </div>
        <ul className="card divide-y divide-line">
          {cart.items.map((item) => {
            const line = lineFor(item.bookId, item.format)
            const na = unavailable(item.bookId, item.format)
            return (
              <li key={`${item.bookId}-${item.format}`} className="flex flex-wrap items-center gap-4 p-5">
                <div className="min-w-0 flex-1">
                  <Link href={`/books/${item.slug}`} className="font-semibold hover:underline">{item.title}</Link>
                  <p className="text-sm text-muted">
                    {item.format === 'ebook' ? 'Ebook (PDF)' : 'Printed book'}
                    {line && ` · ${formatMoney(line.unitPrice, cart.currency)} each`}
                  </p>
                  {line && line.discountPercent > 0 && (
                    <p className="text-sm font-medium text-forest">{line.discountPercent}% bulk discount</p>
                  )}
                  {na && <p className="text-sm text-oxblood">Not available in {cart.currency} — switch currency or remove.</p>}
                </div>
                {item.format === 'print' ? (
                  <input
                    type="number"
                    min={1}
                    max={MAX_QTY}
                    value={item.quantity}
                    onChange={(e) => cart.setQuantity(item.bookId, item.format, Number(e.target.value))}
                    className="field w-24 text-center"
                    aria-label={`Quantity of ${item.title}`}
                  />
                ) : (
                  <span className="w-24 text-center text-sm text-muted">1 licence</span>
                )}
                <p className="w-28 text-right font-semibold">
                  {line ? formatMoney(line.lineTotal, cart.currency) : loadingQuote ? '…' : '—'}
                </p>
                <button
                  type="button"
                  onClick={() => cart.remove(item.bookId, item.format)}
                  className="text-sm text-muted underline hover:text-oxblood"
                >
                  Remove
                </button>
              </li>
            )
          })}
        </ul>

        <dl className="mt-5 space-y-1.5 text-right">
          {q && q.discountTotal > 0 && (
            <>
              <div className="flex justify-end gap-6 text-muted"><dt>Subtotal</dt><dd className="w-32">{formatMoney(q.subtotal, cart.currency)}</dd></div>
              <div className="flex justify-end gap-6 text-forest"><dt>Bulk discount ({q.discountPercent}% on {q.printQuantity} copies)</dt><dd className="w-32">−{formatMoney(q.discountTotal, cart.currency)}</dd></div>
            </>
          )}
          <div className="flex justify-end gap-6 text-xl font-semibold">
            <dt>Total</dt>
            <dd className="w-32">{q ? formatMoney(q.total, cart.currency) : '…'}</dd>
          </div>
        </dl>
        {q?.hasPrint && deliveryNote && <p className="mt-4 text-sm text-muted">{deliveryNote}</p>}
      </div>

      {/* Checkout */}
      <form
        className="card h-fit p-6 sm:p-7"
        onSubmit={(e) => {
          e.preventDefault()
          submit(e.currentTarget)
        }}
        noValidate
      >
        <h2 className="text-2xl">Checkout</h2>
        <div className="mt-5 grid gap-4">
          <Input name="name" label="Full name" required errors={errors} autoComplete="name" />
          <Input name="email" label="Email" type="email" required errors={errors} autoComplete="email" />
          <Input name="phone" label={whatsapp ? 'WhatsApp number' : 'Phone / WhatsApp'} type="tel" required={whatsapp || q?.hasPrint} errors={errors} autoComplete="tel" />
          <Input name="organisation" label="School / organisation" errors={errors} autoComplete="organization" />
          <Input name="country" label="Country" required errors={errors} autoComplete="country-name" defaultValue={cart.deliveryCountry} />
          {q?.hasPrint && (
            <div>
              <label htmlFor="address" className="field-label">Delivery address <span className="text-oxblood">*</span></label>
              <textarea id="address" name="address" rows={3} className={`field ${errors.address ? 'border-oxblood' : ''}`} autoComplete="street-address" />
              {errors.address && <p className="mt-1 text-sm text-oxblood">{errors.address}</p>}
            </div>
          )}
          <div>
            <label htmlFor="notes" className="field-label">Order notes</label>
            <textarea id="notes" name="notes" rows={2} className="field" />
          </div>
        </div>

        {whatsapp ? (
          <div className="mt-6 rounded-lg border border-[#25D366]/40 bg-[#25D366]/[0.07] p-4 text-sm">
            <p className="font-semibold text-ink">No payment now</p>
            <p className="mt-1 text-muted">
              Your order is saved, then you send it to us on WhatsApp in one tap. We confirm {q?.hasPrint ? 'delivery and ' : ''}payment
              with you there{q?.hasEbook ? ', and your e-books are emailed as soon as payment is confirmed' : ''}.
            </p>
          </div>
        ) : (
        <fieldset className="mt-6">
          <legend className="field-label">Payment</legend>
          <div className="grid gap-2">
            <label
              className={`flex gap-3 rounded-lg border p-3.5 ${!canPayOnline ? 'cursor-not-allowed border-line opacity-60' : method === 'online' ? 'cursor-pointer border-ink bg-ink/[0.03]' : 'cursor-pointer border-line'}`}
            >
              <input
                type="radio"
                name="method"
                checked={method === 'online'}
                disabled={!canPayOnline}
                onChange={() => setMethod('online')}
                className="mt-1 accent-[#14213d]"
              />
              <span>
                <span className="block text-sm font-semibold">Pay online now</span>
                <span className="block text-xs text-muted">
                  {canPayOnline
                    ? `Secure payment via ${provider}`
                    : `Not yet available in ${cart.currency} — choose an invoice, or switch to USD to pay by card`}
                </span>
              </span>
            </label>
            <label className={`flex cursor-pointer gap-3 rounded-lg border p-3.5 ${method === 'invoice' ? 'border-ink bg-ink/[0.03]' : 'border-line'}`}>
              <input type="radio" name="method" checked={method === 'invoice'} onChange={() => setMethod('invoice')} className="mt-1 accent-[#14213d]" />
              <span>
                <span className="block text-sm font-semibold">Request an invoice</span>
                <span className="block text-xs text-muted">Pay by bank transfer — ideal for schools and bulk orders</span>
              </span>
            </label>
          </div>
        </fieldset>
        )}

        {message && <div className="mt-5"><Notice tone="error">{message}</Notice></div>}

        <button
          type="submit"
          className="btn-primary mt-6 w-full"
          disabled={submitting || loadingQuote || !q?.lines.length || Boolean(q?.unavailable.length)}
        >
          {submitting
            ? 'Please wait…'
            : whatsapp
              ? 'Send order via WhatsApp'
              : method === 'online'
              ? `Pay ${q ? formatMoney(q.total, cart.currency) : ''}`
              : 'Place order & get invoice'}
        </button>
        {!whatsapp && <p className="mt-3 text-center text-xs text-muted">Ebook links are emailed as soon as payment is confirmed.</p>}
      </form>
    </div>
  )
}
