/**
 * How customers complete orders (Site settings → Shop → "How customers complete orders").
 * - whatsapp: no online payment. The order is saved, then the customer sends it on
 *   WhatsApp and the team confirms delivery and payment there.
 * - online: card / Paystack checkout, or invoice by bank transfer.
 */
export type CheckoutMode = 'whatsapp' | 'online'

export const CHECKOUT_MODES = [
  { label: 'Send orders on WhatsApp (no online payment)', value: 'whatsapp' },
  { label: 'Pay online (card / Paystack) or by invoice', value: 'online' },
] as const

/** WhatsApp unless online payment has been switched on (also covers settings saved before this option existed). */
export function checkoutModeOf(settings: { checkoutMode?: string | null }): CheckoutMode {
  return settings.checkoutMode === 'online' ? 'online' : 'whatsapp'
}
