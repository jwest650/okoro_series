/**
 * The Examiner's Desk: post categories and helpers.
 * Category values are stored in the database, so they keep their original
 * names; the labels and filter groups are what readers see.
 */
export const POST_CATEGORIES = [
  { label: 'Exam Tips', value: 'tip' },
  { label: 'Marking Insights', value: 'article' },
  { label: 'Tour & Book News', value: 'update' },
  { label: 'Tour date / event (shown under Tour & Book News)', value: 'event' },
] as const

export type PostCategory = (typeof POST_CATEGORIES)[number]['value']

/** Filter tabs, each covering one or more stored categories. */
export const DESK_TABS = [
  { key: 'tips', label: 'Exam Tips', categories: ['tip'], tone: 'forest' },
  { key: 'marking', label: 'Marking Insights', categories: ['article'], tone: 'oxblood' },
  { key: 'news', label: 'Tour & Book News', categories: ['update', 'event'], tone: 'ochre' },
] as const

export type DeskTab = (typeof DESK_TABS)[number]

export function deskTabFor(category: string | null | undefined): DeskTab {
  return DESK_TABS.find((t) => (t.categories as readonly string[]).includes(category ?? '')) ?? DESK_TABS[0]
}

/** Lexical rich text → plain word count (for read time). */
function countWords(node: unknown): number {
  if (!node || typeof node !== 'object') return 0
  const n = node as { text?: unknown; children?: unknown[]; root?: unknown }
  let words = typeof n.text === 'string' ? n.text.trim().split(/\s+/).filter(Boolean).length : 0
  if (n.root) words += countWords(n.root)
  for (const child of n.children ?? []) words += countWords(child)
  return words
}

/** Minutes to read: the editor's value if set, else ~200 words a minute (at least 1). */
export function readMinutes(post: { readMinutes?: number | null; excerpt?: string | null; content?: unknown }): number {
  if (post.readMinutes && post.readMinutes > 0) return post.readMinutes
  const words = countWords(post.content) + (post.excerpt ?? '').split(/\s+/).filter(Boolean).length
  return Math.max(1, Math.round(words / 200))
}

/** First paragraph of the body as plain text, for when no summary is given. */
export function summaryFromMarkdown(markdown: string): string {
  const para = markdown
    .split(/\n\s*\n/)
    .map((b) => b.trim())
    .find((b) => b && !/^(#|>|[-*]\s|\d+[.)]\s)/.test(b))
  const text = (para ?? '')
    .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
    .replace(/[*_`]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
  return text.length > 280 ? `${text.slice(0, 277).replace(/\s+\S*$/, '')}…` : text
}
