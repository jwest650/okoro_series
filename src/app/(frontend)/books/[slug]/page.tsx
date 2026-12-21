import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'

import { LEVELS } from '@/collections/Books'
import { BookCover } from '@/components/BookCover'
import { AddToCart } from '@/components/cart/AddToCart'
import { RichText } from '@/components/RichText'
import { Check, SampleLink } from '@/components/ui'
import { getBookBySlug, getSettings } from '@/lib/data'
import { pricesFor, ratesFrom, siteTiers, tierRanges } from '@/lib/pricing'

type Props = { params: Promise<{ slug: string }> }

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const book = await getBookBySlug((await params).slug)
  if (!book) return {}
  const cover = typeof book.cover === 'object' ? book.cover : null
  const image = cover?.sizes?.card?.url || cover?.url
  return {
    title: book.title,
    description: book.summary,
    alternates: { canonical: `/books/${book.slug}` },
    // Share previews show the book's cover when it has one (otherwise the site's default picture).
    ...(image ? { openGraph: { siteName: 'Okoro Series', images: [{ url: image, alt: cover?.alt || book.title }] }, twitter: { card: 'summary_large_image', images: [image] } } : {}),
  }
}

export default async function BookPage({ params }: Props) {
  const { slug } = await params
  const [book, settings] = await Promise.all([getBookBySlug(slug), getSettings()])
  if (!book) notFound()

  const tiers = siteTiers(settings)
  const level = LEVELS.find((l) => l.value === book.level)?.label

  return (
    <section className="section pt-10">
      <div className="container-x">
        <nav className="mb-8 text-sm text-muted" aria-label="Breadcrumb">
          <Link href="/books" className="hover:text-ink">Bookshop</Link> <span aria-hidden>/</span>{' '}
          <span className="text-ink">{book.title}</span>
        </nav>

        <div className="grid gap-12 lg:grid-cols-[1fr_minmax(0,340px)]">
          {/* The cover floats left so the title, summary and description wrap around it. */}
          <div className="flow-root">
            <div className="mx-auto mb-8 w-full max-w-[260px] text-[15px] sm:float-left sm:mb-6 sm:mr-8 sm:w-[220px] sm:text-[13px] lg:w-[260px] lg:text-[15px]">
              <BookCover book={book} priority sizes="(min-width: 1024px) 260px, 220px" />
            </div>

            <div className="flex flex-wrap gap-2 text-xs">
              {level && <span className="rounded bg-ink/5 px-2 py-1 font-medium">{level}</span>}
              {(book.exams ?? []).map((e) => (
                <span key={e} className="rounded bg-ochre/15 px-2 py-1 font-mono font-medium text-ochre-deep">{e}</span>
              ))}
            </div>
            {book.badge && <p className="mt-4 text-xs font-semibold uppercase tracking-[0.12em] text-ochre-deep">{book.badge}</p>}
            <h1 className="mt-4 text-4xl leading-tight sm:text-5xl">{book.title}</h1>
            {book.subtitle && <p className="mt-3 text-xl text-muted">{book.subtitle}</p>}
            <p className="mt-6 text-lg leading-relaxed">{book.summary}</p>

            {(book.highlights ?? []).length > 0 && (
              <ul className="mt-6 space-y-2.5">
                {book.highlights!.map((h) => (
                  <li key={h.id ?? h.text} className="flex gap-2.5"><Check />{h.text}</li>
                ))}
              </ul>
            )}

            {book.description && <RichText data={book.description} className="mt-8" />}

            <dl className="clear-both mt-8 grid grid-cols-3 gap-4 border-t border-line pt-6 text-sm">
              {book.pages && <div><dt className="text-muted">Pages</dt><dd className="font-medium">{book.pages}</dd></div>}
              {book.edition && <div><dt className="text-muted">Edition</dt><dd className="font-medium">{book.edition}</dd></div>}
              {book.isbn && <div><dt className="text-muted">ISBN</dt><dd className="font-mono font-medium">{book.isbn}</dd></div>}
            </dl>
          </div>

          <div className="lg:sticky lg:top-24 lg:self-start">
            <AddToCart
              book={{ id: book.id, slug: book.slug!, title: book.title }}
              prices={{
                print: pricesFor(book, 'print', ratesFrom(settings)),
                ebook: pricesFor(book, 'ebook', ratesFrom(settings)),
              }}
              tiers={tiers}
              printAvailable={Boolean(book.printAvailable)}
              ebookAvailable={Boolean(book.ebookAvailable)}
              preset={book.bulkPreset ?? 1}
            />
            <SampleLink book={book} className="btn-outline mt-3 w-full" />
            {book.printAvailable && (
              <div className="mt-4 rounded-lg border border-line p-4 text-sm">
                <p className="font-semibold">Bulk prices (print)</p>
                <p className="mt-0.5 text-xs text-muted">Counted across all titles in your order bag.</p>
                <ul className="mt-2 space-y-1 text-muted">
                  {tierRanges(tiers).map((t) => (
                    <li key={t.minQuantity} className="flex justify-between">
                      <span>{t.label}</span>
                      <span className="font-medium text-ink">{t.discountPercent}% off</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  )
}
