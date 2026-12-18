import type Stripe from 'stripe'

import { getPayloadClient } from '@/lib/data'
import { markOrderPaid } from '@/lib/orders'
import { stripe } from '@/lib/payments'

export const dynamic = 'force-dynamic'

/**
 * Stripe webhook — add https://YOUR-DOMAIN/api/webhooks/stripe in the Stripe
 * dashboard for the `checkout.session.completed` event, and put the signing
 * secret in STRIPE_WEBHOOK_SECRET.
 */
export async function POST(req: Request) {
  const client = stripe()
  const secret = process.env.STRIPE_WEBHOOK_SECRET
  if (!client || !secret) return new Response('Stripe not configured', { status: 503 })

  const raw = await req.text()
  let event: Stripe.Event
  try {
    event = client.webhooks.constructEvent(raw, req.headers.get('stripe-signature') ?? '', secret)
  } catch {
    return new Response('Invalid signature', { status: 400 })
  }

  if (event.type === 'checkout.session.completed' || event.type === 'checkout.session.async_payment_succeeded') {
    const session = event.data.object
    const orderId = Number(session.metadata?.orderId)
    if (session.payment_status === 'paid' && Number.isInteger(orderId)) {
      const payload = await getPayloadClient()
      await markOrderPaid(payload, {
        where: { id: orderId },
        provider: 'stripe',
        reference: session.id,
        amountMinor: session.amount_total ?? undefined,
        currency: session.currency ?? undefined,
      })
    }
  }

  return Response.json({ received: true })
}
