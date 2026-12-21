import type { GlobalConfig } from 'payload'

import { anyone, isAdmin } from '@/lib/access'
import { CHECKOUT_MODES } from '@/lib/checkout-mode'
import { revalidateGlobal } from '@/lib/revalidate'

/** Everything about the author and business that the team should be able to edit without a developer. */
export const SiteSettings: GlobalConfig = {
  slug: 'site-settings',
  label: 'Site settings',
  admin: { group: 'Settings' },
  access: { read: anyone, update: isAdmin },
  hooks: { afterChange: [revalidateGlobal] },
  fields: [
    {
      type: 'tabs',
      tabs: [
        {
          label: 'Author',
          fields: [
            { name: 'authorName', type: 'text', required: true, defaultValue: 'Mr. Okoro' },
            {
              name: 'authorTitle',
              type: 'text',
              defaultValue: 'English Examiner & Author of the Okoro Series',
            },
            { name: 'portrait', type: 'upload', relationTo: 'media' },
            {
              name: 'shortBio',
              type: 'textarea',
              admin: { description: 'Two or three sentences, used on the home page.' },
            },
            { name: 'bio', type: 'richText', admin: { description: 'Full biography for the About page.' } },
            {
              name: 'credentials',
              type: 'array',
              admin: { description: 'Short facts, e.g. "Senior examiner, WASSCE English Language"' },
              fields: [{ name: 'text', type: 'text', required: true }],
            },
            {
              name: 'examBodies',
              type: 'text',
              hasMany: true,
              admin: { description: 'Exam bodies he has examined for. Only list ones he can confirm.' },
            },
          ],
        },
        {
          label: 'Home page',
          fields: [
            {
              name: 'announcement',
              type: 'text',
              defaultValue:
                '2026/2027 Exam Season Bookings Now Open — Available for In-Person School Bootcamps & Virtual Masterclasses',
              admin: { description: 'Shown in the navy strip at the top of every page. Leave empty to hide the text.' },
            },
            {
              name: 'announcementLink',
              type: 'text',
              defaultValue: '/talks#book',
              admin: { description: 'Where the announcement links to, e.g. /talks#book' },
            },
            { name: 'heroEyebrow', type: 'text', defaultValue: 'Experienced English examiner' },
            {
              name: 'heroHeadline',
              type: 'text',
              defaultValue: 'Learn how the examiner marks — before the exam.',
            },
            {
              name: 'heroSubheadline',
              type: 'textarea',
              defaultValue:
                'Pre-exam talks for schools, and the Okoro Series of English books and past questions — written from years inside the marking room.',
            },
            {
              type: 'row',
              fields: [
                { name: 'heroPrimaryCta', type: 'text', defaultValue: 'Book Pre-Final Exam Talk' },
                { name: 'heroSecondaryCta', type: 'text', defaultValue: 'Order Books in Bulk' },
              ],
            },
            {
              name: 'heroBooks',
              type: 'relationship',
              relationTo: 'books',
              hasMany: true,
              maxRows: 2,
              admin: { description: 'The two flagship books shown as 3D mockups in the hero. Defaults to the first two featured books.' },
            },
            {
              name: 'heroCredentials',
              type: 'array',
              maxRows: 3,
              labels: { singular: 'Credential', plural: 'Credentials' },
              admin: { description: 'Short lines on the floating credential card in the hero, e.g. "15+ Years Senior Examiner".' },
              fields: [{ name: 'text', type: 'text', required: true }],
            },
            {
              name: 'stats',
              type: 'array',
              maxRows: 4,
              label: 'Credibility strip (bottom of hero)',
              fields: [
                {
                  type: 'row',
                  fields: [
                    { name: 'value', type: 'text', required: true },
                    { name: 'label', type: 'text', required: true },
                  ],
                },
              ],
            },
            {
              name: 'testimonials',
              type: 'array',
              fields: [
                { name: 'quote', type: 'textarea', required: true },
                {
                  type: 'row',
                  fields: [
                    { name: 'name', type: 'text', required: true },
                    { name: 'role', type: 'text' },
                  ],
                },
              ],
            },
          ],
        },
        {
          label: 'Shop & agents',
          fields: [
            {
              name: 'defaultBulkTiers',
              type: 'array',
              label: 'Bulk discount tiers (print)',
              admin: {
                description:
                  'Chosen from the TOTAL printed copies in an order bag, and shown in the bookshop banner. E.g. 20 → 10%, 50 → 20%, 100 → 30%.',
              },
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
            {
              name: 'exchangeRates',
              type: 'group',
              label: 'Exchange rates (per 1 US dollar)',
              admin: {
                description:
                  'Cedi, dalasi and leone prices are calculated from each book’s USD price using these rates (rounded up). Update them when rates move. Leave a rate empty to hide that currency’s prices.',
              },
              fields: [
                {
                  type: 'row',
                  fields: [
                    { name: 'ghs', type: 'number', label: 'GHS per $1', min: 0 },
                    { name: 'gmd', type: 'number', label: 'GMD per $1', min: 0 },
                    { name: 'sle', type: 'number', label: 'SLE per $1', min: 0 },
                    {
                      name: 'ngn',
                      type: 'number',
                      label: 'NGN per $1',
                      min: 0,
                      admin: { description: 'Only used for books with no Naira price.' },
                    },
                  ],
                },
              ],
            },
            {
              name: 'defaultCommissionRate',
              type: 'number',
              defaultValue: 10,
              min: 0,
              max: 50,
              admin: { hidden: true, description: 'No longer used: agent commission now follows the tiers in src/lib/commission.ts.' },
            },
            {
              name: 'checkoutMode',
              label: 'How customers complete orders',
              type: 'select',
              defaultValue: 'whatsapp',
              options: [...CHECKOUT_MODES],
              admin: {
                description:
                  'WhatsApp: no online payment. Orders are saved, then the customer sends them to the WhatsApp number above and you confirm delivery and payment there. When payment arrives, set the order to “Paid” (e-book buyers then get their download email).',
              },
            },
            {
              name: 'deliveryNote',
              type: 'textarea',
              defaultValue:
                'Delivery of printed books is arranged after you order. We will confirm the delivery cost and timeline by email or WhatsApp. In countries with an agent, your agent may deliver.',
            },
            {
              name: 'bankDetails',
              type: 'textarea',
              admin: { description: 'Shown to customers who choose invoice / bank transfer.' },
            },
            {
              name: 'ebookLinkDays',
              type: 'number',
              defaultValue: 7,
              min: 1,
              admin: { description: 'How many days ebook download links stay valid.' },
            },
            {
              name: 'downloadLimit',
              type: 'number',
              defaultValue: 5,
              min: 0,
              admin: {
                description:
                  'Downloads allowed per e-book on each order (PDF and EPUB together). 0 = no limit. Admins can reset an order\'s count.',
              },
            },
            {
              name: 'stampEbooks',
              type: 'checkbox',
              label: 'Stamp buyer details on PDF e-books',
              defaultValue: true,
              admin: {
                description:
                  'Prints "Licensed to <name> (<email>) - Order <number>" at the foot of every page of each buyer\'s PDF, so shared copies can be traced. Turn off to send the PDF exactly as uploaded. Password-protected PDFs are always sent unstamped. EPUBs are never stamped.',
              },
            },
            {
              name: 'ebookTags',
              type: 'array',
              label: 'Included with every ebook',
              admin: {
                description:
                  'Shown once above the library on the E-Books page. Only list what every ebook really includes.',
              },
              fields: [{ name: 'text', type: 'text', required: true }],
            },
          ],
        },
        {
          label: 'Contact',
          fields: [
            {
              type: 'row',
              fields: [
                { name: 'email', type: 'email' },
                { name: 'phone', type: 'text' },
                {
                  name: 'whatsapp',
                  type: 'text',
                  admin: { description: 'International format, digits only, e.g. 2348012345678' },
                },
              ],
            },
            {
              name: 'notificationEmail',
              type: 'email',
              admin: { description: 'Where new orders, bookings and agent applications are sent.' },
            },
            {
              name: 'socials',
              type: 'array',
              fields: [
                {
                  type: 'row',
                  fields: [
                    {
                      name: 'platform',
                      type: 'select',
                      required: true,
                      options: ['Facebook', 'Instagram', 'X', 'YouTube', 'TikTok', 'LinkedIn'],
                    },
                    { name: 'url', type: 'text', required: true },
                  ],
                },
              ],
            },
          ],
        },
      ],
    },
  ],
}
