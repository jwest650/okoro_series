'use server'

import { cookies } from 'next/headers'

import { checkoutModeOf } from '@/lib/checkout-mode'
import { REF_COOKIE } from '@/lib/constants'
import { formatMoney, isCurrency, onlineProvider } from '@/lib/currency'
import { getPayloadClient } from '@/lib/data'
import { button, detailsTable, emailLayout, escapeHtml, sendAllLogged } from '@/lib/email'
import { notifyTeam } from '@/lib/fulfilment'
import { createOrder, markOrderPaid, quote, sanitizeCart, type CustomerInput, type Quote } from '@/lib/orders'
import { createPaystackCheckout, createStripeCheckout, paystackConfigured, stripe } from '@/lib/payments'
import { orderWhatsappText } from '@/lib/order-whatsapp'
import { orderUrl, siteUrl, testPaymentsEnabled, whatsappLink } from '@/lib/site'
import { verifyOrderAccessToken } from '@/lib/tokens'
import type { SiteSetting } from '@/payload-types'

export async function getQuote(items: unknown, currency: unknown): Promise<Quote | null> {
  if (!isCurrency(currency)) return null
  const payload = await getPayloadClient()
  return quote(payload, sanitizeCart(items), currency)
}

export type CheckoutResult = { ok: true; redirectTo: string } | { ok: false; message: string; errors?: Record<string, string> }

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export async function placeOrder(input: {
  items: unknown
  currency: unknown
  paymentMethod: unknown
  customer: Record<string, unknown>
}): Promise<CheckoutResult> {
  if (!isCurrency(input.currency)) return { ok: false, message: 'Choose a currency.' }
  const s = (k: string, max = 500) => String(input.customer?.[k] ?? '').trim().slice(0, max)

  const payload = await getPayloadClient()
  // In WhatsApp mode nobody pays online: whatever the browser sent, the order goes to WhatsApp.
  const whatsappMode = checkoutModeOf(await payload.findGlobal({ slug: 'site-settings', depth: 0 })) === 'whatsapp'
  const paymentMethod = whatsappMode ? 'whatsapp' : input.paymentMethod === 'invoice' ? 'invoice' : 'online'
  const q = await quote(payload, sanitizeCart(input.items), input.currency)
  if (!q.lines.length) return { ok: false, message: 'Your order bag is empty.' }
  if (q.unavailable.length) {
    return { ok: false, message: 'Some items are no longer available in this currency. Please review your order bag.' }
  }

  const customer = {
    name: s('name', 120),
    email: s('email', 200).toLowerCase(),
    phone: s('phone', 40),
    organisation: s('organisation', 200),
    country: s('country', 80),
    address: s('address', 1000),
    notes: s('notes', 2000),
  }
  const errors: Record<string, string> = {}
  if (!customer.name) errors.name = 'Name is required'
  if (!EMAIL_RE.test(customer.email)) errors.email = 'Enter a valid email address'
  if (!customer.country) errors.country = 'Country is required'
  if (q.hasPrint && !customer.address) errors.address = 'A delivery address is needed for printed books'
  if (q.hasPrint && !customer.phone) errors.phone = 'A phone number is needed to arrange delivery'
  if (whatsappMode && !customer.phone) errors.phone = 'Your WhatsApp number is needed to confirm the order'
  if (Object.keys(errors).length) return { ok: false, message: 'Please fix the highlighted fields.', errors }

  const providerName = onlineProvider(q.currency)
  if (paymentMethod === 'online' && !providerName) {
    return {
      ok: false,
      message: `Online payment isn’t available in ${q.currency} yet. Choose “Request an invoice”, or switch to USD to pay by card.`,
    }
  }
  const providerReady =
    providerName === 'stripe' ? Boolean(stripe()) : providerName === 'paystack' ? paystackConfigured() : false
  if (paymentMethod === 'online' && !providerReady && !testPaymentsEnabled()) {
    return { ok: false, message: 'Online payment is temporarily unavailable. Please choose “Request an invoice”.' }
  }

  const referralCode = (await cookies()).get(REF_COOKIE)?.value
  let order
  try {
    order = await createOrder(payload, {
      quote: q,
      customer,
      paymentMethod,
      provider: paymentMethod === 'online' ? (providerReady && providerName ? providerName : 'test') : undefined,
      referralCode,
    })
  } catch (err) {
    payload.logger.error({ err, msg: 'Order creation failed' })
    return { ok: false, message: 'Something went wrong placing your order. Please try again or contact us.' }
  }

  if (paymentMethod === 'invoice' || paymentMethod === 'whatsapp') {
    await sendInvoiceEmails(payload, order, q, customer)
    return { ok: true, redirectTo: orderUrl(order.id, order.downloadVersion).replace(siteUrl(), '') }
  }

  if (!providerReady) {
    // Local development without payment keys: go to the order page, which offers a "simulate payment" button.
    return { ok: true, redirectTo: orderUrl(order.id, order.downloadVersion).replace(siteUrl(), '') }
  }

  try {
    const url = providerName === 'stripe' ? await createStripeCheckout(order) : await createPaystackCheckout(order)
    return { ok: true, redirectTo: url }
  } catch (err) {
    payload.logger.error({ err, msg: `Checkout creation failed for ${order.orderNumber}` })
    return { ok: false, message: 'We could not start the payment. Please try again, or choose “Request an invoice”.' }
  }
}

