/**
 * Supported currencies.
 *
 * - NGN and USD prices are entered on each book.
 * - GHS, GMD and SLE prices are derived from the USD price using the
 *   exchange rates in Site settings (unless a book is given its own price).
 *
 * `provider` decides how a currency can be paid online. `null` means
 * invoice / bank transfer only — switch it to 'paystack' (or another
 * provider) once a merchant account that accepts that currency is active.
 * For example, charging GHS on Paystack needs a Paystack Ghana account.
 */
export const CURRENCIES = {
  NGN: { code: 'NGN', symbol: '₦', label: 'NGN (₦)', name: 'Nigerian naira', decimals: 0, provider: 'paystack' },
  USD: { code: 'USD', symbol: '$', label: 'USD ($)', name: 'US dollar', decimals: 2, provider: 'stripe' },
  GHS: { code: 'GHS', symbol: 'GH₵', label: 'GHS (GH₵)', name: 'Ghanaian cedi', decimals: 2, provider: null },
  GMD: { code: 'GMD', symbol: 'D', label: 'GMD (D)', name: 'Gambian dalasi', decimals: 0, provider: null },
  SLE: { code: 'SLE', symbol: 'Le', label: 'SLE (Le)', name: 'Sierra Leonean leone', decimals: 0, provider: null },
} as const satisfies Record<
  string,
  { code: string; symbol: string; label: string; name: string; decimals: number; provider: 'paystack' | 'stripe' | null }
>

export type CurrencyCode = keyof typeof CURRENCIES
export type PaymentProvider = 'paystack' | 'stripe'

/** Order shown in the currency switcher. */
export const CURRENCY_ORDER: CurrencyCode[] = ['USD', 'GMD', 'GHS', 'NGN', 'SLE']

/** Currencies with their own price fields on each book. */
export const BASE_CURRENCIES = ['NGN', 'USD'] as const
/** Currencies derived from USD via exchange rates in Site settings. */
export const DERIVED_CURRENCIES = ['GHS', 'GMD', 'SLE'] as const

export const DEFAULT_CURRENCY: CurrencyCode = 'NGN'

export type ExchangeRates = Partial<Record<CurrencyCode, number | null>>

export function isCurrency(value: unknown): value is CurrencyCode {
  return typeof value === 'string' && value in CURRENCIES
}

export function onlineProvider(currency: CurrencyCode): PaymentProvider | null {
  return CURRENCIES[currency].provider
}

export function formatMoney(amount: number, currency: CurrencyCode): string {
  const { symbol, decimals } = CURRENCIES[currency]
  const number = amount.toLocaleString('en-US', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  })
  // Letter symbols read better with a space: "Le 250", "GH₵ 85.00"; "₦4,500", "$9.00".
  return /^[A-Za-z]/.test(symbol) || symbol.length > 1 ? `${symbol} ${number}` : `${symbol}${number}`
}

/** Major units → smallest unit (kobo, cents, pesewas) for payment APIs. */
export function toMinorUnits(amount: number): number {
  return Math.round(amount * 100)
}
