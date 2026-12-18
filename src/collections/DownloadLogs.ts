import type { CollectionConfig } from 'payload'

import { isAdmin } from '@/lib/access'

/**
 * One row per e-book download attempt: successful downloads (which count
 * towards the order's limit), wrong email addresses and blocked attempts.
 * Written only by the download route; read-only in the admin.
 */
export const DownloadLogs: CollectionConfig = {
  slug: 'download-logs',
  labels: { singular: 'Download', plural: 'Download log' },
  admin: {
    group: 'Shop',
    useAsTitle: 'summary',
    defaultColumns: ['summary', 'outcome', 'country', 'createdAt'],
    description:
      'Every e-book download attempt. Several countries or many attempts on one order can mean its link was shared: revoke its links from the order.',
  },
  access: {
    read: isAdmin,
    create: () => false,
    update: () => false,
    delete: isAdmin,
  },
  timestamps: true,
  fields: [
    { name: 'summary', type: 'text', admin: { hidden: true } },
    {
      type: 'row',
      fields: [
        { name: 'order', type: 'relationship', relationTo: 'orders', required: true, index: true },
        { name: 'book', type: 'relationship', relationTo: 'books', index: true },
      ],
    },
    {
      type: 'row',
      fields: [
        {
          name: 'outcome',
          type: 'select',
          required: true,
          index: true,
          options: [
            { label: 'Downloaded', value: 'downloaded' },
            { label: 'Wrong email', value: 'wrong-email' },
            { label: 'Limit reached', value: 'limit' },
            { label: 'Locked (too many wrong emails)', value: 'locked' },
          ],
        },
        {
          name: 'format',
          type: 'select',
          options: [
            { label: 'PDF', value: 'pdf' },
            { label: 'EPUB', value: 'epub' },
          ],
        },
      ],
    },
    {
      type: 'row',
      fields: [
        { name: 'country', type: 'text', admin: { description: 'From the hosting provider, when it supplies one.' } },
        { name: 'ip', type: 'text', label: 'Network', admin: { description: 'Shortened for privacy (last part hidden).' } },
      ],
    },
    { name: 'userAgent', type: 'text', label: 'Browser' },
  ],
}
