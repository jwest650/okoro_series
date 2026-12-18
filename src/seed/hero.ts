/** One-off: apply the hero copy from the content spec. Run: pnpm payload run src/seed/hero.ts */
import config from '@payload-config'
import { getPayload } from 'payload'

import { HERO_COPY, FLAGSHIP_BOOKS } from './content'

const payload = await getPayload({ config })

// Rename the two sample books that stand in for the flagship titles.
const ids: number[] = []
for (const fb of FLAGSHIP_BOOKS) {
  const res = await payload.find({
    collection: 'books',
    where: { or: [{ slug: { equals: fb.fromSlug } }, { slug: { equals: fb.slug } }] },
    limit: 1,
    depth: 0,
    draft: true,
  })
  const book = res.docs[0]
  if (!book) continue
  await payload.update({
    collection: 'books',
    id: book.id,
    data: { title: fb.title, subtitle: fb.subtitle, slug: fb.slug, featured: true, _status: 'published' },
  })
  ids.push(book.id)
  payload.logger.info(`[hero] Book → ${fb.title}`)
}

await payload.updateGlobal({ slug: 'site-settings', data: { ...HERO_COPY, heroBooks: ids } })
payload.logger.info('[hero] Hero copy applied')
process.exit(0)
