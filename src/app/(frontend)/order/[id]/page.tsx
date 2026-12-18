import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'

import { OrderWhatsAppCard } from '@/components/OrderWhatsAppCard'
import { Notice } from '@/components/ui'
import { formatMoney, type CurrencyCode } from '@/lib/currency'
import { getPayloadClient, getSettings } from '@/lib/data'
import { downloadLimitOf, downloadsUsed } from '@/lib/downloads'
import { orderWhatsappText } from '@/lib/order-whatsapp'
import { downloadUrl, orderUrl, testPaymentsEnabled, whatsappLink } from '@/lib/site'
import { verifyOrderAccessToken } from '@/lib/tokens'

import { PrintButton } from './PrintButton'
import { SimulatePaymentButton } from './SimulatePaymentButton'

export const metadata: Metadata = { title: 'Your order', robots: { index: false } }
export const dynamic = 'force-dynamic'

const STATUS: Record<string, { label: string; tone: 'info' | 'success' | 'error' }> = {
  pending: { label: 'Awaiting payment', tone: 'info' },
  paid: { label: 'Paid', tone: 'success' },
  fulfilled: { label: 'Complete', tone: 'success' },
  failed: { label: 'Payment failed', tone: 'error' },
  cancelled: { label: 'Cancelled', tone: 'error' },
  refunded: { label: 'Refunded', tone: 'error' },
}

