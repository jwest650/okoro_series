import { orderAccessToken, signDownload } from './tokens'

export const SITE_NAME = 'Okoro Series'

export function siteUrl(path = ''): string {
  const base = (process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000').replace(/\/$/, '')
  return `${base}${path}`
}

/** The buyer's order page. Pass the order's `downloadVersion` so revoked links are not reissued. */
export function orderUrl(orderId: string | number, version?: number | null): string {
  return siteUrl(`/order/${orderId}?t=${orderAccessToken(orderId, version)}`)
}

/** Query string carried by a download link (to the confirmation page, then the download itself). */
export function downloadQuery(
  orderId: string | number,
  bookId: string | number,
  days: number,
  format: 'pdf' | 'epub' = 'pdf',
  version?: number | null,
): string {
  const exp = Date.now() + days * 24 * 60 * 60 * 1000
  const sig = signDownload(orderId, bookId, exp, format, version)
  return `o=${orderId}&b=${bookId}&exp=${exp}&sig=${sig}${format === 'epub' ? '&f=epub' : ''}`
}

/**
 * A signed, expiring e-book link. It opens the confirmation page (/download):
 * opening it never downloads anything, so email link scanners cannot use up downloads.
 */
export function downloadUrl(
  orderId: string | number,
  bookId: string | number,
  days: number,
  format: 'pdf' | 'epub' = 'pdf',
  version?: number | null,
): string {
  return siteUrl(`/download?${downloadQuery(orderId, bookId, days, format, version)}`)
}

export function whatsappLink(number: string | null | undefined, text?: string): string | null {
  const digits = (number ?? '').replace(/\D/g, '')
  if (!digits) return null
  return `https://wa.me/${digits}${text ? `?text=${encodeURIComponent(text)}` : ''}`
}

/**
 * Payments can be simulated during local development only, when the
 * provider's keys are not configured. Never available in production.
 */
export function testPaymentsEnabled(): boolean {
  return process.env.NODE_ENV !== 'production'
}