type Payload = Awaited<ReturnType<typeof getPayloadClient>>
type OrderDoc = Awaited<ReturnType<typeof createOrder>>

/** Emails for an invoice / pro-forma order: the buyer gets payment details, the team gets the order. */
async function sendInvoiceEmails(payload: Payload, order: OrderDoc, q: Quote, customer: CustomerInput) {
  const settings = await payload.findGlobal({ slug: 'site-settings', depth: 0 })
  if (order.paymentMethod === 'whatsapp') return sendWhatsappOrderEmails(payload, order, q, customer, settings)
  const kind = order.proforma ? 'Pro-forma invoice' : 'Invoice request'
  await sendAllLogged(payload, `order ${order.orderNumber}`, [
    payload.sendEmail({
      to: customer.email,
      subject: `${kind} ${order.orderNumber} — Okoro Series`,
      html: emailLayout(
        order.proforma ? 'Your pro-forma invoice is ready' : 'We have your order',
        `<p>Dear ${escapeHtml(customer.name)},</p>
         <p>Thank you for your ${order.proforma ? 'bulk order' : 'order'} <strong>${escapeHtml(order.orderNumber)}</strong> totalling <strong>${formatMoney(order.total, q.currency)}</strong>${q.discountPercent ? ` (including a ${q.discountPercent}% bulk discount on ${q.printQuantity} printed copies)` : ''}.</p>
         ${order.proforma ? '<p>Open your order page to view or print the pro-forma invoice for your bursar or purchasing office.</p>' : ''}
         ${settings.bankDetails ? `<p><strong>Bank transfer details</strong><br>${escapeHtml(settings.bankDetails).replace(/\n/g, '<br>')}</p><p>Please use <strong>${escapeHtml(order.orderNumber)}</strong> as the payment reference.</p>` : '<p>We will confirm delivery and payment details with you shortly.</p>'}
         <p>${button(orderUrl(order.id, order.downloadVersion), order.proforma ? 'View pro-forma invoice' : 'View your order')}</p>`,
      ),
    }),
    notifyTeam(
      payload,
      `${order.proforma ? 'Bulk order / pro-forma' : 'Invoice requested'} ${order.orderNumber} — ${formatMoney(order.total, q.currency)}`,
      emailLayout(
        order.proforma ? 'New bulk order (pro-forma issued)' : 'New invoice / bank transfer order',
        detailsTable([
          ['Order', order.orderNumber],
          ['Customer', `${customer.name} <${customer.email}>`],
          ['Phone', customer.phone],
          ['Organisation', customer.organisation],
          ['Delivery country', customer.country],
          ['Address', customer.address],
          ['Items', q.lines.map((l) => `${l.title} (${l.format} × ${l.quantity})`).join('\n')],
          ['Bulk discount', q.discountPercent ? `${q.discountPercent}% on ${q.printQuantity} copies` : ''],
          ['Total', formatMoney(order.total, q.currency)],
          ['Agent code', order.referralCode],
          ['Notes', customer.notes],
        ]) +
          `<p>Confirm delivery cost and timing with the buyer. When payment arrives, open the order and set Status to “Paid”.</p><p>${button(siteUrl(`/admin/collections/orders/${order.id}`), 'Open in admin')}</p>`,
      ),
    ),
  ])
}

