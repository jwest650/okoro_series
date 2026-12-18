import type { Access, FieldAccess } from 'payload'

/** True when the request comes from a logged-in admin-panel user (the `users` collection). */
export const isAdmin: Access = ({ req }) => req.user?.collection === 'users'

export const isAdminField: FieldAccess = ({ req }) => req.user?.collection === 'users'

export const anyone: Access = () => true

/** Published docs for the public, everything for admins. */
export const publishedOrAdmin: Access = ({ req }) => {
  if (req.user?.collection === 'users') return true
  return { _status: { equals: 'published' } }
}
