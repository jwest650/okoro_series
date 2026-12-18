'use client'

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'

import type { CheckoutMode } from '@/lib/checkout-mode'
import { DEFAULT_CURRENCY, isCurrency, type CurrencyCode } from '@/lib/currency'
import type { Format } from '@/lib/pricing'

export type CartItem = {
  bookId: number
  slug: string
  title: string
  format: Format
  quantity: number
}

type CartContextValue = {
  items: CartItem[]
  count: number
  currency: CurrencyCode
  ready: boolean
  setCurrency: (c: CurrencyCode) => void
  add: (item: CartItem) => void
  setQuantity: (bookId: number, format: Format, quantity: number) => void
  remove: (bookId: number, format: Format) => void
  clear: () => void
  /** The slide-over order bag. */
  bagOpen: boolean
  openBag: () => void
  closeBag: () => void
  deliveryCountry: string
  setDeliveryCountry: (country: string) => void
  /** WhatsApp: no online payment, orders are sent on WhatsApp (Site settings). */
  checkoutMode: CheckoutMode
}

const CartContext = createContext<CartContextValue | null>(null)

const CART_KEY = 'okoro-cart-v1'
const CURRENCY_KEY = 'okoro-currency'
const COUNTRY_KEY = 'okoro-delivery-country'
export const MAX_QTY = 10000

function clampQty(format: Format, q: number): number {
  if (format === 'ebook') return 1
  return Math.min(MAX_QTY, Math.max(1, Math.floor(q) || 1))
}

export function CartProvider({ children, checkoutMode }: { children: React.ReactNode; checkoutMode: CheckoutMode }) {
  const [items, setItems] = useState<CartItem[]>([])
  const [currency, setCurrencyState] = useState<CurrencyCode>(DEFAULT_CURRENCY)
  const [ready, setReady] = useState(false)
  const [bagOpen, setBagOpen] = useState(false)
  const [deliveryCountry, setCountryState] = useState('')

  // Hydrate from localStorage after mount (it is unavailable during server rendering).
  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(CART_KEY) || '[]')
      // eslint-disable-next-line react-hooks/set-state-in-effect -- one-time sync from localStorage
      if (Array.isArray(saved)) setItems(saved)
      const c = localStorage.getItem(CURRENCY_KEY)
      if (isCurrency(c)) setCurrencyState(c)
      setCountryState(localStorage.getItem(COUNTRY_KEY) ?? '')
    } catch {
      /* ignore corrupt storage */
    }
    setReady(true)
  }, [])

  useEffect(() => {
    if (ready) localStorage.setItem(CART_KEY, JSON.stringify(items))
  }, [items, ready])

  const setCurrency = useCallback((c: CurrencyCode) => {
    setCurrencyState(c)
    localStorage.setItem(CURRENCY_KEY, c)
  }, [])

  const add = useCallback((item: CartItem) => {
    setItems((prev) => {
      const existing = prev.find((i) => i.bookId === item.bookId && i.format === item.format)
      if (existing) {
        return prev.map((i) =>
          i === existing ? { ...i, quantity: clampQty(i.format, i.quantity + item.quantity) } : i,
        )
      }
      return [...prev, { ...item, quantity: clampQty(item.format, item.quantity) }]
    })
  }, [])

  const setQuantity = useCallback((bookId: number, format: Format, quantity: number) => {
    setItems((prev) =>
      prev.map((i) =>
        i.bookId === bookId && i.format === format ? { ...i, quantity: clampQty(format, quantity) } : i,
      ),
    )
  }, [])

  const remove = useCallback((bookId: number, format: Format) => {
    setItems((prev) => prev.filter((i) => !(i.bookId === bookId && i.format === format)))
  }, [])

  const clear = useCallback(() => setItems([]), [])
  const openBag = useCallback(() => setBagOpen(true), [])
  const closeBag = useCallback(() => setBagOpen(false), [])
  const setDeliveryCountry = useCallback((country: string) => {
    setCountryState(country)
    localStorage.setItem(COUNTRY_KEY, country)
  }, [])

  const value = useMemo(
    () => ({
      items,
      count: items.reduce((n, i) => n + i.quantity, 0),
      currency,
      ready,
      setCurrency,
      add,
      setQuantity,
      remove,
      clear,
      bagOpen,
      openBag,
      closeBag,
      deliveryCountry,
      setDeliveryCountry,
      checkoutMode,
    }),
    [items, currency, ready, setCurrency, add, setQuantity, remove, clear, bagOpen, openBag, closeBag, deliveryCountry, setDeliveryCountry, checkoutMode],
  )

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>
}

export function useCart(): CartContextValue {
  const ctx = useContext(CartContext)
  if (!ctx) throw new Error('useCart must be used inside CartProvider')
  return ctx
}
