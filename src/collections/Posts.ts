import type { CollectionConfig } from 'payload'

import { isAdmin, publishedOrAdmin } from '@/lib/access'
import { revalidateHooks } from '@/lib/revalidate'
import { POST_CATEGORIES } from '@/lib/desk'
import { previewUrl } from '@/lib/preview'
import { slugField } from '@/lib/slug'

export { POST_CATEGORIES }

/** The Examiner's Desk: short exam tips, marking insights and tour & book news. */
export const Posts: CollectionConfig = {
  slug: 'posts',
  labels: { singular: 'Desk post', plural: "Examiner's Desk" },
  admin: {
    useAsTitle: 'title',
    group: 'Content',
    defaultColumns: ['title', 'category', 'publishedAt', '_status'],
    // Live Preview: the real article page, refreshed on every autosave.
    livePreview: { url: ({ data }) => previewUrl('posts', data?.id) },
    preview: (doc) => previewUrl('posts', doc?.id as string | number | undefined),
  },
  // Autosave keeps the Live Preview in step with what is being typed.
  versions: { drafts: { autosave: { interval: 800 } } },
  hooks: revalidateHooks,
  access: {
    read: publishedOrAdmin,
    create: isAdmin,
    update: isAdmin,
    delete: isAdmin,
  },
  defaultSort: '-publishedAt',
  fields: [
    { name: 'title', type: 'text', required: true },
    slugField('title'),
    {
      type: 'row',
      fields: [
        { name: 'category', type: 'select', options: [...POST_CATEGORIES], defaultValue: 'tip', required: true },
        {
          name: 'publishedAt',
          type: 'date',
          required: true,
          defaultValue: () => new Date().toISOString(),
          admin: { date: { pickerAppearance: 'dayOnly' } },
        },
      ],
    },
    {
      name: 'excerpt',
      type: 'textarea',
      required: true,
      maxLength: 280,
      admin: { description: 'Shown on cards and when shared. Short tips can be just this.' },
    },
    {
      name: 'readMinutes',
      type: 'number',
      label: 'Read time (minutes)',
      min: 1,
      admin: { description: 'Shown as "3 min read". Leave empty to estimate it from the text.' },
    },
    { name: 'cover', type: 'upload', relationTo: 'media' },
    { name: 'content', type: 'richText' },
  ],
}
