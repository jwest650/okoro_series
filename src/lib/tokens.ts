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

/**
 * An order's link version (`downloadVersion`). "Revoke all links" raises it, which
 * changes every signature below, so links sent before stop working. Version 0
 * keeps the original message format, so links sent before versions existed stay valid.
 */
function versionPart(version?: number | null): string {
  return version ? `:v${version}` : ''
}

/** Lets a buyer view their own order page without an account. */
export function orderAccessToken(orderId: string | number, version?: number | null): string {
  return hmac(`order:${orderId}${versionPart(version)}`).slice(0, 32)
}

export function verifyOrderAccessToken(
  orderId: string | number,
  token: string | null | undefined,
  version?: number | null,
): boolean {
  return Boolean(token) && safeEqual(orderAccessToken(orderId, version), token!)
}

/**
 * Remembers, in a cookie, that this browser has confirmed the order's email,
 * so the buyer is not asked again on every download.
 */
export function downloadConfirmToken(orderId: string | number, version?: number | null): string {
  return hmac(`dlok:${orderId}${versionPart(version)}`).slice(0, 32)
}

export function verifyDownloadConfirmToken(
  orderId: string | number,
  token: string | null | undefined,
  version?: number | null,
): boolean {
  return Boolean(token) && safeEqual(downloadConfirmToken(orderId, version), token!)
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
  version?: number | null,
): string {
  const base = format === 'pdf' ? `dl:${orderId}:${bookId}:${expiresAt}` : `dl:${orderId}:${bookId}:${format}:${expiresAt}`
  return hmac(base + versionPart(version))
}

export function verifyDownload(
  orderId: string | number,
  bookId: string | number,
  expiresAt: number,
  sig: string | null | undefined,
  format: EbookFormat = 'pdf',
  version?: number | null,
): boolean {
  if (!sig || !Number.isFinite(expiresAt) || expiresAt < Date.now()) return false
  return safeEqual(signDownload(orderId, bookId, expiresAt, format, version), sig)
}