export default async function OrderPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>
  searchParams: Promise<{ t?: string; paid?: string }>
}) {
  const [{ id }, { t, paid }] = await Promise.all([params, searchParams])
  const orderId = Number(id)
  if (!Number.isInteger(orderId) || !t) notFound()

  const payload = await getPayloadClient()
  const order = await payload.findByID({ collection: 'orders', id: orderId, depth: 0, overrideAccess: true }).catch(() => null)
  // The token carries the order's link version: links revoked by an admin stop working.
  if (!order || !verifyOrderAccessToken(orderId, t, order.downloadVersion)) notFound()
  const version = order.downloadVersion

  const settings = await getSettings()
  const currency = order.currency as CurrencyCode
  const isPaid = order.status === 'paid' || order.status === 'fulfilled'
  const status = STATUS[order.status] ?? STATUS.pending
  const ebooks = order.items.filter((i) => i.format === 'ebook')
  const hasPrint = order.items.some((i) => i.format === 'print')
  const days = settings.ebookLinkDays ?? 7
  // Which purchased ebooks also have an EPUB edition.
  const ebookIds = ebooks
    .map((i) => (i.book && typeof i.book === 'object' ? i.book.id : i.book))
    .filter((id): id is number => typeof id === 'number')
  const withEpub = new Set(
    isPaid && ebookIds.length
      ? (
          await payload.find({
            collection: 'books',
            where: { and: [{ id: { in: ebookIds } }, { epubFile: { exists: true } }] },
            depth: 0,
            limit: ebookIds.length,
            overrideAccess: true,
          })
        ).docs.map((b) => b.id)
      : [],
  )
  // Downloads left per e-book (null = no limit).
  const limit = downloadLimitOf(settings)
  const used = isPaid && ebooks.length ? await downloadsUsed(payload, order) : new Map<number, number>()
  const proforma = Boolean(order.proforma) && !isPaid
  const issued = new Date(order.createdAt).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })
  const c = order.customer
  // Ordered through WhatsApp and not paid yet: sending the message is the next step.
  const viaWhatsapp = order.paymentMethod === 'whatsapp' && !isPaid
  const statusLabel = viaWhatsapp && order.status === 'pending' ? 'Awaiting confirmation' : status.label
  // Worth a WhatsApp message while something is still to arrange: payment, or delivery of printed books.
  const showWhatsapp = !['failed', 'cancelled', 'refunded'].includes(order.status) && (!isPaid || hasPrint)
  const whatsappHref = showWhatsapp
    ? whatsappLink(settings.whatsapp, orderWhatsappText(order, { statusLabel, orderLink: orderUrl(order.id, version) }))
    : null

  return (
    <section className="section pt-12">
      <div className="container-x max-w-3xl">
        <div className="print:hidden">
        <p className="mb-2 font-mono text-sm text-muted">Order {order.orderNumber}</p>
        <h1 className="text-4xl">
          {isPaid
            ? `Thank you, ${order.customer.name.split(' ')[0]}!`
            : viaWhatsapp
              ? 'One last step: send it on WhatsApp'
              : proforma
              ? 'Bulk order submitted'
              : order.paymentMethod === 'invoice'
                ? 'Order received'
                : 'Your order'}
        </h1>

        <div className="mt-6">
          <Notice tone={status.tone}>
            <strong>Status: {statusLabel}.</strong>{' '}
            {isPaid && 'A confirmation has been sent to your email.'}
            {!isPaid && paid === '1' && 'We are confirming your payment — refresh this page in a moment.'}
            {!isPaid && order.paymentMethod === 'invoice' && 'Your order is reserved. Please pay by bank transfer using the details below.'}
            {viaWhatsapp &&
              (whatsappHref
                ? 'Your order is saved and no payment has been taken. Send it to us on WhatsApp and we will confirm the details with you.'
                : `Your order is saved and no payment has been taken. We will contact you${c.phone ? ` on ${c.phone}` : ''} to confirm the details.`)}
          </Notice>
        </div>

        {whatsappHref && (
          <OrderWhatsAppCard
            href={whatsappHref}
            prominent={viaWhatsapp}
            title={viaWhatsapp ? 'Send your order on WhatsApp' : isPaid ? 'Arrange delivery on WhatsApp' : 'Prefer to finish on WhatsApp?'}
            text={
              viaWhatsapp
                ? `Your order details are already written for you: just press send. We reply to confirm ${hasPrint ? 'delivery and ' : ''}payment${ebooks.length ? ', then email your e-book download links' : ''}.`
                : `Send us this order in one tap: the details are already written for you. We reply to confirm ${isPaid ? 'delivery' : 'delivery and payment'}.`
            }
          />
        )}

        </div>

        {proforma && (
          <div className="mt-6">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-3 print:hidden">
              <p className="text-sm text-muted">
                Your pro-forma invoice{viaWhatsapp ? ' (optional)' : ''}. Print it or save it as a PDF for your bursar or purchasing office.
              </p>
              <PrintButton />
            </div>
            <article className="card p-6 sm:p-10 print:border-0 print:p-0 print:shadow-none">
              <header className="flex flex-wrap items-start justify-between gap-6 border-b-2 border-ink pb-6">
                <div>
                  <p className="font-display text-2xl font-bold tracking-[0.06em] text-ink">OKORO SERIES</p>
                  <p className="text-xs text-muted">English Language &amp; Examiner Publications</p>
                  {(settings.email || settings.phone) && (
                    <p className="mt-2 text-xs text-muted">{[settings.email, settings.phone].filter(Boolean).join(' · ')}</p>
                  )}
                </div>
                <div className="text-right">
                  <p className="font-mono text-xs font-semibold uppercase tracking-[0.2em] text-ochre-deep">Pro-forma invoice</p>
                  <p className="mt-1 font-mono text-lg font-semibold text-ink">{order.orderNumber}</p>
                  <p className="text-xs text-muted">Issued {issued}</p>
                </div>
              </header>

              <div className="mt-6 grid gap-6 text-sm sm:grid-cols-2">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-muted">Bill to</p>
                  {c.organisation && <p className="mt-1 font-semibold text-ink">{c.organisation}</p>}
                  <p className={c.organisation ? '' : 'mt-1 font-semibold text-ink'}>{c.name}</p>
                  <p>{c.email}</p>
                  {c.phone && <p>{c.phone}</p>}
                </div>
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-muted">Deliver to</p>
                  <p className="mt-1 whitespace-pre-line">{c.address || 'Address to be confirmed'}</p>
                  <p className="font-semibold text-ink">{c.country}</p>
                </div>
              </div>

              <table className="mt-8 w-full text-sm">
                <thead>
                  <tr className="border-b border-line text-left text-xs uppercase tracking-wider text-muted">
                    <th className="py-2 font-semibold">Title</th>
                    <th className="py-2 pl-4 text-right font-semibold">Qty</th>
                    <th className="py-2 pl-4 text-right font-semibold">Unit</th>
                    <th className="hidden py-2 pl-4 text-right font-semibold sm:table-cell print:table-cell">Discount</th>
                    <th className="py-2 pl-4 text-right font-semibold">Amount</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {order.items.map((item) => (
                    <tr key={item.id}>
                      <td className="py-3 pr-3">
                        {item.title}
                        <span className="block text-xs text-muted">{item.format === 'ebook' ? 'Ebook licence' : 'Printed copy'}</span>
                      </td>
                      <td className="py-3 pl-4 text-right font-mono">{item.quantity}</td>
                      <td className="whitespace-nowrap py-3 pl-4 text-right font-mono">{formatMoney(item.unitPrice, currency)}</td>
                      <td className="hidden py-3 pl-4 text-right font-mono sm:table-cell print:table-cell">{item.discountPercent ? `${item.discountPercent}%` : '—'}</td>
                      <td className="whitespace-nowrap py-3 pl-4 text-right font-mono font-semibold">{formatMoney(item.lineTotal, currency)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>

              <dl className="ml-auto mt-4 max-w-xs space-y-1 text-sm">
                <div className="flex justify-between"><dt className="text-muted">Subtotal</dt><dd className="font-mono">{formatMoney(order.subtotal, currency)}</dd></div>
                {Boolean(order.discountTotal) && (
                  <div className="flex justify-between text-forest"><dt>Bulk discount</dt><dd className="font-mono">−{formatMoney(order.discountTotal!, currency)}</dd></div>
                )}
                <div className="flex justify-between border-t-2 border-ink pt-2 text-base font-semibold text-ink"><dt>Total due ({currency})</dt><dd className="font-mono">{formatMoney(order.total, currency)}</dd></div>
              </dl>

              <div className="mt-8 grid gap-6 border-t border-line pt-6 text-sm sm:grid-cols-2">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-muted">Payment</p>
                  {settings.bankDetails ? (
                    <p className="mt-1 whitespace-pre-line">{settings.bankDetails}</p>
                  ) : (
                    <p className="mt-1">Bank details will be sent to {c.email}.</p>
                  )}
                  <p className="mt-2">Reference: <strong className="font-mono">{order.orderNumber}</strong></p>
                </div>
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-muted">Notes</p>
                  <p className="mt-1">{settings.deliveryNote || 'Delivery cost and timing are confirmed with you before payment.'}</p>
                  {c.notes && <p className="mt-2 whitespace-pre-line text-muted">{c.notes}</p>}
                </div>
              </div>
            </article>
          </div>
        )}

        <div className="print:hidden">
        {!proforma && !isPaid && order.paymentMethod === 'invoice' && (
          <div className="card mt-6 p-6">
            <h2 className="text-xl">How to pay</h2>
            {settings.bankDetails ? (
              <>
                <p className="mt-3 whitespace-pre-line">{settings.bankDetails}</p>
                <p className="mt-3 text-sm">
                  Use <strong>{order.orderNumber}</strong> as your payment reference. We will confirm by email once received.
                </p>
              </>
            ) : (
              <p className="mt-3">We will email you an invoice with payment details shortly.</p>
            )}
          </div>
        )}

        {!isPaid && order.provider === 'test' && testPaymentsEnabled() && (
          <div className="mt-6 rounded-lg border-2 border-dashed border-ochre p-5">
            <p className="text-sm">
              <strong>Development mode:</strong> no payment keys are configured, so you can simulate a successful payment to
              test the ebook download and agent commission flow.
            </p>
            <SimulatePaymentButton orderId={order.id} token={t!} />
          </div>
        )}

        {isPaid && ebooks.length > 0 && (
          <div className="card mt-6 p-6">
            <h2 className="text-xl">Your ebooks</h2>
            <p className="mt-1 text-sm text-muted">
              Personalised for {order.customer.name}. You will be asked to confirm your email address before downloading.
              {limit !== null && ` Each e-book can be downloaded ${limit} times.`}
            </p>
            <ul className="mt-4 space-y-2">
              {ebooks.map((item) => {
                const bookId = item.book && typeof item.book === 'object' ? item.book.id : item.book
                if (bookId == null) {
                  return (
                    <li key={item.id} className="flex items-center justify-between gap-4 rounded-md bg-paper p-3">
                      <span className="font-medium">{item.title}</span>
                      <span className="text-sm text-muted">No longer available. Please contact us.</span>
                    </li>
                  )
                }
                return (
                  <li key={item.id ?? bookId} className="flex items-center justify-between gap-4 rounded-md bg-paper p-3">
                    <span>
                      <span className="block font-medium">{item.title}</span>
                      {limit !== null && (
                        <span className="text-xs text-muted">
                          {Math.max(0, limit - (used.get(bookId) ?? 0))} of {limit} downloads left
                        </span>
                      )}
                    </span>
                    <span className="flex flex-wrap justify-end gap-2">
                      <a href={downloadUrl(order.id, bookId, days, 'pdf', version)} className="btn-dark py-2" rel="nofollow">
                        Download PDF
                      </a>
                      {withEpub.has(bookId) && (
                        <a href={downloadUrl(order.id, bookId, days, 'epub', version)} className="btn-outline py-2" rel="nofollow">
                          EPUB
                        </a>
                      )}
                    </span>
                  </li>
                )
              })}
            </ul>
          </div>
        )}

        {isPaid && hasPrint && settings.deliveryNote && (
          <div className="card mt-6 p-6">
            <h2 className="text-xl">Printed books</h2>
            <p className="mt-2 text-muted">{settings.deliveryNote}</p>
          </div>
        )}

        {!proforma && (
        <div className="card mt-6 p-6">
          <h2 className="text-xl">Summary</h2>
          <ul className="mt-4 divide-y divide-line">
            {order.items.map((item) => (
              <li key={item.id} className="flex justify-between gap-4 py-3 text-sm">
                <span>
                  {item.title}{' '}
                  <span className="text-muted">
                    — {item.format === 'ebook' ? 'Ebook' : `Print × ${item.quantity}`}
                    {item.discountPercent ? ` (${item.discountPercent}% off)` : ''}
                  </span>
                </span>
                <span className="font-medium">{formatMoney(item.lineTotal, currency)}</span>
              </li>
            ))}
          </ul>
          <p className="mt-3 flex justify-between border-t border-line pt-3 text-lg font-semibold">
            <span>Total</span>
            <span>{formatMoney(order.total, currency)}</span>
          </p>
        </div>
        )}

        <p className="mt-8 text-sm text-muted">
          Keep this page’s link to come back to your downloads. Questions? <Link href="/contact" className="underline">Contact us</Link> and quote{' '}
          {order.orderNumber}.
        </p>
        </div>
      </div>
    </section>
  )
}
