'use server'

import config from '@payload-config'
import { revalidatePath } from 'next/cache'
import { headers } from 'next/headers'
import { getPayload } from 'payload'

export type PayoutInput = {
  agentId: string | number
  orderIds: (string | number)[]
  method: 'bank' | 'momo' | 'cash' | 'other'
  reference: string
  notifyAgent: boolean
}

export type PayoutResult = { ok: boolean; message: string }

/** Records one payout covering the given owed orders (Admin → Commissions). */
export async function recordPayout(input: PayoutInput): Promise<PayoutResult> {
  const payload = await getPayload({ config })
  const { user } = await payload.auth({ headers: await headers() })
  if (!user || user.collection !== 'users') return { ok: false, message: 'Please sign in to the admin again.' }
  if (!input.orderIds.length) return { ok: false, message: 'There is nothing owed to pay.' }

  try {
    const payout = await payload.create({
      collection: 'commission-payouts',
      data: {
        agent: Number(input.agentId),
        orders: input.orderIds.map(Number),
        method: input.method,
        reference: input.reference.trim() || undefined,
        notifyAgent: input.notifyAgent,
      },
      user,
      overrideAccess: false,
    })
    revalidatePath('/admin/commissions')
    return { ok: true, message: `Recorded: ${payout.label}` }
  } catch (err) {
    return { ok: false, message: err instanceof Error ? err.message : 'Could not record the payout.' }
  }
}
