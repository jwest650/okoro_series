import type { CollectionConfig } from 'payload'

import { anyone, isAdmin } from '@/lib/access'

/**
 * Public PDF previews ("read a sample chapter"). Unlike Ebook files these
 * are openly downloadable, so upload only the pages you are happy to give away.
 */
export const SampleFiles: CollectionConfig = {
  slug: 'sample-files',
  labels: { singular: 'Sample chapter', plural: 'Sample chapters' },
  admin: {
    group: 'Shop',
    description: 'PUBLIC free previews. Only upload pages you are happy for anyone to download.',
  },
  access: {
    read: anyone,
    create: isAdmin,
    update: isAdmin,
    delete: isAdmin,
  },
  fields: [{ name: 'label', type: 'text' }],
  upload: {
    staticDir: 'media/samples',
    mimeTypes: ['application/pdf'],
  },
}
