import type { MetadataRoute } from 'next'

import { getBooks, getPosts } from '@/lib/data'
import { siteUrl } from '@/lib/site'

// Rebuilt at most hourly, so new books and insights appear without a deploy.
export const revalidate = 3600

const PAGES: { path: string; priority: number; changeFrequency: MetadataRoute.Sitemap[number]['changeFrequency'] }[] = [
  { path: '/', priority: 1, changeFrequency: 'weekly' },
  { path: '/talks', priority: 0.9, changeFrequency: 'monthly' },
  { path: '/books', priority: 0.9, changeFrequency: 'weekly' },
  { path: '/ebooks', priority: 0.8, changeFrequency: 'weekly' },
  { path: '/insights', priority: 0.7, changeFrequency: 'weekly' },
  { path: '/agents', priority: 0.6, changeFrequency: 'monthly' },
  { path: '/about', priority: 0.6, changeFrequency: 'monthly' },
  { path: '/contact', priority: 0.5, changeFrequency: 'yearly' },
]

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [books, posts] = await Promise.all([getBooks(), getPosts(500)]).catch(() => [[], []] as const)
  return [
    ...PAGES.map((p) => ({ url: siteUrl(p.path), changeFrequency: p.changeFrequency, priority: p.priority })),
    ...books
      .filter((b) => b.slug)
      .map((b) => ({ url: siteUrl(`/books/${b.slug}`), lastModified: b.updatedAt, changeFrequency: 'monthly' as const, priority: 0.8 })),
    ...posts
      .filter((p) => p.slug)
      .map((p) => ({ url: siteUrl(`/insights/${p.slug}`), lastModified: p.updatedAt, changeFrequency: 'yearly' as const, priority: 0.6 })),
  ]
}
