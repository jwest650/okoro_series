'use client'

import { OPEN_EXCERPT_EVENT } from './EbookCard'

/** Opens the excerpt reader of a book whose card is on the same page. */
export function OpenExcerptButton({
  bookId,
  className,
  children,
}: {
  bookId: number
  className?: string
  children: React.ReactNode
}) {
  return (
    <button
      type="button"
      className={className}
      onClick={() => window.dispatchEvent(new CustomEvent(OPEN_EXCERPT_EVENT, { detail: bookId }))}
    >
      {children}
    </button>
  )
}
