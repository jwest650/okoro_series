import type { CollectionConfig } from 'payload'

import { isAdmin } from '@/lib/access'

/** Requests to book a talk, submitted from the Talks page. */
export const BookingRequests: CollectionConfig = {
  slug: 'booking-requests',
  labels: { singular: 'Booking request', plural: 'Booking requests' },
  admin: {
    useAsTitle: 'organisation',
    group: 'Talks',
    defaultColumns: ['reference', 'organisation', 'country', 'package', 'examWindow', 'status', 'createdAt'],
  },
  access: {
    read: isAdmin,
    create: isAdmin, // public submissions go through a server action
    update: isAdmin,
    delete: isAdmin,
  },
  defaultSort: '-createdAt',
  fields: [
    {
      name: 'reference',
      type: 'text',
      unique: true,
      index: true,
      admin: { position: 'sidebar', readOnly: true, description: 'Given to the school on submission, e.g. OKR-2026-842' },
    },
    {
      name: 'status',
      type: 'select',
      defaultValue: 'new',
      options: [
        { label: 'New', value: 'new' },
        { label: 'Quote sent', value: 'quoted' },
        { label: 'Confirmed', value: 'confirmed' },
        { label: 'Completed', value: 'completed' },
        { label: 'Declined', value: 'declined' },
      ],
      admin: { position: 'sidebar' },
    },
    {
      type: 'row',
      fields: [
        { name: 'organisation', type: 'text', required: true, label: 'School / organisation' },
        { name: 'contactName', type: 'text', required: true, label: 'Contact person & role' },
      ],
    },
    {
      type: 'row',
      fields: [
        { name: 'email', type: 'email', required: true },
        { name: 'phone', type: 'text', required: true },
      ],
    },
    {
      type: 'row',
      fields: [
        { name: 'country', type: 'text', required: true, label: 'Country & city' },
        { name: 'city', type: 'text' },
      ],
    },
    { name: 'package', type: 'relationship', relationTo: 'talk-packages' },
    {
      type: 'row',
      fields: [
        { name: 'examWindow', type: 'text', label: 'Preferred date / exam window' },
        { name: 'preferredDate', type: 'date', admin: { date: { pickerAppearance: 'dayOnly' } } },
        { name: 'audienceSize', type: 'number' },
        {
          name: 'format',
          type: 'select',
          options: [
            { label: 'In person', value: 'in-person' },
            { label: 'Online', value: 'online' },
            { label: 'Not sure yet', value: 'unsure' },
          ],
        },
      ],
    },
    { name: 'message', type: 'textarea', label: 'Specific focus areas' },
    { name: 'adminNotes', type: 'textarea', admin: { position: 'sidebar' } },
  ],
}
