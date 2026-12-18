import type { CollectionConfig } from 'payload'

import { anyone, isAdmin } from '@/lib/access'

/** Public images: book covers, photos, insight headers. */
export const Media: CollectionConfig = {
  slug: 'media',
  admin: { group: 'Content' },
  access: {
    read: anyone,
    create: isAdmin,
    update: isAdmin,
    delete: isAdmin,
  },
  fields: [
    {
      name: 'alt',
      type: 'text',
      required: true,
    },
  ],
  upload: {
    mimeTypes: ['image/*'],
    imageSizes: [
      { name: 'thumb', width: 400 },
      { name: 'card', width: 800 },
    ],
  },
}
