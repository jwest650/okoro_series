/**
 * Draft previews. The admin's Live Preview loads /api/preview, which checks the
 * admin is signed in, turns on Next.js draft mode and opens the real page.
 */
export const PREVIEW_COLLECTIONS = { posts: (slug: string) => `/insights/${slug}` } as const
export type PreviewCollection = keyof typeof PREVIEW_COLLECTIONS

export function previewUrl(collection: PreviewCollection, id: string | number | null | undefined): string {
  const base = (process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000').replace(/\/$/, '')
  return `${base}/api/preview?collection=${collection}&id=${id ?? ''}`
}
