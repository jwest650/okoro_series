import type { Payload } from 'payload'

import { DEMO_ADMIN, DEMO_AGENT } from '@/lib/demo-accounts'

/** Creates (or resets) the dev demo admin and demo agent with their known passwords. */
export async function ensureDemoLogins(payload: Payload, log: (m: string) => void) {
  const admins = await payload.find({ collection: 'users', where: { email: { equals: DEMO_ADMIN.email } }, limit: 1, depth: 0 })
  if (admins.docs[0]) await payload.update({ collection: 'users', id: admins.docs[0].id, data: { password: DEMO_ADMIN.password } })
  else await payload.create({ collection: 'users', data: { ...DEMO_ADMIN, name: 'Demo Admin' } })
  log(`Demo admin → ${DEMO_ADMIN.email} / ${DEMO_ADMIN.password}`)

  const agents = await payload.find({ collection: 'agents', where: { email: { equals: DEMO_AGENT.email } }, limit: 1, depth: 0 })
  if (agents.docs[0]) {
    await payload.update({ collection: 'agents', id: agents.docs[0].id, data: { password: DEMO_AGENT.password, status: 'approved' } })
  } else {
    await payload.create({
      collection: 'agents',
      data: {
        ...DEMO_AGENT,
        name: 'Demo Agent',
        country: 'Ghana',
        city: 'Accra',
        phone: '+000 000 000 000',
        organisation: 'Sample Secondary School',
        role: 'English teacher',
        status: 'approved',
        showInDirectory: false,
      },
    })
  }
  log(`Demo agent → ${DEMO_AGENT.email} / ${DEMO_AGENT.password}`)
}
