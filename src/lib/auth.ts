import 'server-only'

import { headers } from 'next/headers'

import type { Agent } from '@/payload-types'

import { getPayloadClient } from './data'

/** The logged-in agent for this request, or null. */
export async function getCurrentAgent(): Promise<Agent | null> {
  const payload = await getPayloadClient()
  const { user } = await payload.auth({ headers: await headers() })
  if (!user || user.collection !== 'agents') return null
  const agent = user as Agent
  return agent.status === 'approved' ? agent : null
}
