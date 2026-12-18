import { formatMoney, type CurrencyCode } from './currency'
import type { Order } from '@/payload-types'

/** Longest item list written out in full; WhatsApp links get unwieldy beyond this. */
const MAX_ITEMS = 12

/**
 * The pre-filled WhatsApp message a customer sends after placing an order,
 * so the team can confirm delivery and payment on WhatsApp.
 */
export function orderWhatsappText(order: Order, { statusLabel, orderLink }: { statusLabel: string; orderLink: string }) {
  const currency = order.currency as CurrencyCode
  const c = order.customer
  const items = order.items.map((i) => {
    const what = i.format === 'ebook' ? 'e-book' : `${i.quantity} printed`
    const off = i.discountPercent ? `, ${i.discountPercent}% off` : ''
    return `• ${i.title} (${what}${off})`
  })
  const shown = items.length > MAX_ITEMS ? [...items.slice(0, MAX_ITEMS), `• …and ${items.length - MAX_ITEMS} more`] : items

  return [
    `Hello Okoro Series, I have just placed an order.`,
    '',
    `Order: ${order.orderNumber}`,
    `Status: ${statusLabel}${order.proforma ? ' (pro-forma invoice)' : ''}`,
    `Name: ${c.name}${c.organisation ? `, ${c.organisation}` : ''}`,
    c.country ? `Deliver to: ${c.country}` : null,
    '',
    ...shown,
    '',
    `Total: ${formatMoney(order.total, currency)} (${currency})`,
    `Order page: ${orderLink}`,
  ]
    .filter((line) => line !== null)
    .join('\n')
}
