import type { Endpoint, PayloadRequest } from 'payload'

import { internationalPhone } from '@/lib/catalog'
import { downloadLimitOf, downloadsUsed } from '@/lib/downloads'
import { downloadableItems, isPaidOrder, sendCustomerOrderEmail } from '@/lib/fulfilment'
import { orderUrl, whatsappLink } from '@/lib/site'
import type { Order } from '@/payload-types'

/**
 * Admin tools on an order, used by the "Deliver e-books" box in the order's
 * sidebar: resend the download email, or get a WhatsApp message with the
 * customer's order page (which always shows fresh download buttons).
 */

async function loadOrder(req: PayloadRequest): Promise<Order | Response> {
  if (req.user?.collection !== 'users') return Response.json({ error: 'Not allowed' }, { status: 403 })
  const id = req.routeParams?.id as string | undefined
  if (!id) return Response.json({ error: 'Missing order id' }, { status: 400 })
  try {
    return await req.payload.findByID({ collection: 'orders', id, depth: 0, req })
  } catch {
    return Response.json({ error: 'Order not found' }, { status: 404 })
  }
}

export const resendDownloadLinks: Endpoint = {
  path: '/:id/resend-links',
  method: 'post',
  handler: async (req) => {
    const order = await loadOrder(req)
    if (order instanceof Response) return order
    if (!isPaidOrder(order)) {
      return Response.json({ error: 'Set the status to "Paid" (and save) before sending download links.' }, { status: 409 })
    }
    if (!downloadableItems(order).length) {
      return Response.json({ error: 'This order has no e-books to download.' }, { status: 409 })
    }
    try {
      await sendCustomerOrderEmail(req.payload, order, { resend: true })
    } catch (err) {
      req.payload.logger.error({ err, msg: `Resend download links failed for ${order.orderNumber}` })
      const message = err instanceof Error ? err.message : 'unknown error'
      return Response.json({ error: `The email could not be sent: ${message}` }, { status: 502 })
    }
    const sentAt = new Date().toISOString()
    await req.payload.update({ collection: 'orders', id: order.id, data: { linksLastSentAt: sentAt }, depth: 0, req })
    return Response.json({ ok: true, sentTo: order.customer.email, sentAt })
  },
}

export const orderShareLinks: Endpoint = {
  path: '/:id/share-links',
  method: 'get',
  handler: async (req) => {
    const order = await loadOrder(req)
    if (order instanceof Response) return order
    const link = orderUrl(order.id, order.downloadVersion)
    const ebooks = downloadableItems(order).map((i) => i.title)
    const firstName = order.customer.name.split(' ')[0]
    const text = [
      `Hello ${firstName}, thank you for your order ${order.orderNumber} with Okoro Series.`,
      ebooks.length
        ? `Your e-book${ebooks.length > 1 ? 's are' : ' is'} ready: ${ebooks.join(', ')}. Open your order page to download:`
        : 'You can see your order here:',
      link,
    ].join('\n\n')
    const phone = internationalPhone(order.customer.phone, order.customer.country)
    return Response.json({
      orderLink: link,
      text,
      phone,
      whatsappHref: whatsappLink(phone, text),
      paid: isPaidOrder(order),
      ebookCount: ebooks.length,
    })
  },
}

/** Download counts per e-book and the latest attempts, for the order's sidebar. */
export const orderDownloads: Endpoint = {
  path: '/:id/downloads',
  method: 'get',
  handler: async (req) => {
    const order = await loadOrder(req)
    if (order instanceof Response) return order
    const settings = await req.payload.findGlobal({ slug: 'site-settings', depth: 0 })
    const used = await downloadsUsed(req.payload, order)
    const recent = await req.payload.find({
      collection: 'download-logs',
      where: { order: { equals: order.id } },
      sort: '-createdAt',
      limit: 8,
      depth: 0,
      overrideAccess: true,
    })
    const books = downloadableItems(order).map((i) => {
      const bookId = typeof i.book === 'object' && i.book ? i.book.id : (i.book as number)
      return { bookId, title: i.title, used: used.get(bookId) ?? 0 }
    })
    const titles = new Map(books.map((b) => [b.bookId, b.title]))
    return Response.json({
      limit: downloadLimitOf(settings),
      books,
      linkVersion: order.downloadVersion ?? 0,
      resetAt: order.downloadsResetAt ?? null,
      recent: recent.docs.map((d) => ({
        at: d.createdAt,
        outcome: d.outcome,
        format: d.format,
        country: d.country,
        title: titles.get(typeof d.book === 'object' && d.book ? d.book.id : (d.book as number)) ?? null,
      })),
      totalAttempts: recent.totalDocs,
    })
  },
}

/** Makes every download link and order page link sent so far stop working. */
export const revokeOrderLinks: Endpoint = {
  path: '/:id/revoke-links',
  method: 'post',
  handler: async (req) => {
    const order = await loadOrder(req)
    if (order instanceof Response) return order
    const linkVersion = (order.downloadVersion ?? 0) + 1
    await req.payload.update({ collection: 'orders', id: order.id, data: { downloadVersion: linkVersion }, depth: 0, req })
    req.payload.logger.info(`Download links revoked for order ${order.orderNumber} by ${req.user?.email} (now version ${linkVersion})`)
    return Response.json({ ok: true, linkVersion })
  },
}

/** Starts the order's download count again (e.g. the buyer changed device). */
export const resetOrderDownloads: Endpoint = {
  path: '/:id/reset-downloads',
  method: 'post',
  handler: async (req) => {
    const order = await loadOrder(req)
    if (order instanceof Response) return order
    const resetAt = new Date().toISOString()
    await req.payload.update({ collection: 'orders', id: order.id, data: { downloadsResetAt: resetAt }, depth: 0, req })
    return Response.json({ ok: true, resetAt })
  },
}
