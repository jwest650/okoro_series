import type { CollectionConfig } from 'payload'

import { isAdmin } from '@/lib/access'
import { CURRENCY_ORDER } from '@/lib/currency'
import {
  orderDownloads,
  orderShareLinks,
  resendDownloadLinks,
  resetOrderDownloads,
  revokeOrderLinks,
} from '@/endpoints/order-delivery'
import { sendOrderPaidEmails } from '@/lib/fulfilment'

/**
 * Orders are only ever created by the checkout route (server-side, with
 * prices recalculated from the database). When an order's status becomes
 * "paid" — via a Stripe/Paystack webhook, or an admin marking an invoice as
 * paid — the hooks below record the agent's commission and email the buyer
 * their ebook download links.
 */
export const Orders: CollectionConfig = {
  slug: 'orders',
  admin: {
    useAsTitle: 'orderNumber',
    group: 'Shop',
    defaultColumns: ['orderNumber', 'buyer', 'total', 'currency', 'status', 'agent', 'createdAt'],
    description:
      'To confirm a WhatsApp, bank-transfer or invoice order, set Status to "Paid" and save. Ebook links are emailed automatically; use "Deliver e-books" in the sidebar to send them again.',
  },
  access: {
    read: isAdmin,
    create: isAdmin,
    update: isAdmin,
    delete: isAdmin,
  },
  endpoints: [resendDownloadLinks, orderShareLinks, orderDownloads, revokeOrderLinks, resetOrderDownloads],
  hooks: {
    // A download log must point at an order, so remove an order's logs with it
    // (otherwise deleting an order that was ever downloaded fails).
    beforeDelete: [
      async ({ id, req }) => {
        await req.payload.delete({
          collection: 'download-logs',
          where: { order: { equals: id } },
          overrideAccess: true,
          req,
        })
      },
    ],
    beforeChange: [
      ({ data, originalDoc }) => {
        const becamePaid = data.status === 'paid' && originalDoc?.status !== 'paid'
        if (becamePaid) {
          data.paidAt = data.paidAt ?? new Date().toISOString()
          const hasAgent = Boolean(data.agent ?? originalDoc?.agent)
          if (hasAgent && (data.commissionStatus ?? originalDoc?.commissionStatus) === 'none') {
            data.commissionStatus = 'owed'
          }
        }
        if (data.status === 'cancelled' || data.status === 'refunded') {
          if ((data.commissionStatus ?? originalDoc?.commissionStatus) === 'owed') {
            data.commissionStatus = 'void'
          }
        }
        return data
      },
    ],
    afterChange: [
      async ({ doc, previousDoc, req }) => {
        if (doc.status === 'paid' && previousDoc?.status !== 'paid') {
          try {
            await sendOrderPaidEmails(req.payload, doc)
          } catch (err) {
            req.payload.logger.error({ err, msg: `Failed to send emails for order ${doc.orderNumber}` })
          }
        }
        return doc
      },
    ],
  },
  fields: [
    {
      type: 'row',
      fields: [
        { name: 'orderNumber', type: 'text', required: true, unique: true, index: true },
        {
          name: 'status',
          type: 'select',
          required: true,
          defaultValue: 'pending',
          options: [
            { label: 'Awaiting payment', value: 'pending' },
            { label: 'Paid', value: 'paid' },
            { label: 'Dispatched / complete', value: 'fulfilled' },
            { label: 'Payment failed', value: 'failed' },
            { label: 'Cancelled', value: 'cancelled' },
            { label: 'Refunded', value: 'refunded' },
          ],
        },
      ],
    },
    {
      type: 'row',
      fields: [
        {
          name: 'paymentMethod',
          type: 'select',
          required: true,
          options: [
            { label: 'Paid online', value: 'online' },
            { label: 'Invoice / bank transfer', value: 'invoice' },
            { label: 'WhatsApp order (pay on confirmation)', value: 'whatsapp' },
          ],
        },
        {
          name: 'provider',
          type: 'select',
          options: [
            { label: 'Paystack', value: 'paystack' },
            { label: 'Stripe', value: 'stripe' },
            { label: 'Test mode', value: 'test' },
          ],
        },
        { name: 'providerReference', type: 'text', index: true },
      ],
    },
    {
      name: 'proforma',
      type: 'checkbox',
      label: 'Pro-forma requested',
      defaultValue: false,
      admin: {
        position: 'sidebar',
        description: 'Submitted from the order bag as a bulk order. The buyer can print a pro-forma invoice from their order page.',
      },
    },
    {
      name: 'customer',
      type: 'group',
      fields: [
        {
          type: 'row',
          fields: [
            { name: 'name', type: 'text', required: true },
            { name: 'email', type: 'email', required: true },
            { name: 'phone', type: 'text' },
          ],
        },
        {
          type: 'row',
          fields: [
            { name: 'organisation', type: 'text', label: 'School / organisation' },
            { name: 'country', type: 'text', required: true },
          ],
        },
        { name: 'address', type: 'textarea', label: 'Delivery address' },
        { name: 'notes', type: 'textarea' },
      ],
    },
    // Copy of the customer's name for the admin list view (group fields can't be list columns).
    { name: 'buyer', type: 'text', admin: { hidden: true } },
    {
      name: 'items',
      type: 'array',
      required: true,
      minRows: 1,
      fields: [
        {
          type: 'row',
          fields: [
            {
              name: 'book',
              type: 'relationship',
              relationTo: 'books',
              // Optional so a book can be deleted later: the line keeps its own title and prices.
              admin: { description: 'Empty if the book has since been deleted.' },
            },
            { name: 'title', type: 'text', required: true },
            {
              name: 'format',
              type: 'select',
              required: true,
              options: [
                { label: 'Print', value: 'print' },
                { label: 'Ebook', value: 'ebook' },
              ],
            },
          ],
        },
        {
          type: 'row',
          fields: [
            { name: 'quantity', type: 'number', required: true, min: 1 },
            { name: 'unitPrice', type: 'number', required: true },
            { name: 'discountPercent', type: 'number', defaultValue: 0 },
            { name: 'lineTotal', type: 'number', required: true },
          ],
        },
      ],
    },
    {
      type: 'row',
      fields: [
        {
          name: 'currency',
          type: 'select',
          required: true,
          options: CURRENCY_ORDER.map((c) => ({ label: c, value: c })),
        },
        { name: 'subtotal', type: 'number', required: true },
        { name: 'discountTotal', type: 'number', defaultValue: 0 },
        { name: 'total', type: 'number', required: true },
      ],
    },
    {
      type: 'collapsible',
      label: 'Agent commission',
      fields: [
        {
          type: 'row',
          fields: [
            { name: 'agent', type: 'relationship', relationTo: 'agents', index: true },
            { name: 'referralCode', type: 'text' },
          ],
        },
        {
          type: 'row',
          fields: [
            { name: 'commissionRate', type: 'number', admin: { description: 'Percent, fixed at time of order' } },
            { name: 'commissionAmount', type: 'number', defaultValue: 0 },
            {
              name: 'commissionStatus',
              type: 'select',
              defaultValue: 'none',
              options: [
                { label: 'No agent', value: 'none' },
                { label: 'Owed to agent', value: 'owed' },
                { label: 'Paid to agent', value: 'paid' },
                { label: 'Void', value: 'void' },
              ],
            },
          ],
        },
        {
          name: 'commissionPayout',
          type: 'relationship',
          relationTo: 'commission-payouts',
          admin: { readOnly: true, description: 'Set when the commission is paid from the Commissions page.' },
        },
      ],
    },
    { name: 'paidAt', type: 'date', admin: { position: 'sidebar', readOnly: true } },
    {
      name: 'deliveryTools',
      type: 'ui',
      admin: {
        position: 'sidebar',
        components: { Field: '/components/admin/OrderDeliveryTools#OrderDeliveryTools' },
      },
    },
    // The next three are set only by the "Deliver e-books" tools. Field access stops the admin
    // form (or the REST API) from overwriting them with stale values when the order is saved.
    {
      name: 'linksLastSentAt',
      type: 'date',
      label: 'Download links last emailed',
      access: { update: () => false },
      admin: { position: 'sidebar', readOnly: true, date: { pickerAppearance: 'dayAndTime' } },
    },
    {
      name: 'downloadVersion',
      type: 'number',
      defaultValue: 0,
      access: { update: () => false },
      admin: { hidden: true },
    },
    {
      name: 'downloadsResetAt',
      type: 'date',
      label: 'Download count last reset',
      access: { update: () => false },
      admin: { position: 'sidebar', readOnly: true, date: { pickerAppearance: 'dayAndTime' } },
    },
    { name: 'adminNotes', type: 'textarea', admin: { position: 'sidebar' } },
  ],
}
