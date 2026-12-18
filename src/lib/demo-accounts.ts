import { APIError } from 'payload'

/**
 * Demo logins for local development only. Known, shared passwords, so they are
 * refused outright in production (see blockDemoLoginInProduction).
 */
export const DEMO_LOGIN_ENABLED = process.env.NODE_ENV !== 'production'

export const DEMO_ADMIN = { email: 'demo.admin@okoroseries.test', password: 'demo1234' }
export const DEMO_AGENT = { email: 'demo.agent@okoroseries.test', password: 'demo1234' }

const DEMO_EMAILS = new Set([DEMO_ADMIN.email, DEMO_AGENT.email])

/** beforeLogin hook: a demo account can never sign in on the live site. */
export function blockDemoLoginInProduction({ user }: { user?: { email?: string | null } }) {
  if (!DEMO_LOGIN_ENABLED && user?.email && DEMO_EMAILS.has(user.email.toLowerCase())) {
    throw new APIError('Demo accounts are disabled.', 403, undefined, true)
  }
}
