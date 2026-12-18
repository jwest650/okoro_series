import Image from 'next/image'
import { imageSrc } from '@/lib/image-src'

import type { Book, Media } from '@/payload-types'

const palettes: Record<string, string> = {
  ink: 'from-[#14213d] to-[#22335a]',
  oxblood: 'from-[#6b2525] to-[#8e3a3a]',
  forest: 'from-[#24402f] to-[#3a6450]',
  amber: 'from-[#9a6a1f] to-[#c8963e]',
}

/** Shows the uploaded cover, or draws a tasteful typographic cover until real artwork exists. */
export function BookCover({
  book,
  className = '',
  sizes = '(min-width: 768px) 25vw, 50vw',
  priority = false,
}: {
  book: Pick<Book, 'title' | 'subtitle' | 'cover' | 'coverColor' | 'exams'>
  className?: string
  sizes?: string
  priority?: boolean
}) {
  const cover = typeof book.cover === 'object' ? (book.cover as Media | null) : null
  // "Main title: Subtitle" reads better on a cover as two lines of different weight.
  const [mainTitle, afterColon] = book.title.split(/:\s+/, 2)
  const subtitle = afterColon ?? book.subtitle
  // Long titles step down in size so they stay inside the drawn cover.
  const titleSize = mainTitle.length > 40 ? 'text-[1em]' : mainTitle.length > 26 ? 'text-[1.12em]' : 'text-[1.35em]'

  return (
    <div
      className={`relative aspect-[3/4] overflow-hidden rounded-md shadow-[0_18px_40px_-18px_rgba(20,33,61,.55)] ${className}`}
    >
      {cover?.url ? (
        <Image
          src={imageSrc(cover.url)}
          alt={cover.alt || book.title}
          fill
          sizes={sizes}
          priority={priority}
          className="object-cover"
        />
      ) : (
        <div
          className={`flex h-full flex-col justify-between bg-gradient-to-br p-[9%] text-paper ${palettes[book.coverColor ?? 'ink'] ?? palettes.ink}`}
        >
          <div className="absolute inset-y-0 left-0 w-[6%] bg-black/20" aria-hidden />
          <p className="pl-[6%] text-[0.6em] font-semibold uppercase tracking-[0.25em] text-ochre-soft">
            Okoro Series
          </p>
          <div className="pl-[6%]">
            <p lang="en" className={`font-display leading-[1.1] hyphens-auto [overflow-wrap:anywhere] ${titleSize}`}>{mainTitle}</p>
            {subtitle && <p className="mt-2 text-[0.7em] leading-snug opacity-80">{subtitle}</p>}
          </div>
          <p className="pl-[6%] text-[0.6em] uppercase tracking-[0.18em] opacity-70">
            {(book.exams ?? []).slice(0, 3).join(' · ') || 'English'}
          </p>
        </div>
      )}
    </div>
  )
}
