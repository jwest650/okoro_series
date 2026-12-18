import 'server-only'

import { cookies } from 'next/headers'

import type { Agent } from '@/payload-types'

import { getPayloadClient } from './data'

/**
 * Agents keep their session in their own cookie. Payload's own cookie
 * (`payload-token`) belongs to the admin: if an agent session used it, signing
 * in as an agent would replace an admin's session in the same browser and the
 * admin would show "Unauthorized".
 */
export const AGENT_COOKIE = 'okoro-agent-token'

/** The logged-in agent for this request, or null. */
export async function getCurrentAgent(): Promise<Agent | null> {
  const token = (await cookies()).get(AGENT_COOKIE)?.value
  if (!token) return null
  const payload = await getPayloadClient()
  const { user } = await payload.auth({ headers: new Headers({ Authorization: `JWT ${token}` }) })
  if (!user || user.collection !== 'agents') return null
  const agent = user as Agent
  return agent.status === 'approved' ? agent : null
}

/** Starts an agent session (call from a server action or route handler). */
export async function setAgentSession(token: string, expires?: Date): Promise<void> {
  ;(await cookies()).set(AGENT_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
    ...(expires ? { expires } : { maxAge: 60 * 60 * 24 * 7 }),
  })
}

/**
 * Ends the agent session. Also removes an older agent session stored in
 * Payload's cookie (from before agents had their own), but never an admin's.
 */
export async function clearAgentSession(): Promise<void> {
  const jar = await cookies()
  jar.delete(AGENT_COOKIE)
  const payload = await getPayloadClient()
  const shared = `${payload.config.cookiePrefix}-token`
  const legacy = jar.get(shared)?.value
  if (legacy) {
    const { user } = await payload
      .auth({ headers: new Headers({ Authorization: `JWT ${legacy}` }) })
      .catch(() => ({ user: null }))
    // An agent's token, or one that no longer works: safe to remove. An admin's stays.
    if (!user || user.collection === 'agents') jar.delete(shared)
  }
}
