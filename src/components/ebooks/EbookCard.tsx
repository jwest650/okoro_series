'use client'

import { useEffect, useRef } from 'react'

import { BookMockup } from '@/components/BookMockup'
import { useCart } from '@/components/cart/CartProvider'
import { formatMoney, type CurrencyCode } from '@/lib/currency'
import type { Book } from '@/payload-types'

/** Other components (e.g. the hero device) open a card's reader with this event. */
export const OPEN_EXCERPT_EVENT = 'okoro:open-excerpt'

export type EbookCardProps = {
  book: {
    id: number
    slug: string
    title: string
    summary: string
    categoryLabel: string | null
    pages: number | null
    cover: Pick<Book, 'title' | 'subtitle' | 'cover' | 'coverColor' | 'exams'>
  }
  prices: Partial<Record<CurrencyCode, number>>
  formatTag: string
  tags: string[]
  samplePdf: string | null
  excerpt: React.ReactNode
}

/** Price in the visitor's currency, else USD, as a plain string. */
function usePriceLabel(prices: Partial<Record<CurrencyCode, number>>): string | null {
  const { currency } = useCart()
  if (prices[currency] !== undefined) return formatMoney(prices[currency]!, currency)
  if (prices.USD !== undefined) return formatMoney(prices.USD, 'USD')
  return null
}

export function EbookCard({ book, prices, formatTag: tag, tags, samplePdf, excerpt }: EbookCardProps) {
  const { add, openBag, checkoutMode } = useCart()
  // With WhatsApp ordering, the file arrives by email after payment, so nothing says "instant".
  const whatsapp = checkoutMode === 'whatsapp'
  const formatTag = whatsapp ? tag.replace(/^Instant /, '') : tag
  const verb = whatsapp ? 'Order' : 'Download'
  const dialogRef = useRef<HTMLDialogElement>(null)
  const price = usePriceLabel(prices)
  const hasSample = Boolean(excerpt || samplePdf)

  useEffect(() => {
    const onOpen = (e: Event) => {
      if ((e as CustomEvent<number>).detail === book.id) dialogRef.current?.showModal()
    }
    window.addEventListener(OPEN_EXCERPT_EVENT, onOpen)
    return () => window.removeEventListener(OPEN_EXCERPT_EVENT, onOpen)
  }, [book.id])

  function buy() {
    dialogRef.current?.close()
    add({ bookId: book.id, slug: book.slug, title: book.title, format: 'ebook', quantity: 1 })
    openBag()
  }
  const buyLabel = price ? `${verb} E-Book (${price})` : `${verb} E-Book`

  return (
    <article className="group @container flex w-full flex-col overflow-hidden rounded-2xl bg-[#1b2742] text-paper shadow-[0_28px_56px_-34px_rgba(20,33,61,.9)] ring-1 ring-white/10 transition-transform duration-300 hover:-translate-y-1">
      {/* Cover stage */}
      <div className="relative overflow-hidden px-6 pt-14 pb-8">
        <div
          className="absolute inset-0 opacity-60 [background:radial-gradient(120%_80%_at_50%_0%,rgba(217,119,6,.18),transparent_60%)]"
          aria-hidden
        />
        <div className="absolute inset-x-4 top-4 flex items-start justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border border-ochre/60 bg-ochre/15 px-2.5 py-1 text-[11px] font-semibold text-ochre-soft">
            <svg viewBox="0 0 20 20" className="h-3.5 w-3.5" fill="currentColor" aria-hidden>
              <path d="M10 2a1 1 0 0 1 1 1v8.6l2.3-2.3a1 1 0 1 1 1.4 1.4l-4 4a1 1 0 0 1-1.4 0l-4-4a1 1 0 1 1 1.4-1.4L9 11.6V3a1 1 0 0 1 1-1zM4 15a1 1 0 0 1 1 1v1h10v-1a1 1 0 1 1 2 0v2a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1v-2a1 1 0 0 1 1-1z" />
            </svg>
            {formatTag}
          </span>
          {book.categoryLabel && (
            <span className="whitespace-nowrap rounded-full bg-white/10 px-2.5 py-1 text-[11px] text-paper/80">{book.categoryLabel}</span>
          )}
        </div>
        <BookMockup book={book.cover} angle={-18} className="relative mx-auto w-[128px] text-[9px]" />
      </div>

      {/* Details */}
      <div className="flex flex-1 flex-col border-t border-white/10 px-5 pt-5 pb-6 @[20rem]:px-6">
        <h3 className="text-[1.3rem] leading-snug text-paper">{book.title}</h3>
        <p className="mt-2 line-clamp-2 text-sm leading-relaxed text-paper/65">{book.summary}</p>
        <ul className="mt-4 flex flex-wrap gap-1.5" aria-label="Included">
          {/* The format is already the badge on the cover, so it is not repeated here. */}
          {tags.filter((t) => t.toLowerCase() !== formatTag.toLowerCase()).map((t) => (
            <li key={t} className="rounded border border-white/15 px-2 py-0.5 text-[11px] text-paper/80">{t}</li>
          ))}
        </ul>

        <div className="mt-auto pt-6">
          <p className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
            <span className="font-display text-3xl text-paper">{price ?? '—'}</span>
            <span className="whitespace-nowrap text-xs text-paper/55">{book.pages ? `${book.pages} pages · ` : ''}one-time purchase</span>
          </p>
          <div className="mt-4 grid gap-2">
            <button type="button" onClick={buy} disabled={!price} className="btn-primary gap-1 whitespace-nowrap px-3">
              {/* The price sits just above, so narrow cards drop it from the label. */}
              {verb} E-Book{price && <span className="hidden @[17rem]:inline">({price})</span>}
            </button>
            {hasSample && (
              <button type="button" onClick={() => dialogRef.current?.showModal()} className="btn-outline-light whitespace-nowrap px-3">
                Read Free Excerpt
              </button>
            )}
          </div>
        </div>
      </div>

      {hasSample && (
        <ExcerptReader
          ref={dialogRef}
          title={book.title}
          excerpt={excerpt}
          samplePdf={samplePdf}
          buyLabel={buyLabel}
          deliveryLine={whatsapp ? 'Order on WhatsApp; the download link is emailed once payment is confirmed.' : 'Instant download, anywhere.'}
          onBuy={buy}
          canBuy={Boolean(price)}
        />
      )}
    </article>
  )
}

