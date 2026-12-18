/** One-off: create/reset the dev demo logins. Run: pnpm payload run src/seed/demo.ts */
import config from '@payload-config'
import { getPayload } from 'payload'

import { DEMO_LOGIN_ENABLED } from '@/lib/demo-accounts'

import { ensureDemoLogins } from './demo-logins'

if (!DEMO_LOGIN_ENABLED) {
  console.error('Refusing to create demo logins in production.')
  process.exit(1)
}
const payload = await getPayload({ config })
await ensureDemoLogins(payload, (m) => payload.logger.info(`[demo] ${m}`))
process.exit(0)
