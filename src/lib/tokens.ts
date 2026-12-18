import crypto from 'crypto'

function secret(): string {
  const s = process.env.PAYLOAD_SECRET
  if (!s) throw new Error('PAYLOAD_SECRET is not set')
  return s
}

function hmac(value: string): string {
  return crypto.createHmac('sha256', secret()).update(value).digest('base64url')
}

function safeEqual(a: string, b: string): boolean {
  const ab = Buffer.from(a)
  const bb = Buffer.from(b)
  return ab.length === bb.length && crypto.timingSafeEqual(ab, bb)
}

/** Lets a buyer view their own order page without an account. */
export function orderAccessToken(orderId: string | number): string {
  return hmac(`order:${orderId}`).slice(0, 32)
}

export function verifyOrderAccessToken(orderId: string | number, token: string | null | undefined): boolean {
  return Boolean(token) && safeEqual(orderAccessToken(orderId), token!)
}

export type EbookFormat = 'pdf' | 'epub'

/**
 * Signed, expiring ebook download link parameters. PDF links keep the original
 * message format so links already sent by email stay valid.
 */
export function signDownload(
  orderId: string | number,
  bookId: string | number,
  expiresAt: number,
  format: EbookFormat = 'pdf',
): string {
  return hmac(format === 'pdf' ? `dl:${orderId}:${bookId}:${expiresAt}` : `dl:${orderId}:${bookId}:${format}:${expiresAt}`)
}

export function verifyDownload(
  orderId: string | number,
  bookId: string | number,
  expiresAt: number,
  sig: string | null | undefined,
  format: EbookFormat = 'pdf',
): boolean {
  if (!sig || !Number.isFinite(expiresAt) || expiresAt < Date.now()) return false
  return safeEqual(signDownload(orderId, bookId, expiresAt, format), sig)
}
