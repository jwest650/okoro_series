import { getPayloadClient } from '@/lib/data'
import { readEbookFile, stampEbook } from '@/lib/ebooks'
import { slugify } from '@/lib/slug'
import { verifyDownload } from '@/lib/tokens'

export const dynamic = 'force-dynamic'

function fail(message: string, status: number) {
  return new Response(
    `<!doctype html><meta name="viewport" content="width=device-width"><body style="font-family:system-ui;padding:40px;max-width:520px;margin:auto">
     <h1 style="font-size:20px">Download unavailable</h1><p>${message}</p>
     <p>Open your order page (link in your confirmation email) to get a fresh download link.</p></body>`,
    { status, headers: { 'Content-Type': 'text/html; charset=utf-8' } },
  )
}

export async function GET(req: Request) {
  const url = new URL(req.url)
  const orderId = Number(url.searchParams.get('o'))
  const bookId = Number(url.searchParams.get('b'))
  const exp = Number(url.searchParams.get('exp'))
  const sig = url.searchParams.get('sig')
  const format = url.searchParams.get('f') === 'epub' ? 'epub' : 'pdf'

  if (!Number.isInteger(orderId) || !Number.isInteger(bookId)) return fail('This link is not valid.', 400)
  if (!verifyDownload(orderId, bookId, exp, sig, format)) return fail('This download link has expired or is not valid.', 403)

  const payload = await getPayloadClient()
  const order = await payload
    .findByID({ collection: 'orders', id: orderId, depth: 0, overrideAccess: true })
    .catch(() => null)
  if (!order || !['paid', 'fulfilled'].includes(order.status)) return fail('This order has not been paid.', 403)

  const item = order.items.find(
    (i) => i.format === 'ebook' && (i.book && typeof i.book === 'object' ? i.book.id : i.book) === bookId,
  )
  if (!item) return fail('This ebook is not part of the order.', 403)

  const book = await payload
    .findByID({ collection: 'books', id: bookId, depth: 1, overrideAccess: true })
    .catch(() => null)
  const source = format === 'epub' ? book?.epubFile : book?.ebookFile
  const file = source && typeof source === 'object' ? source : null
  if (!file?.filename) {
    payload.logger.error(`Ebook ${format} file missing for book ${bookId} (order ${order.orderNumber})`)
    return fail('The file is being prepared. We have been notified — please try again later.', 503)
  }

  if (format === 'epub') {
    // EPUBs are delivered as uploaded (only PDFs are stamped with the buyer's details).
    try {
      const data = await readEbookFile(file.filename)
      return new Response(Buffer.from(data), {
        headers: {
          'Content-Type': 'application/epub+zip',
          'Content-Disposition': `attachment; filename="${slugify(book!.title) || 'ebook'}.epub"`,
          'Cache-Control': 'private, no-store',
          'X-Robots-Tag': 'noindex',
        },
      })
    } catch (err) {
      payload.logger.error({ err, msg: `EPUB read failed for order ${order.orderNumber}` })
      return fail('Something went wrong preparing your file. Please try again shortly.', 500)
    }
  }

  try {
    const original = await readEbookFile(file.filename)
    const stamped = await stampEbook(original, {
      name: order.customer.name,
      email: order.customer.email,
      orderNumber: order.orderNumber,
    })
    return new Response(Buffer.from(stamped), {
      headers: {
        'Content-Type': 'application/pdf',
        'Content-Disposition': `attachment; filename="${slugify(book!.title) || 'ebook'}.pdf"`,
        'Cache-Control': 'private, no-store',
        'X-Robots-Tag': 'noindex',
      },
    })
  } catch (err) {
    payload.logger.error({ err, msg: `Ebook stamping failed for order ${order.orderNumber}` })
    return fail('Something went wrong preparing your file. Please try again shortly.', 500)
  }
}
