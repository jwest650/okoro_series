import type { CollectionConfig } from 'payload'

import { isAdmin, publishedOrAdmin } from '@/lib/access'
import { BOOK_CATEGORIES, BOOK_LEVELS, DEFAULT_BULK_PRESET } from '@/lib/catalog'
import { revalidateHooks } from '@/lib/revalidate'
import { slugField } from '@/lib/slug'

export { BOOK_LEVELS as LEVELS }

export const Books: CollectionConfig = {
  slug: 'books',
  admin: {
    useAsTitle: 'title',
    group: 'Shop',
    defaultColumns: ['title', 'category', 'level', 'printAvailable', 'ebookAvailable', '_status'],
  },
  versions: { drafts: true },
  hooks: revalidateHooks,
  access: {
    read: publishedOrAdmin,
    create: isAdmin,
    update: isAdmin,
    delete: isAdmin,
  },
  defaultSort: 'sortOrder',
  fields: [
    { name: 'title', type: 'text', required: true },
    slugField('title'),
    { name: 'subtitle', type: 'text' },
    {
      type: 'row',
      fields: [
        {
          name: 'category',
          type: 'select',
          options: [...BOOK_CATEGORIES],
          admin: { description: 'Bookshop filter tab. Leave empty to show under "All Publications" only.' },
        },
        {
          name: 'badge',
          type: 'text',
          admin: { description: 'Short label above the title on the book page, e.g. "Bestseller • Senior Secondary"' },
        },
      ],
    },
    {
      type: 'row',
      fields: [
        { name: 'level', type: 'select', options: [...BOOK_LEVELS], required: true },
        {
          name: 'exams',
          type: 'text',
          hasMany: true,
          admin: { description: 'Exams this book prepares for, e.g. WASSCE, NECO, IGCSE. Shown as the exam badge on the card.' },
        },
      ],
    },
    { name: 'cover', type: 'upload', relationTo: 'media' },
    {
      name: 'coverColor',
      type: 'select',
      defaultValue: 'ink',
      admin: { description: 'Used for the drawn cover when no cover image is uploaded' },
      options: [
        { label: 'Ink blue', value: 'ink' },
        { label: 'Oxblood', value: 'oxblood' },
        { label: 'Forest', value: 'forest' },
        { label: 'Amber', value: 'amber' },
      ],
    },
    { name: 'summary', type: 'textarea', required: true, admin: { description: 'One or two sentences for cards' } },
    { name: 'description', type: 'richText' },
    {
      name: 'highlights',
      type: 'array',
      labels: { singular: 'Highlight', plural: 'Highlights' },
      fields: [{ name: 'text', type: 'text', required: true }],
    },
    {
      name: 'excerpt',
      type: 'richText',
      label: 'Free excerpt (sample reader)',
      admin: {
        description:
          'A short excerpt or marking rubric from the book, shown in the "Read Free Excerpt" reader on the ebook library. If empty, the sample chapter PDF is shown instead.',
      },
    },
    {
      name: 'sampleChapter',
      type: 'upload',
      relationTo: 'sample-files',
      admin: { description: 'Optional free preview (public PDF), shown as "Read a free sample" for print and ebook.' },
    },
    {
      type: 'row',
      fields: [
        { name: 'pages', type: 'number' },
        { name: 'isbn', type: 'text', label: 'ISBN' },
        { name: 'edition', type: 'text' },
      ],
    },
    {
      type: 'collapsible',
      label: 'Print edition',
      fields: [
        { name: 'printAvailable', type: 'checkbox', defaultValue: true },
        {
          type: 'row',
          fields: [
            { name: 'printPriceNGN', type: 'number', label: 'Price (₦)', min: 0 },
            {
              name: 'printPriceUSD',
              type: 'number',
              label: 'Price ($)',
              min: 0,
              admin: { description: 'Set ₦, $ or both. Other currencies (GH₵, D, Le) are worked out from these with the Site settings rates.' },
            },
          ],
        },
        {
          name: 'bulkPreset',
          type: 'number',
          label: 'Default quantity on the shop card',
          defaultValue: DEFAULT_BULK_PRESET,
          min: 1,
        },
        {
          // No longer used: bulk discounts now come from Site settings and the
          // total copies in the order bag. Kept so existing data isn't dropped.
          name: 'bulkTiers',
          type: 'array',
          label: 'Bulk discount tiers',
          admin: { hidden: true },
          fields: [
            {
              type: 'row',
              fields: [
                { name: 'minQuantity', type: 'number', required: true, min: 2 },
                { name: 'discountPercent', type: 'number', required: true, min: 0, max: 90 },
              ],
            },
          ],
        },
      ],
    },
    {
      type: 'collapsible',
      label: 'Ebook edition',
      fields: [
        { name: 'ebookAvailable', type: 'checkbox', defaultValue: false },
        {
          type: 'row',
          fields: [
            { name: 'ebookPriceNGN', type: 'number', label: 'Price (₦)', min: 0 },
            {
              name: 'ebookPriceUSD',
              type: 'number',
              label: 'Price ($)',
              min: 0,
              admin: { description: 'Set ₦, $ or both. Other currencies (GH₵, D, Le) are worked out from these with the Site settings rates.' },
            },
          ],
        },
        {
          name: 'ebookFile',
          type: 'upload',
          relationTo: 'ebook-files',
          admin: { description: 'The PDF buyers receive (stamped with their name and email).' },
        },
        {
          name: 'epubFile',
          type: 'upload',
          relationTo: 'ebook-files',
          label: 'EPUB file (optional)',
          admin: { description: 'Upload an .epub to offer it alongside the PDF. Cards then show "Instant PDF + EPUB".' },
        },
      ],
    },
    {
      type: 'row',
      fields: [
        { name: 'featured', type: 'checkbox', defaultValue: false },
        { name: 'sortOrder', type: 'number', defaultValue: 100 },
      ],
    },
  ],
}
