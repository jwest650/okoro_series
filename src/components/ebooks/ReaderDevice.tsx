import { OpenExcerptButton } from './OpenExcerptButton'

/**
 * A tablet showing the real excerpt of a book, scaled down, as the hero visual.
 * Clicking it opens that book's full reader.
 */
export function ReaderDevice({ bookId, title, excerpt }: { bookId: number; title: string; excerpt: React.ReactNode }) {
  return (
    <div className="relative mx-auto w-full max-w-[400px]">
      {/* Tablet */}
      <div className="relative rotate-[2deg] rounded-[30px] bg-[#0b1220] p-3 shadow-[0_40px_80px_-30px_rgba(0,0,0,.7)] ring-1 ring-white/15">
        <div className="overflow-hidden rounded-[20px] bg-[#fdfbf7]">
          {/* Reader toolbar */}
          <div className="flex items-center justify-between gap-3 border-b border-line px-4 py-2.5">
            <span className="truncate text-[11px] font-semibold text-ink">{title}</span>
            <span className="flex flex-none items-center gap-2.5 text-muted" aria-hidden>
              <svg viewBox="0 0 20 20" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="2">
                <circle cx="9" cy="9" r="5.5" />
                <path d="M13 13l4 4" strokeLinecap="round" />
              </svg>
              <span className="font-display text-[12px] text-ink">Aa</span>
            </span>
          </div>
          {/* Page */}
          <div className="relative h-[400px] overflow-hidden px-6 pt-5 sm:h-[430px]" aria-hidden>
            <div style={{ zoom: 0.62 }}>{excerpt}</div>
            <div className="absolute inset-x-0 bottom-0 h-40 bg-gradient-to-t from-[#fdfbf7] via-[#fdfbf7]/90 to-transparent" />
          </div>
        </div>
        <span className="absolute top-1/2 right-1 h-10 w-1 -translate-y-1/2 rounded-full bg-white/10" aria-hidden />
      </div>

      {/* Call to read */}
      <OpenExcerptButton
        bookId={bookId}
        className="absolute bottom-7 left-1/2 inline-flex -translate-x-1/2 items-center gap-2 whitespace-nowrap rounded-full bg-ink px-5 py-3 text-sm font-semibold text-paper shadow-lg ring-1 ring-white/20 transition-transform hover:scale-[1.03]"
      >
        <svg viewBox="0 0 20 20" className="h-4 w-4" fill="currentColor" aria-hidden>
          <path d="M2 4.5A1.5 1.5 0 0 1 3.5 3H8a3 3 0 0 1 2 .76A3 3 0 0 1 12 3h4.5A1.5 1.5 0 0 1 18 4.5v10a1.5 1.5 0 0 1-1.5 1.5H12a1 1 0 0 0-1 1h-2a1 1 0 0 0-1-1H3.5A1.5 1.5 0 0 1 2 14.5z" />
        </svg>
        Read this free excerpt
      </OpenExcerptButton>

      {/* Personalised copy chip (true for every PDF: it is stamped at download) */}
      <div className="absolute top-28 -left-8 hidden -rotate-3 rounded-lg bg-white px-3.5 py-2.5 shadow-xl sm:block">
        <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-ochre-deep">Your copy</p>
        <p className="text-xs font-semibold text-ink">Personalised with your name</p>
      </div>
    </div>
  )
}
