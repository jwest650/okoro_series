import type { CollectionConfig } from 'payload'

import { isAdmin } from '@/lib/access'

/**
 * Private PDF files for ebooks. Never publicly readable: buyers receive a
 * signed, expiring link that streams a copy stamped with their details
 * (see src/app/(frontend)/api/download/route.ts).
 */
export const EbookFiles: CollectionConfig = {
  slug: 'ebook-files',
  labels: { singular: 'Ebook file', plural: 'Ebook files' },
  admin: {
    group: 'Shop',
    description: 'Private ebook files (PDF or EPUB). Buyers never see these directly: PDFs are stamped with their details, EPUBs are served through a signed link.',
  },
  access: {
    read: isAdmin,
    create: isAdmin,
    update: isAdmin,
    delete: isAdmin,
  },
  fields: [{ name: 'label', type: 'text', admin: { description: 'Internal note, e.g. "2026 edition v2"' } }],
  upload: {
    staticDir: 'private/ebooks',
    mimeTypes: ['application/pdf', 'application/epub+zip'],
  },
}
