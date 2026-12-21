import { getPayloadClient, getSettings } from '@/lib/data'
import {
  CONFIRM_COOKIE_DAYS,
  confirmCookieName,
  downloadLimitOf,
  downloadsLocked,
  downloadsUsed,
  logDownload,
  sameEmail,
} from '@/lib/downloads'
import { readEbookFile, signedEbookDownload, stampEbookOrNull } from '@/lib/ebooks'
import { siteUrl } from '@/lib/site'
import { slugify } from '@/lib/slug'
import { downloadConfirmToken, verifyDownload, verifyDownloadConfirmToken } from '@/lib/tokens'

export const dynamic = 'force-dynamic'

/**
 * E-book downloads. A download link (in the email, or on the order page) opens
 * the confirmation page at /download; only its form POSTs here. So opening a
 * link never downloads anything, and email link scanners cannot use up downloads.
 *
 * GET: older links pointed straight here. Send them to the confirmation page.
 */
export async function GET(req: Request) {
  const url = new URL(req.url)
  return Response.redirect(siteUrl(`/download${url.search}`), 303)
}

function backTo(query: URLSearchParams, error: string) {
  const q = new URLSearchParams(query)
  q.set('e', error)
  return Response.redirect(siteUrl(`/download?${q.toString()}`), 303)
}

function readCookie(req: Request, name: string): string | null {
  const raw = req.headers.get('cookie') ?? ''
  for (const part of raw.split(';')) {
    const [k, ...v] = part.trim().split('=')
    if (k === name) return decodeURIComponent(v.join('='))
  }
  return null
}

export async function POST(req: Request) {
  const form = await req.formData()
  const field = (k: string) => (typeof form.get(k) === 'string' ? (form.get(k) as string) : '')
  // The link's own parameters, sent back so errors return to the same page.
  const query = new URLSearchParams()
  for (const k of ['o', 'b', 'exp', 'sig', 'f']) if (field(k)) query.set(k, field(k))

  const orderId = Number(field('o'))
  const bookId = Number(field('b'))
  const exp = Number(field('exp'))
  const format = field('f') === 'epub' ? 'epub' : 'pdf'
  if (!Number.isInteger(orderId) || !Number.isInteger(bookId)) return backTo(query, 'invalid')

  const payload = await getPayloadClient()
  const order = await payload.findByID({ collection: 'orders', id: orderId, depth: 0, overrideAccess: true }).catch(() => null)
  if (!order || !verifyDownload(orderId, bookId, exp, field('sig'), format, order.downloadVersion)) return backTo(query, 'invalid')
  if (!['paid', 'fulfilled'].includes(order.status)) return backTo(query, 'unpaid')

  const item = order.items.find(
    (i) => i.format === 'ebook' && (i.book && typeof i.book === 'object' ? i.book.id : i.book) === bookId,
  )
  if (!item) return backTo(query, 'invalid')
  const log = (outcome: 'downloaded' | 'wrong-email' | 'limit' | 'locked') =>
    logDownload(payload, { order, bookId, bookTitle: item.title, format, outcome, headers: req.headers })

  // 1. Too many wrong email addresses recently: pause downloads for this order.
  if (await downloadsLocked(payload, orderId)) {
    await log('locked')
    return backTo(query, 'locked')
  }

  // 2. The buyer confirms the order's email once per browser (remembered in a cookie).
  const cookieName = confirmCookieName(orderId)
  const trusted = verifyDownloadConfirmToken(orderId, readCookie(req, cookieName), order.downloadVersion)
  if (!trusted && !sameEmail(field('email'), order.customer.email)) {
    await log('wrong-email')
    return backTo(query, 'email')
  }

  // 3. Download limit per e-book (PDF and EPUB together).
  const settings = await getSettings()
  const stamp = settings.stampEbooks !== false
  const limit = downloadLimitOf(settings)
  if (limit !== null) {
    const used = (await downloadsUsed(payload, order)).get(bookId) ?? 0
    if (used >= limit) {
      await log('limit')
      return backTo(query, 'limit')
    }
  }

  const book = await payload.findByID({ collection: 'books', id: bookId, depth: 1, overrideAccess: true }).catch(() => null)
  const source = format === 'epub' ? book?.epubFile : book?.ebookFile
  const file = source && typeof source === 'object' ? source : null
  if (!file?.filename) {
    payload.logger.error(`Ebook ${format} file missing for book ${bookId} (order ${order.orderNumber})`)
    return backTo(query, 'missing')
  }

  const downloadName = `${slugify(book!.title) || 'ebook'}.${format}`
  const buyer = { name: order.customer.name, email: order.customer.email, orderNumber: order.orderNumber }
  // With S3 storage the browser is sent to a short-lived signed link, so files of any
  // size download (Vercel limits a response to 4.5 MB). Locally the bytes are sent here.
  let location: string | null = null
  let body: Uint8Array | null = null
  try {
    location = await signedEbookDownload({
      orderId,
      bookId,
      version: order.downloadVersion ?? 0,
      format,
      file: { filename: file.filename, prefix: file.prefix, _objectKey: file._objectKey, updatedAt: file.updatedAt },
      buyer,
      downloadName,
      stamp,
      warn: (msg) => payload.logger.warn(msg),
    })
    if (!location) {
      const original = await readEbookFile({ filename: file.filename, prefix: file.prefix, _objectKey: file._objectKey })
      // PDFs are stamped with the buyer's details (unless turned off); EPUBs are delivered as uploaded.
      body =
        format === 'pdf' && stamp ? ((await stampEbookOrNull(original, buyer, (msg) => payload.logger.warn(msg))) ?? original) : original
    }
  } catch (err) {
    payload.logger.error({ err, msg: `E-book ${format} preparation failed for order ${order.orderNumber}` })
    return backTo(query, 'failed')
  }

  await log('downloaded')
  const secure = process.env.NODE_ENV === 'production' ? '; Secure' : ''
  const confirmCookie = `${cookieName}=${downloadConfirmToken(orderId, order.downloadVersion)}; Path=/; Max-Age=${
    CONFIRM_COOKIE_DAYS * 24 * 60 * 60
  }; HttpOnly; SameSite=Lax${secure}`

  if (location) {
    return new Response(null, {
      status: 303,
      headers: { Location: location, 'Cache-Control': 'private, no-store', 'X-Robots-Tag': 'noindex', 'Set-Cookie': confirmCookie },
    })
  }
  return new Response(Buffer.from(body!), {
    headers: {
      'Content-Type': format === 'pdf' ? 'application/pdf' : 'application/epub+zip',
      'Content-Disposition': `attachment; filename="${downloadName}"`,
      'Cache-Control': 'private, no-store',
      'X-Robots-Tag': 'noindex',
      'Set-Cookie': confirmCookie,
    },
  })
}
