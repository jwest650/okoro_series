import { RichText } from '@/components/RichText'
import { formatDate } from '@/components/ui'
import { deskTabFor, readMinutes } from '@/lib/desk'
import type { Post } from '@/payload-types'

import { DeskGrid, type DeskItem } from './DeskGrid'

export const DESK_COPY = {
  eyebrow: 'The Examiner’s Desk',
  heading: 'Short Insights, Marking Notes & Book Updates',
}

/** Server wrapper: renders each post body on the server and hands the cards to the client grid. */
export function DeskSection({ posts, tabs = true, limit }: { posts: Post[]; tabs?: boolean; limit?: number }) {
  const items: DeskItem[] = posts.slice(0, limit).map((post) => {
    const tab = deskTabFor(post.category)
    return {
      id: post.id,
      slug: post.slug ?? '',
      title: post.title,
      excerpt: post.excerpt,
      tab: tab.key,
      tabLabel: tab.label,
      tone: tab.tone,
      date: formatDate(post.publishedAt),
      dateTime: post.publishedAt,
      minutes: readMinutes(post),
      body: post.content ? <RichText data={post.content} className="reader-prose" /> : null,
    }
  })
  if (!items.length) return <p className="text-muted">New notes from the marking room are on the way.</p>
  return <DeskGrid items={items} tabs={tabs} />
}
