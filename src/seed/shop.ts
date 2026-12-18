/** One-off: apply the bookshop spec to an existing database. Run: pnpm payload run src/seed/shop.ts */
import config from '@payload-config'
import { getPayload } from 'payload'

import { applyShopCatalog } from './shop-catalog'

const payload = await getPayload({ config })
await applyShopCatalog(payload, (m) => payload.logger.info(`[shop] ${m}`))
process.exit(0)
