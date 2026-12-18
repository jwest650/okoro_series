import type { Payload } from 'payload'

import type { Order } from '@/payload-types'

import { formatMoney, type CurrencyCode } from './currency'
import { button, detailsTable, emailLayout, escapeHtml } from './email'
import { downloadUrl, orderUrl, siteUrl } from './site'

function relId(value: unknown): string | number | null {
  if (value && typeof value === 'object' && 'id' in value) return (value as { id: string | number }).id
  return (value as string | number | null) ?? null
}

/** Email an admin-side notification to the address set in Site settings, if any. */
export async function notifyTeam(payload: Payload, subject: string, html: string): Promise<void> {
  const settings = await payload.findGlobal({ slug: 'site-settings', depth: 0 })
  const to = settings.notificationEmail || settings.email
  if (!to) {
    payload.logger.warn(`No notification email set in Site settings — skipped: ${subject}`)
    return
  }
  await payload.sendEmail({ to, subject, html })
}

export async function sendOrderPaidEmails(payload: Payload, order: Order): Promise<void> {
  const settings = await payload.findGlobal({ slug: 'site-settings', depth: 0 })
  const days = settings.ebookLinkDays || 7
  const currency = order.currency as CurrencyCode

  const ebookItems = order.items.filter((i) => i.format === 'ebook')
  const printItems = order.items.filter((i) => i.format === 'print')

  const itemsHtml = order.items
    .map(
      (i) =>
        `<li>${escapeHtml(i.title)} — ${i.format === 'ebook' ? 'Ebook' : `Print × ${i.quantity}`} · ${formatMoney(i.lineTotal, currency)}</li>`,
    )
    .join('')

  const ebookHtml = ebookItems.length
    ? `<p><strong>Your ebooks</strong> (links valid for ${days} days — you can get fresh links any time from your order page):</p>
       <p>${ebookItems
         .flatMap((i) => {
           const bookId = relId(i.book)
           // A line whose book was deleted has nothing left to download.
           return bookId == null ? [] : [button(downloadUrl(order.id, bookId, days), `Download ${i.title}`)]
         })
         .join('<br>')}</p>
       <p style="font-size:13px;color:#6b7280">Each PDF is personalised with your name and email. Please do not share it. Where an EPUB edition exists, its download is on your order page.</p>`
    : ''

  const printHtml = printItems.length
    ? `<p><strong>Printed books:</strong> ${escapeHtml(settings.deliveryNote ?? 'We will contact you to arrange delivery.')}</p>`
    : ''

  await payload.sendEmail({
    to: order.customer.email,
    subject: `Order ${order.orderNumber} confirmed — Okoro Series`,
    html: emailLayout(
      `Thank you, ${order.customer.name.split(' ')[0]}!`,
      `<p>We have received your payment for order <strong>${escapeHtml(order.orderNumber)}</strong>.</p>
       <ul>${itemsHtml}</ul>
       <p><strong>Total: ${formatMoney(order.total, currency)}</strong></p>
       ${ebookHtml}${printHtml}
       <p>${button(orderUrl(order.id), 'View your order')}</p>`,
    ),
  })

  await notifyTeam(
    payload,
    `Paid order ${order.orderNumber} — ${formatMoney(order.total, currency)}`,
    emailLayout(
      'New paid order',
      detailsTable([
        ['Order', order.orderNumber],
        ['Customer', `${order.customer.name} <${order.customer.email}>`],
        ['Phone', order.customer.phone],
        ['Organisation', order.customer.organisation],
        ['Country', order.customer.country],
        ['Address', order.customer.address],
        ['Items', order.items.map((i) => `${i.title} (${i.format} × ${i.quantity})`).join('\n')],
        ['Total', formatMoney(order.total, currency)],
        ['Agent code', order.referralCode],
        ['Notes', order.customer.notes],
      ]) + `<p>${button(siteUrl(`/admin/collections/orders/${order.id}`), 'Open in admin')}</p>`,
    ),
  )
}
