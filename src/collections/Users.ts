import type { CollectionConfig } from 'payload'

import { isAdmin } from '@/lib/access'
import { blockDemoLoginInProduction } from '@/lib/demo-accounts'

/** Admin-panel staff (Mr. Okoro and his team). Agents live in their own collection. */
export const Users: CollectionConfig = {
  slug: 'users',
  admin: {
    useAsTitle: 'email',
    group: 'Settings',
  },
  auth: true,
  access: {
    read: isAdmin,
    create: isAdmin,
    update: isAdmin,
    delete: isAdmin,
  },
  hooks: { beforeLogin: [blockDemoLoginInProduction] },
  fields: [{ name: 'name', type: 'text' }],
}
