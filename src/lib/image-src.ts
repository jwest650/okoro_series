/**
 * Payload returns absolute media URLs (prefixed with NEXT_PUBLIC_SITE_URL).
 * next/image treats those as remote, so strip our own origin and serve them
 * as local paths, which `images.localPatterns` already allows.
 */
export function imageSrc(url: string): string {
  if (!url.startsWith('http')) return url
  try {
    const u = new URL(url)
    const own = process.env.NEXT_PUBLIC_SITE_URL ? new URL(process.env.NEXT_PUBLIC_SITE_URL).origin : null
    if (u.origin === own || u.hostname === 'localhost' || u.hostname === '127.0.0.1') {
      return u.pathname + u.search
    }
  } catch {}
  return url
}
