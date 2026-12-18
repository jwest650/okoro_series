import type { Payload } from 'payload'

import type { Book } from '@/payload-types'

import { BULK_TIERS, EBOOK_EXCERPTS, EBOOK_PRICE_USD, EBOOK_TAGS, PLACEHOLDER_NGN_RATE, SHOP_BOOKS } from './content'

type Lexical = NonNullable<Book['excerpt']>

/** Text with **bold** segments as Lexical text nodes. */
function inline(line: string) {
  return line
    .split(/(\*\*[^*]+\*\*)/)
    .filter(Boolean)
    .map((part) => {
      const bold = part.startsWith('**') && part.endsWith('**')
      return { type: 'text', text: bold ? part.slice(2, -2) : part, format: bold ? 1 : 0, detail: 0, mode: 'normal', style: '', version: 1 }
    })
}

const base = { format: '', indent: 0, version: 1, direction: 'ltr' as const }

/** Builds Lexical rich text from the tiny markup used in EBOOK_EXCERPTS. */
export function excerptToLexical(lines: string[]): Lexical {
  const children: unknown[] = []
  for (const line of lines) {
    const list = line.startsWith('- ') ? 'bullet' : /^\d+\. /.test(line) ? 'number' : null
    if (list) {
      const textPart = line.replace(/^(- |\d+\. )/, '')
      const last = children[children.length - 1] as { type?: string; listType?: string; children: unknown[] } | undefined
      const item = (value: number) => ({ type: 'listitem', value, ...base, children: inline(textPart) })
      if (last?.type === 'list' && last.listType === list) last.children.push(item(last.children.length + 1))
      else children.push({ type: 'list', listType: list, tag: list === 'bullet' ? 'ul' : 'ol', start: 1, ...base, children: [item(1)] })
    } else if (line.startsWith('### ')) children.push({ type: 'heading', tag: 'h3', ...base, children: inline(line.slice(4)) })
    else if (line.startsWith('## ')) children.push({ type: 'heading', tag: 'h2', ...base, children: inline(line.slice(3)) })
    else if (line.startsWith('> ')) children.push({ type: 'quote', ...base, children: inline(line.slice(2)) })
    else children.push({ type: 'paragraph', textFormat: 0, ...base, children: inline(line) })
  }
  return { root: { type: 'root', ...base, children } } as unknown as Lexical
}

/** Applies the bookshop spec (tiers + four catalogue books) to the database. Safe to re-run. */
export async function applyShopCatalog(payload: Payload, log: (m: string) => void) {
  const settings = await payload.findGlobal({ slug: 'site-settings', depth: 0 })
  await payload.updateGlobal({
    slug: 'site-settings',
    data: {
      defaultBulkTiers: BULK_TIERS,
      ebookTags: settings.ebookTags?.length ? settings.ebookTags : EBOOK_TAGS,
      exchangeRates: { ...settings.exchangeRates, ngn: settings.exchangeRates?.ngn || PLACEHOLDER_NGN_RATE },
    },
  })
  log('Bulk tiers → 20+ 10%, 50+ 20%, 100+ 30%; ebook tags; naira rate (placeholder if unset)')

  // The sample ebook PDF the seed uploads; every catalogue ebook points at it until real files are uploaded.
  const ebookFile = (await payload.find({ collection: 'ebook-files', limit: 1, depth: 0, sort: 'createdAt' })).docs[0]

  const claimed = new Set<number>()
  for (const { match, ...data } of SHOP_BOOKS) {
    const res = await payload.find({
      collection: 'books',
      where: { slug: { in: match } },
      limit: 1,
      depth: 0,
      draft: true,
    })
    const book = res.docs[0]
    if (!book) {
      log(`No sample book matches ${match.join(' / ')} — skipped`)
      continue
    }
    claimed.add(book.id)
    await payload.update({
      collection: 'books',
      id: book.id,
      data: {
        ...data,
        subtitle: null,
        printAvailable: true,
        featured: true,
        ebookAvailable: true,
        ebookPriceUSD: EBOOK_PRICE_USD,
        ebookPriceNGN: null, // derived from the USD price and the naira rate
        ebookFile: book.ebookFile ?? ebookFile?.id,
        excerpt: book.excerpt ?? (EBOOK_EXCERPTS[data.slug] ? excerptToLexical(EBOOK_EXCERPTS[data.slug]) : undefined),
        _status: 'published',
      },
    })
    log(`Book #${book.id} → ${data.title}`)
  }

  // Other sample books follow the four catalogue items.
  const rest = await payload.find({ collection: 'books', sort: 'sortOrder', limit: 100, depth: 0, draft: true })
  let order = 50
  for (const b of rest.docs) {
    if (claimed.has(b.id)) continue
    await payload.update({ collection: 'books', id: b.id, data: { sortOrder: order, featured: false } })
    order += 10
  }
}
