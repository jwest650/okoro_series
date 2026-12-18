'use client'

import { formatMoney, type CurrencyCode } from '@/lib/currency'

import { useCart } from './CartProvider'

/** Shows a price in the visitor's selected currency (set in the top strip). */
export function Price({
  prices,
  fallback = 'Price on request',
}: {
  prices: Partial<Record<CurrencyCode, number>>
  fallback?: string
}) {
  const { currency } = useCart()
  const value = prices[currency]
  if (value !== undefined) return <span>{formatMoney(value, currency)}</span>
  // Not priced in this currency: fall back to USD, then any available price.
  const alt = (prices.USD !== undefined ? 'USD' : Object.keys(prices)[0]) as CurrencyCode | undefined
  if (!alt) return <span className="text-muted">{fallback}</span>
  return (
    <span>
      {formatMoney(prices[alt]!, alt)} <span className="text-xs font-normal text-muted">({currency} price on request)</span>
    </span>
  )
}
