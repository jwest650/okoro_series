import { redirect } from 'next/navigation'

import { clearAgentSession } from '@/lib/auth'

export const dynamic = 'force-dynamic'

/**
 * /agents/logout: ends an agent session from any page, including one left in
 * the admin's cookie by an older version of the site (which made the admin show
 * "Unauthorized"). An admin's own session is never touched.
 */
export async function GET() {
  await clearAgentSession()
  redirect('/agents/login')
}
