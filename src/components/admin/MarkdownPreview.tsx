import type { ReactNode } from 'react'

/**
 * Renders the small Markdown subset the Author Studio supports (headings,
 * paragraphs, bold, italic, links, lists, quotes, inline code) as React
 * elements, with no raw HTML. The same Markdown is converted to the rich-text
 * format on save, so this matches what gets published.
 */

type Block =
  | { kind: 'h2' | 'h3' | 'p' | 'quote'; text: string }
  | { kind: 'ul' | 'ol'; items: string[] }

function parse(markdown: string): Block[] {
  const blocks: Block[] = []
  let para: string[] = []
  let quote: string[] = []
  let list: { kind: 'ul' | 'ol'; items: string[] } | null = null

  const flush = () => {
    if (para.length) blocks.push({ kind: 'p', text: para.join(' ') })
    if (quote.length) blocks.push({ kind: 'quote', text: quote.join(' ') })
    if (list) blocks.push(list)
    para = []
    quote = []
    list = null
  }

  for (const raw of markdown.split('\n')) {
    const line = raw.trim()
    if (!line) {
      flush()
      continue
    }
    const heading = /^(#{1,3})\s+(.*)$/.exec(line)
    const bullet = /^[-*]\s+(.*)$/.exec(line)
    const numbered = /^\d+[.)]\s+(.*)$/.exec(line)
    if (heading) {
      flush()
      blocks.push({ kind: heading[1].length === 3 ? 'h3' : 'h2', text: heading[2] })
    } else if (line.startsWith('>')) {
      if (para.length || list) flush()
      quote.push(line.replace(/^>\s?/, ''))
    } else if (bullet || numbered) {
      const kind = bullet ? 'ul' : 'ol'
      if (para.length || quote.length || (list && list.kind !== kind)) flush()
      list ??= { kind, items: [] }
      list.items.push((bullet ?? numbered)![1])
    } else {
      if (quote.length || list) flush()
      para.push(line)
    }
  }
  flush()
  return blocks
}

const INLINE = /(\*\*[^*]+\*\*|\*[^*\s][^*]*\*|_[^_\s][^_]*_|`[^`]+`|\[[^\]]+\]\([^)\s]+\))/g

function safeHref(href: string): string | undefined {
  return /^(https?:|mailto:|\/(?!\/)|#)/i.test(href) ? href : undefined
}

function inline(text: string): ReactNode[] {
  return text.split(INLINE).map((part, i) => {
    if (part.startsWith('**') && part.endsWith('**') && part.length > 4) return <strong key={i}>{part.slice(2, -2)}</strong>
    if (part.startsWith('`') && part.endsWith('`') && part.length > 2) return <code key={i}>{part.slice(1, -1)}</code>
    if (/^(\*|_).+\1$/.test(part)) return <em key={i}>{part.slice(1, -1)}</em>
    const link = /^\[([^\]]+)\]\(([^)\s]+)\)$/.exec(part)
    if (link) {
      return (
        <a key={i} href={safeHref(link[2])} target="_blank" rel="noreferrer">
          {link[1]}
        </a>
      )
    }
    return part
  })
}

export function MarkdownPreview({ markdown }: { markdown: string }) {
  return (
    <>
      {parse(markdown).map((b, i) => {
        switch (b.kind) {
          case 'h2':
            return <h2 key={i}>{inline(b.text)}</h2>
          case 'h3':
            return <h3 key={i}>{inline(b.text)}</h3>
          case 'quote':
            return <blockquote key={i}>{inline(b.text)}</blockquote>
          case 'ul':
            return <ul key={i}>{b.items.map((it, j) => <li key={j}>{inline(it)}</li>)}</ul>
          case 'ol':
            return <ol key={i}>{b.items.map((it, j) => <li key={j}>{inline(it)}</li>)}</ol>
          default:
            return <p key={i}>{inline(b.text)}</p>
        }
      })}
    </>
  )
}
