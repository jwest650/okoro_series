/**
 * One-off: replace the three sample talk packages with the session formats from
 * the booking-engine spec, matched by position (sortOrder), keeping their ids.
 *   pnpm payload run src/seed/talks.ts
 */
import config from '@payload-config'
import { getPayload } from 'payload'

import { TALK_PACKAGES, slugify } from './content'

const payload = await getPayload({ config })
const { docs } = await payload.find({ collection: 'talk-packages', sort: 'sortOrder', limit: 50, depth: 0 })

for (const [i, p] of TALK_PACKAGES.entries()) {
  const data = { ...p, slug: slugify(p.title), duration: p.duration ?? null, audience: null, outcomes: [] }
  const existing = docs[i]
  if (existing) {
    await payload.update({ collection: 'talk-packages', id: existing.id, data })
    payload.logger.info(`[talks] Updated #${existing.id} → ${p.title}`)
  } else {
    await payload.create({ collection: 'talk-packages', data })
    payload.logger.info(`[talks] Created → ${p.title}`)
  }
}
process.exit(0)
