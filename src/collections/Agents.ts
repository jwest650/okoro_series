import crypto from 'crypto'
import { APIError, type Access, type CollectionConfig } from 'payload'

import { isAdmin, isAdminField } from '@/lib/access'
import { COMMISSION_TIERS } from '@/lib/commission'
import { blockDemoLoginInProduction } from '@/lib/demo-accounts'
import { sendAgentWelcome } from '@/lib/agent-emails'
import { revalidateHooks } from '@/lib/revalidate'

const adminOrSelf: Access = ({ req }) => {
  if (req.user?.collection === 'users') return true
  if (req.user?.collection === 'agents') return { id: { equals: req.user.id } }
  return false
}

function generateReferralCode(name: string): string {
  const prefix = (name || 'AGT').replace(/[^a-zA-Z]/g, '').slice(0, 3).toUpperCase().padEnd(3, 'X')
  // Unambiguous alphabet: no 0/O, 1/I/L.
  const alphabet = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'
  const bytes = crypto.randomBytes(4)
  const suffix = Array.from(bytes, (b) => alphabet[b % alphabet.length]).join('')
  return `${prefix}${suffix}`
}

/**
 * Country agents: teachers who sell the books in their country for a
 * commission. They apply through the website (status "pending"), an admin
 * approves them, and they can then log in to their dashboard.
 */
export const Agents: CollectionConfig = {
  slug: 'agents',
  admin: {
    useAsTitle: 'name',
    group: 'Agents',
    defaultColumns: ['name', 'country', 'status', 'referralCode', 'createdAt'],
    description:
      'Approve an application by setting Status to "Approved" — a referral code is created automatically.',
  },
  auth: {
    tokenExpiration: 60 * 60 * 24 * 7,
    maxLoginAttempts: 8,
    lockTime: 15 * 60 * 1000,
  },
  access: {
    read: adminOrSelf,
    create: isAdmin,
    update: adminOrSelf,
    delete: isAdmin,
    admin: () => false,
  },
  hooks: {
    ...revalidateHooks,
    beforeLogin: [
      blockDemoLoginInProduction,
      ({ user }) => {
        if (user?.status !== 'approved') {
          throw new APIError(
            user?.status === 'pending'
              ? 'Your application is still being reviewed. We will email you once it is approved.'
              : 'This agent account is not active. Please contact us.',
            403,
            undefined,
            true,
          )
        }
      },
    ],
    afterChange: [
      ...(revalidateHooks.afterChange ?? []),
      async ({ doc, previousDoc, operation, req }) => {
        // Newly approved: email a link to set a password for the dashboard.
        if (doc.status === 'approved' && (operation === 'create' || previousDoc?.status !== 'approved')) {
          await sendAgentWelcome(req.payload, doc, req)
        }
        return doc
      },
    ],
    beforeChange: [
      ({ data, originalDoc }) => {
        const status = data.status ?? originalDoc?.status
        const code = data.referralCode ?? originalDoc?.referralCode
        if (status === 'approved' && !code) {
          data.referralCode = generateReferralCode(data.name ?? originalDoc?.name)
        }
        if (typeof data.referralCode === 'string') {
          data.referralCode = data.referralCode.trim().toUpperCase()
        }
        return data
      },
    ],
  },
  fields: [
    { name: 'name', type: 'text', required: true },
    {
      type: 'row',
      fields: [
        { name: 'country', type: 'text', required: true },
        { name: 'city', type: 'text' },
      ],
    },
    {
      type: 'row',
      fields: [
        { name: 'phone', type: 'text', required: true },
        { name: 'whatsapp', type: 'text' },
      ],
    },
    {
      type: 'row',
      fields: [
        { name: 'organisation', type: 'text', label: 'School / organisation' },
        { name: 'role', type: 'text', label: 'Current role', admin: { placeholder: 'English teacher' } },
      ],
    },
    {
      type: 'row',
      fields: [
        {
          name: 'networkReach',
          type: 'select',
          label: 'Estimated school network reach',
          options: [
            { label: '1–5 schools', value: '1-5' },
            { label: '6–15 schools', value: '6-15' },
            { label: '16+ schools / district-wide', value: '16+' },
          ],
        },
        { name: 'yearsTeaching', type: 'number', min: 0 },
      ],
    },
    { name: 'credentials', type: 'text', label: 'Teaching credentials' },
    {
      name: 'motivation',
      type: 'textarea',
      label: 'Distribution plan',
    },
    {
      name: 'status',
      type: 'select',
      required: true,
      defaultValue: 'pending',
      access: { update: isAdminField },
      options: [
        { label: 'Pending review', value: 'pending' },
        { label: 'Approved', value: 'approved' },
        { label: 'Rejected', value: 'rejected' },
        { label: 'Suspended', value: 'suspended' },
      ],
      admin: { position: 'sidebar' },
    },
    {
      name: 'referralCode',
      type: 'text',
      unique: true,
      index: true,
      access: { update: isAdminField },
      admin: { position: 'sidebar', description: 'Created automatically on approval.' },
    },
    {
      name: 'commissionTier',
      type: 'select',
      defaultValue: 'standard',
      access: { update: isAdminField },
      options: COMMISSION_TIERS.map((t) => ({ label: `${t.name} (${t.rate}%)`, value: t.key })),
      admin: {
        position: 'sidebar',
        description:
          'The agent’s minimum rate. Each order also earns the rate its size reaches (50+ copies 20%, 150+ copies 25%). Promote to Country Lead when they sell 150+ copies a month.',
      },
    },
    {
      name: 'commissionRate',
      type: 'number',
      min: 0,
      max: 50,
      label: 'Fixed commission rate (override)',
      access: { update: isAdminField },
      admin: {
        position: 'sidebar',
        description: 'Percent. Only set this for a special agreement: it replaces the tiers for this agent.',
      },
    },
    {
      name: 'showInDirectory',
      type: 'checkbox',
      defaultValue: true,
      admin: { position: 'sidebar', description: 'List on the public "Find an agent" page.' },
    },
    {
      name: 'payoutDetails',
      type: 'textarea',
      admin: { description: 'Bank or mobile-money details for commission payouts. Private.' },
    },
    {
      name: 'adminNotes',
      type: 'textarea',
      access: { read: isAdminField, update: isAdminField },
    },
  ],
}
