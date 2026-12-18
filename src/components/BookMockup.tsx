import type { Book } from '@/payload-types'

import { BookCover } from './BookCover'

/**
 * A 3D-styled hardback: the cover turned slightly away from the viewer,
 * with a visible page block on the open edge and a soft cast shadow.
 * Pure CSS 3D transforms, so it works with real cover images or drawn covers.
 */
export function BookMockup({
  book,
  angle = -24,
  className = '',
  priority = false,
}: {
  book: Pick<Book, 'title' | 'subtitle' | 'cover' | 'coverColor' | 'exams'>
  angle?: number
  className?: string
  priority?: boolean
}) {
  return (
    <div className={`[perspective:1400px] ${className}`}>
      <div
        className="relative [transform-style:preserve-3d]"
        style={{ transform: `rotateY(${angle}deg) rotateX(4deg)` }}
      >
        {/* Front cover */}
        <div className="relative [transform:translateZ(14px)]">
          <BookCover book={book} priority={priority} sizes="260px" className="rounded-[3px_6px_6px_3px]! shadow-none!" />
          {/* Spine hinge + gloss */}
          <div className="pointer-events-none absolute inset-y-0 left-[3%] w-[2px] bg-white/15" aria-hidden />
          <div
            className="pointer-events-none absolute inset-0 rounded-[3px_6px_6px_3px] bg-gradient-to-br from-white/20 via-transparent to-black/20"
            aria-hidden
          />
        </div>
        {/* Page block on the open (right) edge */}
        <div
          className="absolute top-[1.5%] right-0 h-[97%] w-[28px] origin-right [transform:rotateY(90deg)_translateX(14px)]"
          style={{
            background:
              'repeating-linear-gradient(90deg, #fdfcf9 0px, #fdfcf9 1.5px, #e8e2d6 1.5px, #e8e2d6 2.5px)',
          }}
          aria-hidden
        />
        {/* Back board */}
        <div className="absolute inset-0 rounded-[3px_6px_6px_3px] bg-ink [transform:translateZ(-14px)]" aria-hidden />
      </div>
      {/* Cast shadow */}
      <div
        className="mx-auto -mt-3 h-6 w-[85%] rounded-[50%] bg-black/45 blur-xl"
        style={{ transform: `translateX(${angle < 0 ? 8 : -8}%)` }}
        aria-hidden
      />
    </div>
  )
}
