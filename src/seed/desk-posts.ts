import type { Payload } from 'payload'

import { DESK_POSTS } from './content'
import { excerptToLexical } from './shop-catalog'

/** Creates or updates the Examiner's Desk starter posts (matched by slug). Safe to re-run. */
export async function applyDeskPosts(payload: Payload, log: (m: string) => void) {
  for (const { body, ...post } of DESK_POSTS) {
    const data = { ...post, content: excerptToLexical(body), _status: 'published' as const }
    const existing = await payload.find({ collection: 'posts', where: { slug: { equals: post.slug } }, limit: 1, depth: 0, draft: true })
    if (existing.docs[0]) await payload.update({ collection: 'posts', id: existing.docs[0].id, data })
    else await payload.create({ collection: 'posts', data })
    log(`Desk post: ${post.title}`)
  }
}

/** Moves any other published post whose excerpt starts with "SAMPLE" back to draft. */
export async function unpublishSamplePosts(payload: Payload, log: (m: string) => void) {
  const keep = new Set(DESK_POSTS.map((p) => p.slug))
  const res = await payload.find({ collection: 'posts', where: { _status: { equals: 'published' } }, limit: 100, depth: 0 })
  for (const p of res.docs) {
    if (keep.has(p.slug ?? '') || !p.excerpt.startsWith('SAMPLE')) continue
    await payload.update({ collection: 'posts', id: p.id, data: { _status: 'draft' } })
    log(`Unpublished sample post: ${p.title}`)
  }
}
