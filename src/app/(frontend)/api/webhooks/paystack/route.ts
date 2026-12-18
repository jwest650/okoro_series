import { getPayloadClient } from '@/lib/data'
import { markOrderPaid } from '@/lib/orders'
import { verifyPaystackSignature, verifyPaystackTransaction } from '@/lib/payments'

export const dynamic = 'force-dynamic'

/**
 * Paystack webhook — set the URL to https://YOUR-DOMAIN/api/webhooks/paystack
 * in the Paystack dashboard (Settings → API Keys & Webhooks).
 */
export async function POST(req: Request) {
  const raw = await req.text()
  if (!verifyPaystackSignature(raw, req.headers.get('x-paystack-signature'))) {
    return new Response('Invalid signature', { status: 401 })
  }

  const event = JSON.parse(raw) as { event: string; data?: { reference?: string } }
  if (event.event !== 'charge.success' || !event.data?.reference) return Response.json({ received: true })

  const payload = await getPayloadClient()
  // Re-verify with Paystack rather than trusting the event body.
  const tx = await verifyPaystackTransaction(event.data.reference)
  if (tx.status === 'success') {
    await markOrderPaid(payload, {
      where: { orderNumber: tx.reference },
      provider: 'paystack',
      reference: tx.reference,
      amountMinor: tx.amount,
      currency: tx.currency,
    })
  }
  return Response.json({ received: true })
}
