import type { CollectionConfig } from 'payload'

import { isAdmin } from '@/lib/access'
import { sendPayoutNotice } from '@/lib/agent-emails'
import { CURRENCY_ORDER } from '@/lib/currency'

function relId(value: unknown): string | number | null {
  if (value && typeof value === 'object' && 'id' in value) return (value as { id: string | number }).id
  return (value as string | number | null) ?? null
}

/**
 * One payment of commission to an agent, covering one or more of their
 * orders in one currency. Recording a payout marks those orders'
 * commission "Paid to agent"; deleting it puts them back to "Owed".
 * The usual way to record one is Admin → Commissions.
 */
export const CommissionPayouts: CollectionConfig = {
  slug: 'commission-payouts',
  labels: { singular: 'Commission payout', plural: 'Commission payouts' },
  admin: {
    group: 'Agents',
    useAsTitle: 'label',
    defaultColumns: ['label', 'agent', 'amount', 'currency', 'paidOn', 'method'],
    description: 'A record of each commission payment to an agent. Use the Commissions page to pay everything an agent is owed in one step.',
  },
  access: {
    read: isAdmin,
    create: isAdmin,
    update: isAdmin,
    delete: isAdmin,
  },
  hooks: {
    beforeChange: [
      async ({ data, operation, req, originalDoc }) => {
        if (operation !== 'create') {
          // The orders and amount are fixed once recorded (delete and re-record to change them).
          return { ...data, agent: originalDoc.agent, orders: originalDoc.orders, currency: originalDoc.currency, amount: originalDoc.amount }
        }
        const agentId = relId(data.agent)
        const orderIds = ((data.orders ?? []) as unknown[]).map(relId).filter((v): v is string | number => v != null)
        if (!agentId || !orderIds.length) throw new Error('Choose the agent and at least one order.')

        const { docs } = await req.payload.find({
          collection: 'orders',
          where: { id: { in: orderIds } },
          depth: 0,
          limit: orderIds.length,
          pagination: false,
          req,
        })
        if (docs.length !== orderIds.length) throw new Error('Some of the chosen orders no longer exist.')
        for (const o of docs) {
          if (relId(o.agent) !== agentId) throw new Error(`Order ${o.orderNumber} was not referred by this agent.`)
          if (o.commissionStatus !== 'owed') throw new Error(`Commission on order ${o.orderNumber} is not owed (it is "${o.commissionStatus}").`)
        }
        const currencies = new Set(docs.map((o) => o.currency))
        if (currencies.size > 1) throw new Error('A payout covers one currency. Record a separate payout for each currency.')

        const currency = docs[0].currency
        const amount = docs.reduce((sum, o) => sum + (o.commissionAmount ?? 0), 0)
        const paidOn = data.paidOn ?? new Date().toISOString()
        return {
          ...data,
          currency,
          amount: Math.round(amount * 100) / 100,
          paidOn,
          label: `${currency} ${amount.toLocaleString('en', { maximumFractionDigits: 2 })} · ${docs.length} order${docs.length > 1 ? 's' : ''} · ${paidOn.slice(0, 10)}`,
        }
      },
    ],
    afterChange: [
      async ({ doc, operation, req, context }) => {
        if (operation !== 'create') return doc
        const orderIds = ((doc.orders ?? []) as unknown[]).map(relId)
        for (const id of orderIds) {
          if (id == null) continue
          await req.payload.update({
            collection: 'orders',
            id,
            data: { commissionStatus: 'paid', commissionPayout: doc.id },
            depth: 0,
            req,
          })
        }
        if (doc.notifyAgent !== false && !context?.skipNotice) {
          await sendPayoutNotice(req.payload, doc.id, req)
        }
        return doc
      },
    ],
    // Runs before the delete: the database clears each order's link to the payout as the row goes.
    beforeDelete: [
      async ({ id, req }) => {
        const payout = await req.payload.findByID({ collection: 'commission-payouts', id, depth: 0, req, disableErrors: true })
        if (!payout) return
        const orderIds = ((payout.orders ?? []) as unknown[]).map(relId)
        for (const orderId of orderIds) {
          if (orderId == null) continue
          const order = await req.payload.findByID({ collection: 'orders', id: orderId, depth: 0, req, disableErrors: true })
          if (order && order.commissionStatus === 'paid' && relId(order.commissionPayout) === payout.id) {
            await req.payload.update({
              collection: 'orders',
              id: orderId,
              data: { commissionStatus: 'owed', commissionPayout: null },
              depth: 0,
              req,
            })
          }
        }
      },
    ],
  },
  fields: [
    { name: 'label', type: 'text', admin: { hidden: true } },
    {
      type: 'row',
      fields: [
        {
          name: 'agent',
          type: 'relationship',
          relationTo: 'agents',
          required: true,
          index: true,
          // Fixed once recorded: delete the payout and record a new one to change it.
          access: { update: () => false },
        },
        { name: 'paidOn', type: 'date', label: 'Paid on', admin: { date: { pickerAppearance: 'dayOnly' } } },
      ],
    },
    {
      name: 'orders',
      type: 'relationship',
      relationTo: 'orders',
      hasMany: true,
      required: true,
      access: { update: () => false },
      // Only owed orders can be picked for a new payout. Once saved, its orders are "paid", so no filter
      // applies (otherwise editing the reference would fail validation).
      filterOptions: ({ id, data }) =>
        id
          ? true
          : {
              commissionStatus: { equals: 'owed' },
              ...(data?.agent ? { agent: { equals: relId(data.agent) } } : {}),
            },
      admin: { description: 'Orders this payment covers. Only orders whose commission is owed to the chosen agent can be picked.' },
    },
    {
      type: 'row',
      fields: [
        {
          name: 'amount',
          type: 'number',
          admin: { readOnly: true, description: 'Worked out from the orders when saved.' },
        },
        {
          name: 'currency',
          type: 'select',
          options: CURRENCY_ORDER.map((c) => ({ label: c, value: c })),
          admin: { readOnly: true },
        },
      ],
    },
    {
      type: 'row',
      fields: [
        {
          name: 'method',
          type: 'select',
          defaultValue: 'bank',
          options: [
            { label: 'Bank transfer', value: 'bank' },
            { label: 'Mobile money', value: 'momo' },
            { label: 'Cash', value: 'cash' },
            { label: 'Other', value: 'other' },
          ],
        },
        { name: 'reference', type: 'text', admin: { description: 'Transfer or receipt reference.' } },
      ],
    },
    { name: 'notes', type: 'textarea' },
    {
      name: 'notifyAgent',
      type: 'checkbox',
      label: 'Email the agent a payout notice',
      defaultValue: true,
      admin: { position: 'sidebar' },
    },
  ],
}
