import 'server-only'

import config from '@payload-config'
import { getPayload } from 'payload'
import { cache } from 'react'

export const getPayloadClient = cache(async () => getPayload({ config }))

export const getSettings = cache(async () => {
  const payload = await getPayloadClient()
  return payload.findGlobal({ slug: 'site-settings', depth: 1 })
})

export const getBooks = cache(async () => {
  const payload = await getPayloadClient()
  const res = await payload.find({
    collection: 'books',
    where: { _status: { equals: 'published' } },
    sort: 'sortOrder',
    limit: 100,
    depth: 1,
  })
  return res.docs
})

export const getBookBySlug = cache(async (slug: string) => {
  const payload = await getPayloadClient()
  const res = await payload.find({
    collection: 'books',
    where: { and: [{ slug: { equals: slug } }, { _status: { equals: 'published' } }] },
    limit: 1,
    depth: 1,
  })
  return res.docs[0] ?? null
})

export const getTalkPackages = cache(async () => {
  const payload = await getPayloadClient()
  const res = await payload.find({ collection: 'talk-packages', sort: 'sortOrder', limit: 50 })
  return res.docs
})

export const getPosts = cache(async (limit = 30) => {
  const payload = await getPayloadClient()
  const res = await payload.find({
    collection: 'posts',
    where: { _status: { equals: 'published' } },
    sort: '-publishedAt',
    limit,
    depth: 1,
  })
  return res.docs
})

export const getPostBySlug = cache(async (slug: string) => {
  const payload = await getPayloadClient()
  const res = await payload.find({
    collection: 'posts',
    where: { and: [{ slug: { equals: slug } }, { _status: { equals: 'published' } }] },
    limit: 1,
    depth: 1,
  })
  return res.docs[0] ?? null
})

/**
 * The latest draft of a post, for an admin in preview mode. Anyone else gets
 * the published version.
 */
export async function getPostPreview(slug: string) {
  const { headers } = await import('next/headers')
  const payload = await getPayloadClient()
  const { user } = await payload.auth({ headers: await headers() })
  if (!user || user.collection !== 'users') return getPostBySlug(slug)
  const res = await payload.find({
    collection: 'posts',
    where: { slug: { equals: slug } },
    draft: true,
    limit: 1,
    depth: 1,
    user,
    overrideAccess: false,
  })
  return res.docs[0] ?? null
}

export const getDirectoryAgents = cache(async () => {
  const payload = await getPayloadClient()
  const res = await payload.find({
    collection: 'agents',
    where: { and: [{ status: { equals: 'approved' } }, { showInDirectory: { equals: true } }] },
    sort: 'country',
    limit: 500,
    overrideAccess: true,
    select: { name: true, country: true, city: true, organisation: true, whatsapp: true, phone: true },
  })
  return res.docs
})
