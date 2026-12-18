import type { SerializedEditorState } from '@payloadcms/richtext-lexical/lexical'
import { RichText as LexicalRichText } from '@payloadcms/richtext-lexical/react'

export function RichText({ data, className = '' }: { data: unknown; className?: string }) {
  if (!data || typeof data !== 'object') return null
  return (
    <div className={`prose prose-lg max-w-none prose-headings:font-display prose-a:text-ink prose-a:decoration-pen ${className}`}>
      <LexicalRichText data={data as SerializedEditorState} />
    </div>
  )
}
