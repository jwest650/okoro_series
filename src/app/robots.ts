import type { MetadataRoute } from 'next'

import { siteUrl } from '@/lib/site'

export default function robots(): MetadataRoute.Robots {
  // Keep non-production deployments (previews, staging) out of search results.
  const live = process.env.NODE_ENV === 'production' && !siteUrl().includes('localhost')
  return {
    rules: live
      ? {
          userAgent: '*',
          allow: '/',
          disallow: ['/admin', '/api/', '/cart', '/order/', '/agents/dashboard', '/agents/login', '/agents/set-password'],
        }
      : { userAgent: '*', disallow: '/' },
    sitemap: siteUrl('/sitemap.xml'),
  }
}
