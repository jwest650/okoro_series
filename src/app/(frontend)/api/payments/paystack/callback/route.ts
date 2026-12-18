import { redirect } from 'next/navigation'

import { getPayloadClient } from '@/lib/data'
import { markOrderPaid } from '@/lib/orders'
import { verifyPaystackTransaction } from '@/lib/payments'
import { orderUrl } from '@/lib/site'

export const dynamic = 'force-dynamic'

/** Paystack sends the buyer back here after payment. We verify with Paystack before trusting it. */
export async function GET(req: Request) {
  const reference = new URL(req.url).searchParams.get('reference')
  if (!reference) redirect('/cart')

  const payload = await getPayloadClient()
  const found = await payload.find({
    collection: 'orders',
    where: { orderNumber: { equals: reference } },
    limit: 1,
    depth: 0,
    overrideAccess: true,
  })
  const order = found.docs[0]
  if (!order) redirect('/cart')

  try {
    const tx = await verifyPaystackTransaction(reference)
    if (tx.status === 'success') {
      await markOrderPaid(payload, {
        where: { id: order.id },
        provider: 'paystack',
        reference: tx.reference,
        amountMinor: tx.amount,
        currency: tx.currency,
      })
    }
  } catch (err) {
    // The webhook will still confirm it; the order page shows "confirming".
    payload.logger.error({ err, msg: `Paystack verify failed for ${reference}` })
  }

  redirect(`${orderUrl(order.id, order.downloadVersion)}&paid=1`)
}