/** WhatsApp mode: the buyer is asked to send the order on WhatsApp; the team is told to expect it. */
async function sendWhatsappOrderEmails(payload: Payload, order: OrderDoc, q: Quote, customer: CustomerInput, settings: SiteSetting) {
  const wa = whatsappLink(settings.whatsapp, orderWhatsappText(order, { statusLabel: 'Awaiting confirmation', orderLink: orderUrl(order.id, order.downloadVersion) }))
  await sendAllLogged(payload, `order ${order.orderNumber}`, [
    payload.sendEmail({
      to: customer.email,
      subject: `Order ${order.orderNumber} received — Okoro Series`,
      html: emailLayout(
        'We have your order',
        `<p>Dear ${escapeHtml(customer.name)},</p>
         <p>Thank you for your order <strong>${escapeHtml(order.orderNumber)}</strong> totalling <strong>${formatMoney(order.total, q.currency)}</strong>${q.discountPercent ? ` (including a ${q.discountPercent}% bulk discount on ${q.printQuantity} printed copies)` : ''}.</p>
         <p>No payment has been taken. ${wa ? 'If you have not done so yet, please send the order to us on WhatsApp' : 'We will contact you'} to confirm ${q.hasPrint ? 'delivery and ' : ''}payment.${q.hasEbook ? ' Your e-book download links are emailed as soon as payment is confirmed.' : ''}</p>
         ${wa ? `<p>${button(wa, 'Send order on WhatsApp')}</p>` : ''}
         <p><a href="${orderUrl(order.id, order.downloadVersion)}">View your order${order.proforma ? ' and pro-forma invoice' : ''}</a></p>`,
      ),
    }),
    notifyTeam(
      payload,
      `New WhatsApp order ${order.orderNumber} — ${formatMoney(order.total, q.currency)}`,
      emailLayout(
        'New order: expect a WhatsApp message',
        detailsTable([
          ['Order', order.orderNumber],
          ['Customer', `${customer.name} <${customer.email}>`],
          ['WhatsApp / phone', customer.phone],
          ['Organisation', customer.organisation],
          ['Country', customer.country],
          ['Address', customer.address],
          ['Items', q.lines.map((l) => `${l.title} (${l.format} × ${l.quantity})`).join('\n')],
          ['Bulk discount', q.discountPercent ? `${q.discountPercent}% on ${q.printQuantity} copies` : ''],
          ['Total', formatMoney(order.total, q.currency)],
          ['Agent code', order.referralCode],
          ['Notes', customer.notes],
        ]) +
          `<p>The customer has been asked to send this order on WhatsApp. If no message arrives, contact them on the number above. When payment arrives, open the order and set Status to “Paid”.</p><p>${button(siteUrl(`/admin/collections/orders/${order.id}`), 'Open in admin')}</p>`,
      ),
    ),
  ])
}

/**
 * The order bag's one-step bulk order: creates an invoice order flagged as a
 * pro-forma, without needing a full delivery address up front.
 */
export async function submitBulkOrder(input: {
  items: unknown
  currency: unknown
  customer: Record<string, unknown>
}): Promise<CheckoutResult> {
  if (!isCurrency(input.currency)) return { ok: false, message: 'Choose a currency.' }
  const s = (k: string, max = 500) => String(input.customer?.[k] ?? '').trim().slice(0, max)
  if (s('website')) return { ok: false, message: 'Something went wrong. Please try again.' }

  const payload = await getPayloadClient()
  const q = await quote(payload, sanitizeCart(input.items), input.currency)
  if (!q.lines.length) return { ok: false, message: 'Your order bag is empty.' }
  if (q.unavailable.length) {
    return { ok: false, message: 'Some items are not available in this currency. Switch currency or remove them.' }
  }

  const customer: CustomerInput = {
    name: s('name', 120),
    email: s('email', 200).toLowerCase(),
    phone: s('phone', 40),
    organisation: s('organisation', 200),
    country: s('country', 80),
    address: s('address', 1000),
    notes: s('notes', 2000),
  }
  const errors: Record<string, string> = {}
  if (!customer.name) errors.name = 'Contact name is required'
  if (!EMAIL_RE.test(customer.email)) errors.email = 'Enter a valid email address'
  if (!customer.phone) errors.phone = 'A WhatsApp / phone number is needed to arrange delivery'
  if (!customer.country) errors.country = q.hasPrint ? 'Choose a delivery country' : 'Choose your country'
  if (Object.keys(errors).length) return { ok: false, message: 'Please fix the highlighted fields.', errors }

  const referralCode = (await cookies()).get(REF_COOKIE)?.value
  let order
  try {
    const whatsappMode = checkoutModeOf(await payload.findGlobal({ slug: 'site-settings', depth: 0 })) === 'whatsapp'
    order = await createOrder(payload, {
      quote: q,
      customer,
      paymentMethod: whatsappMode ? 'whatsapp' : 'invoice',
      referralCode,
      // A pro-forma invoice is for schools buying printed copies; e-book-only orders don't need one.
      proforma: q.hasPrint,
    })
  } catch (err) {
    payload.logger.error({ err, msg: 'Bulk order creation failed' })
    return { ok: false, message: 'Something went wrong submitting your order. Please try again or contact us.' }
  }
  await sendInvoiceEmails(payload, order, q, customer)
  return { ok: true, redirectTo: orderUrl(order.id, order.downloadVersion).replace(siteUrl(), '') }
}

/** Development only: pretend the payment provider confirmed payment. */
export async function simulatePayment(orderId: number, token: string): Promise<void> {
  if (!testPaymentsEnabled()) throw new Error('Test payments are disabled')
  const payload = await getPayloadClient()
  const order = await payload.findByID({ collection: 'orders', id: orderId, depth: 0, overrideAccess: true }).catch(() => null)
  if (!order || !verifyOrderAccessToken(orderId, token, order.downloadVersion)) throw new Error('Invalid order token')
  await markOrderPaid(payload, { where: { id: orderId }, provider: 'test', reference: `TEST-${Date.now()}` })
}