/** Distraction-free reader in a native <dialog> (focus trap, Escape and backdrop handled by the browser). */
function ExcerptReader({
  ref,
  title,
  excerpt,
  samplePdf,
  buyLabel,
  deliveryLine,
  onBuy,
  canBuy,
}: {
  ref: React.RefObject<HTMLDialogElement | null>
  title: string
  excerpt: React.ReactNode
  samplePdf: string | null
  buyLabel: string
  deliveryLine: string
  onBuy: () => void
  canBuy: boolean
}) {
  return (
    <dialog
      ref={ref}
      aria-label={`Free excerpt: ${title}`}
      onClick={(e) => e.target === e.currentTarget && e.currentTarget.close()}
      className="m-auto h-[min(92dvh,900px)] w-[min(760px,calc(100vw-1.5rem))] max-w-none overflow-hidden rounded-xl bg-[#fdfbf7] p-0 text-charcoal shadow-2xl backdrop:bg-ink/70 backdrop:backdrop-blur-sm open:flex open:flex-col"
    >
      <header className="flex flex-none items-center justify-between gap-4 border-b border-line px-5 py-3.5 sm:px-8">
        <div className="min-w-0">
          <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-ochre-deep">Free excerpt</p>
          <p className="truncate font-display text-lg text-ink">{title}</p>
        </div>
        <form method="dialog">
          <button className="rounded-md p-2 text-ink hover:bg-paper-deep" aria-label="Close reader">
            <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden>
              <path d="M6 6l12 12M18 6L6 18" strokeLinecap="round" />
            </svg>
          </button>
        </form>
      </header>

      <div className="flex-1 overflow-y-auto">
        {excerpt ? (
          <div className="mx-auto max-w-[62ch] px-5 py-8 sm:px-8 sm:py-10">{excerpt}</div>
        ) : (
          samplePdf && <iframe src={`${samplePdf}#view=FitH`} title={`Sample chapter: ${title}`} className="h-full w-full" />
        )}
      </div>

      <footer className="flex flex-none flex-col gap-3 border-t border-line bg-white px-5 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-8">
        <div>
          <p className="font-semibold text-ink">Keep reading: get the full e-book</p>
          <p className="text-xs text-muted">
            {deliveryLine}
            {excerpt && samplePdf && (
              <>
                {' '}
                <a href={samplePdf} target="_blank" rel="noopener noreferrer" className="underline">Sample chapter (PDF)</a>
              </>
            )}
          </p>
        </div>
        <button type="button" onClick={onBuy} disabled={!canBuy} className="btn-primary whitespace-nowrap">
          {buyLabel}
        </button>
      </footer>
    </dialog>
  )
}
