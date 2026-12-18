/** One-off: load the Examiner's Desk starter posts. Run: pnpm payload run src/seed/desk.ts */
import config from '@payload-config'
import { getPayload } from 'payload'

import { applyDeskPosts, unpublishSamplePosts } from './desk-posts'

const payload = await getPayload({ config })
const log = (m: string) => payload.logger.info(`[desk] ${m}`)
await applyDeskPosts(payload, log)
await unpublishSamplePosts(payload, log)
process.exit(0)
