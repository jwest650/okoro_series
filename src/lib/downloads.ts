import type { Payload, Where } from 'payload'

import type { Order } from '@/payload-types'

/** Wrong email addresses allowed per order before downloads are paused. */
export const WRONG_EMAIL_LIMIT = 5
export const LOCK_MINUTES = 60
/** How long a browser stays trusted after confirming the order's email. */
export const CONFIRM_COOKIE_DAYS = 30
export const DEFAULT_DOWNLOAD_LIMIT = 5

export type DownloadOutcome = 'downloaded' | 'wrong-email' | 'limit' | 'locked'

export function confirmCookieName(orderId: string | number): string {
  return `okoro_dl_${orderId}`
}

/** Downloads allowed per e-book on one order; null = no limit. */
export function downloadLimitOf(settings: { downloadLimit?: number | null }): number | null {
  const n = settings.downloadLimit ?? DEFAULT_DOWNLOAD_LIMIT
  return n > 0 ? n : null
}

function bookIdOf(value: unknown): number | null {
  if (value && typeof value === 'object' && 'id' in value) return Number((value as { id: number }).id)
  return value == null ? null : Number(value)
}

/** Successful downloads per book on this order, since the count was last reset. */
export async function downloadsUsed(payload: Payload, order: Pick<Order, 'id' | 'downloadsResetAt'>): Promise<Map<number, number>> {
  const and: Where[] = [{ order: { equals: order.id } }, { outcome: { equals: 'downloaded' } }]
  if (order.downloadsResetAt) and.push({ createdAt: { greater_than: order.downloadsResetAt } })
  const { docs } = await payload.find({
    collection: 'download-logs',
    where: { and },
    depth: 0,
    pagination: false,
    select: { book: true },
    overrideAccess: true,
  })
  const used = new Map<number, number>()
  for (const d of docs) {
    const id = bookIdOf(d.book)
    if (id != null) used.set(id, (used.get(id) ?? 0) + 1)
  }
  return used
}

/** True when the order has had too many wrong email addresses recently. */
export async function downloadsLocked(payload: Payload, orderId: number): Promise<boolean> {
  const since = new Date(Date.now() - LOCK_MINUTES * 60 * 1000).toISOString()
  const { totalDocs } = await payload.count({
    collection: 'download-logs',
    where: { and: [{ order: { equals: orderId } }, { outcome: { equals: 'wrong-email' } }, { createdAt: { greater_than: since } }] },
    overrideAccess: true,
  })
  return totalDocs >= WRONG_EMAIL_LIMIT
}

/** Shortens an IP address so the log is useful without storing the full address. */
function maskIp(ip: string | null): string | null {
  if (!ip) return null
  if (ip.includes(':')) return ip.split(':').slice(0, 3).join(':') + ':…'
  const parts = ip.split('.')
  return parts.length === 4 ? `${parts.slice(0, 3).join('.')}.x` : null
}

function clientInfo(headers: Headers) {
  const ip = headers.get('x-forwarded-for')?.split(',')[0]?.trim() || headers.get('x-real-ip') || null
  return {
    ip: maskIp(ip),
    country: headers.get('cf-ipcountry') || headers.get('x-vercel-ip-country') || null,
    userAgent: headers.get('user-agent')?.slice(0, 200) || null,
  }
}

const OUTCOME_WORD: Record<DownloadOutcome, string> = {
  downloaded: 'downloaded',
  'wrong-email': 'wrong email',
  limit: 'limit reached',
  locked: 'locked',
}

export async function logDownload(
  payload: Payload,
  entry: { order: Pick<Order, 'id' | 'orderNumber'>; bookId: number; bookTitle?: string; format: 'pdf' | 'epub'; outcome: DownloadOutcome; headers: Headers },
): Promise<void> {
  try {
    await payload.create({
      collection: 'download-logs',
      data: {
        order: entry.order.id,
        book: entry.bookId,
        format: entry.format,
        outcome: entry.outcome,
        summary: `${entry.order.orderNumber} · ${entry.bookTitle ?? `book ${entry.bookId}`} · ${OUTCOME_WORD[entry.outcome]}`,
        ...clientInfo(entry.headers),
      },
      overrideAccess: true,
    })
  } catch (err) {
    payload.logger.error({ err, msg: `Could not log download for order ${entry.order.orderNumber}` })
  }
}

/** "jo***@gmail.com": enough for the buyer to recognise which address to type. */
export function maskEmail(email: string): string {
  const [user, domain] = email.split('@')
  if (!domain) return '***'
  return `${user.slice(0, Math.min(2, user.length))}***@${domain}`
}

export function sameEmail(a: string | null | undefined, b: string | null | undefined): boolean {
  return Boolean(a && b) && a!.trim().toLowerCase() === b!.trim().toLowerCase()
}
