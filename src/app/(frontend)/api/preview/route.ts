import { draftMode } from 'next/headers'
import { redirect } from 'next/navigation'
import type { NextRequest } from 'next/server'

import { getPayloadClient } from '@/lib/data'
import { PREVIEW_COLLECTIONS, type PreviewCollection } from '@/lib/preview'

/** Opens a draft in preview mode. Admins only. */
export async function GET(req: NextRequest) {
  const payload = await getPayloadClient()
  const { user } = await payload.auth({ headers: req.headers })
  if (!user || user.collection !== 'users') {
    return new Response('Sign in to the admin panel to preview drafts.', { status: 401 })
  }

  const collection = req.nextUrl.searchParams.get('collection') as PreviewCollection
  const id = req.nextUrl.searchParams.get('id')
  if (!(collection in PREVIEW_COLLECTIONS)) return new Response('Unknown collection.', { status: 400 })
  if (!id) {
    return new Response(
      '<p style="font:16px system-ui;padding:2rem;color:#555">Start typing: the preview appears after the first autosave.</p>',
      { headers: { 'content-type': 'text/html; charset=utf-8' } },
    )
  }

  const doc = await payload
    .findByID({ collection, id, draft: true, depth: 0, user, overrideAccess: false })
    .catch(() => null)
  if (!doc?.slug) return new Response('Not found.', { status: 404 })

  ;(await draftMode()).enable()
  redirect(PREVIEW_COLLECTIONS[collection](doc.slug))
}
