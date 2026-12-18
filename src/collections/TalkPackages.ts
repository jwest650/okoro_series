import type { CollectionConfig } from 'payload'

import { anyone, isAdmin } from '@/lib/access'
import { revalidateHooks } from '@/lib/revalidate'
import { slugField } from '@/lib/slug'

/** The talks and lectures schools can book, sold as named packages. */
export const TalkPackages: CollectionConfig = {
  slug: 'talk-packages',
  labels: { singular: 'Talk package', plural: 'Talk packages' },
  admin: {
    useAsTitle: 'title',
    group: 'Talks',
    defaultColumns: ['title', 'duration', 'format', 'sortOrder'],
  },
  access: {
    read: anyone,
    create: isAdmin,
    update: isAdmin,
    delete: isAdmin,
  },
  defaultSort: 'sortOrder',
  hooks: revalidateHooks,
  fields: [
    {
      name: 'tag',
      type: 'text',
      admin: { description: 'Small label above the title, e.g. "Most Popular for Final-Year Candidates"' },
    },
    { name: 'title', type: 'text', required: true },
    slugField('title'),
    { name: 'summary', type: 'textarea', required: true },
    {
      type: 'row',
      fields: [
        { name: 'duration', type: 'text', admin: { placeholder: '2 hours' } },
        { name: 'audience', type: 'text', admin: { placeholder: 'Final-year students, up to 300' } },
      ],
    },
    {
      name: 'format',
      type: 'select',
      defaultValue: 'both',
      options: [
        { label: 'In person', value: 'in-person' },
        { label: 'Online', value: 'online' },
        { label: 'In person or online', value: 'both' },
      ],
    },
    {
      name: 'outcomes',
      type: 'array',
      label: 'What students / teachers take away',
      fields: [{ name: 'text', type: 'text', required: true }],
    },
    {
      name: 'priceNote',
      type: 'text',
      admin: { description: 'Optional, e.g. "From ₦250,000" or "Quote on request". Leave empty to hide.' },
    },
    { name: 'highlighted', type: 'checkbox', defaultValue: false, admin: { description: 'Featured card (highlighted border)' } },
    { name: 'sortOrder', type: 'number', defaultValue: 100 },
  ],
}
