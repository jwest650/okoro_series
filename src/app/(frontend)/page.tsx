import Image from 'next/image'
import { imageSrc } from '@/lib/image-src'
import Link from 'next/link'

import { AGENTS_COPY } from '@/components/agents/copy'
import { BookMockup } from '@/components/BookMockup'
import { DESK_COPY, DeskSection } from '@/components/desk/DeskSection'
import { EBOOK_COPY, EbookLibrary } from '@/components/ebooks/EbookLibrary'
import { BookCatalog } from '@/components/shop/BookCatalog'
import { BulkTierBanner } from '@/components/shop/BulkTierBanner'
import { SHOP_COPY, toShopBooks } from '@/components/shop/shared'
import { toSessionFormats } from '@/components/talks/shared'
import { TalkBookingEngine } from '@/components/talks/TalkBookingEngine'
import { SectionHeading } from '@/components/ui'
import { getBooks, getPosts, getSettings, getTalkPackages } from '@/lib/data'
import { COMMISSION_TIERS } from '@/lib/commission'
import { ratesFrom, siteTiers } from '@/lib/pricing'
import type { Book, Media } from '@/payload-types'

export const revalidate = 60

export default async function HomePage() {
  const [settings, books, packages, posts] = await Promise.all([
    getSettings(),
    getBooks(),
    getTalkPackages(),
    getPosts(3),
  ])

  const rates = ratesFrom(settings)
  const tiers = siteTiers(settings)
  const ebookTags = settings.ebookTags?.length ? settings.ebookTags.map((t) => t.text) : undefined
  // Flagship books chosen in Site settings, else the first featured books.
  const chosen = (settings.heroBooks ?? []).filter((b): b is Book => typeof b === 'object' && b !== null)
  const heroBooks = (chosen.length ? chosen : [...new Set([...books.filter((b) => b.featured), ...books])]).slice(0, 2)
  const credentials = (settings.heroCredentials ?? []).map((c) => c.text).filter(Boolean)
  const portrait = typeof settings.portrait === 'object' ? (settings.portrait as Media | null) : null

  return (
    <>
      {/* Hero: 7/5 asymmetric split */}
      <section className="relative overflow-hidden bg-ink text-paper">
        <div
          className="pointer-events-none absolute inset-0 opacity-[0.06]"
          style={{
            backgroundImage:
              'repeating-linear-gradient(0deg, transparent, transparent 31px, #faf8f5 31px, #faf8f5 32px)',
          }}
          aria-hidden
        />
        {/* Red margin rule, like an exercise book */}
        <div className="pointer-events-none absolute inset-y-0 left-[max(1.25rem,calc(50%-36rem))] hidden w-px bg-pen/40 lg:block" aria-hidden />

        <div className="container-x relative grid grid-cols-1 items-center gap-14 py-16 sm:py-24 lg:grid-cols-12 lg:gap-10">
          <div className="lg:col-span-7">
            {settings.heroEyebrow && (
              <p className="inline-flex items-center gap-2 rounded-full border border-ochre/40 bg-ochre/10 px-3.5 py-1.5 text-[11px] font-semibold uppercase tracking-[0.16em] text-ochre">
                <span className="h-1.5 w-1.5 rounded-full bg-ochre" aria-hidden />
                {settings.heroEyebrow}
              </p>
            )}
            <h1 className="mt-6 text-[2.5rem] leading-[1.06] text-paper sm:text-[3.4rem] lg:text-[3.6rem]">
              {settings.heroHeadline}
            </h1>
            <p className="mt-6 max-w-2xl text-[17px] leading-relaxed text-paper/75 sm:text-lg">{settings.heroSubheadline}</p>
            <div className="mt-9 flex flex-col gap-3 sm:flex-row">
              <Link href="#lectures" className="btn-primary px-6 py-3.5 text-[15px]">
                {settings.heroPrimaryCta || 'Book Pre-Final Exam Talk'}
              </Link>
              <Link href="/books" className="btn-outline-light px-6 py-3.5 text-[15px]">
                {settings.heroSecondaryCta || 'Order Books in Bulk'}
              </Link>
            </div>
          </div>

          {/* Visual showcase */}
          <div className="relative mx-auto w-full max-w-[440px] lg:col-span-5 lg:max-w-none">
            <div className="relative h-[400px] sm:h-[460px]">
              {/* Portrait badge */}
              <figure className="absolute top-0 right-0 z-10 flex items-center gap-3 rounded-full border border-white/15 bg-ink-soft/90 py-1.5 pr-4 pl-1.5 shadow-xl backdrop-blur">
                <div className="relative h-14 w-14 flex-none overflow-hidden rounded-full ring-2 ring-ochre">
                  {portrait?.url ? (
                    <Image src={imageSrc(portrait.url)} alt={portrait.alt || settings.authorName} fill className="object-cover" sizes="56px" priority />
                  ) : (
                    <div className="flex h-full w-full items-center justify-center bg-paper font-display text-2xl font-bold text-ink" aria-hidden>
                      {settings.authorName.replace(/^(Mr|Mrs|Ms|Dr|Prof)\.?\s+/i, '').charAt(0)}
                    </div>
                  )}
                </div>
                <figcaption className="leading-tight">
                  <span className="block font-display text-[15px] text-paper">{settings.authorName}</span>
                  <span className="block text-[11px] text-paper/60">{settings.authorTitle}</span>
                </figcaption>
              </figure>

              {/* Flagship books */}
              {heroBooks[1] && (
                <BookMockup book={heroBooks[1]} angle={-28} className="absolute top-[31%] left-[2%] w-[46%] text-[12px] sm:text-[14px]" />
              )}
              {heroBooks[0] && (
                <BookMockup
                  book={heroBooks[0]}
                  angle={-18}
                  priority
                  className="absolute top-[22%] left-[38%] z-[5] w-[52%] text-[13px] sm:text-[15px]"
                />
              )}

              {/* Floating credential card */}
              {credentials.length > 0 && (
                <div className="absolute bottom-0 left-0 z-20 max-w-[280px] rounded-lg border border-line bg-white p-4 text-charcoal shadow-[0_20px_45px_-15px_rgba(0,0,0,.55)]">
                  <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-ochre-deep">Examiner credentials</p>
                  <ul className="mt-2 space-y-1.5">
                    {credentials.map((c) => (
                      <li key={c} className="flex items-start gap-2 text-sm font-semibold text-ink">
                        <svg viewBox="0 0 20 20" className="mt-0.5 h-4 w-4 flex-none text-pen" fill="currentColor" aria-hidden>
                          <path fillRule="evenodd" d="M16.7 5.3a1 1 0 0 1 0 1.4l-8 8a1 1 0 0 1-1.4 0l-4-4a1 1 0 1 1 1.4-1.4L8 12.6l7.3-7.3a1 1 0 0 1 1.4 0z" clipRule="evenodd" />
                        </svg>
                        {c}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Credibility strip */}
        {(settings.stats ?? []).length > 0 && (
          <div className="relative border-t border-white/10 bg-black/15">
            <dl className="container-x grid grid-cols-2 lg:grid-cols-4 lg:divide-x lg:divide-white/15">
              {settings.stats!.map((s, i) => (
                <div
                  key={s.id ?? s.label}
                  className={`flex flex-col-reverse py-6 lg:px-8 lg:first:pl-0 ${i % 2 === 1 ? 'border-l border-white/15 pl-5 lg:border-l-0' : ''} ${i >= 2 ? 'border-t border-white/10 lg:border-t-0' : ''}`}
                >
                  <dt className="mt-1 text-[13px] leading-snug text-paper/65">{s.label}</dt>
                  <dd className="font-display text-[1.6rem] whitespace-nowrap text-ochre sm:text-3xl lg:text-[2.1rem]">{s.value}</dd>
                </div>
              ))}
            </dl>
          </div>
        )}
      </section>

      {/* Talks — booking engine */}
      <section id="lectures" className="section scroll-mt-[72px]">
        <div className="container-x">
          <TalkBookingEngine formats={toSessionFormats(packages.slice(0, 3))} />
        </div>
      </section>

      {/* Bulk bookshop */}
      <section id="shop" className="section scroll-mt-[72px] border-y border-line bg-paper-deep/40">
        <div className="container-x">
          <SectionHeading
            eyebrow={SHOP_COPY.eyebrow}
            title={SHOP_COPY.heading}
            action={<Link href="/books" className="btn-outline">Open the full bookshop</Link>}
          />
          <BulkTierBanner tiers={tiers} />
          <div className="mt-8">
            <BookCatalog books={toShopBooks(books, rates)} tiers={tiers} />
          </div>
        </div>
      </section>

      {/* E-book library */}
      <section id="ebooks" className="section scroll-mt-[72px]">
        <div className="container-x">
          <SectionHeading
            eyebrow={EBOOK_COPY.eyebrow}
            title={EBOOK_COPY.heading}
            intro={EBOOK_COPY.intro}
            action={<Link href="/ebooks" className="btn-outline">All e-books</Link>}
          />
          <EbookLibrary books={books} rates={rates} tags={ebookTags} limit={4} />
        </div>
      </section>

      {/* Country agents */}
      <section className="section pt-0">
        <div className="container-x">
          <div id="agents" className="relative scroll-mt-24 overflow-hidden rounded-2xl bg-forest p-8 text-paper sm:p-10 lg:p-14">
            <div className="absolute inset-0 opacity-60 [background:radial-gradient(60%_80%_at_100%_0%,rgba(217,119,6,.22),transparent_70%)]" aria-hidden />
            <div className="relative grid gap-10 lg:grid-cols-12 lg:items-center">
              <div className="lg:col-span-7">
                <p className="eyebrow mb-3 text-ochre-soft">{AGENTS_COPY.eyebrow}</p>
                <h2 className="text-3xl text-paper sm:text-4xl">{AGENTS_COPY.heading}</h2>
                <p className="mt-4 max-w-2xl text-paper/75">{AGENTS_COPY.intro}</p>
                <div className="mt-8 flex flex-wrap gap-3">
                  <Link href="/agents#apply" className="btn-primary">Apply as Country Agent</Link>
                  <Link href="/agents#calculator" className="btn-outline-light">Estimate your commission</Link>
                </div>
              </div>
              <ol className="grid grid-cols-3 gap-2 lg:col-span-5" aria-label="Commission tiers">
                {COMMISSION_TIERS.map((t) => (
                  <li key={t.key} className="rounded-xl border border-white/15 bg-white/5 p-4">
                    <p className="font-display text-3xl leading-none text-ochre-soft">{t.rate}%</p>
                    <p className="mt-2 text-sm font-semibold text-paper">{t.name}</p>
                    <p className="mt-0.5 text-xs text-paper/60">{t.range}</p>
                  </li>
                ))}
              </ol>
            </div>
          </div>
        </div>
      </section>

      {/* Testimonials */}
      {(settings.testimonials ?? []).length > 0 && (
        <section className="section border-y border-line bg-paper-deep/50">
          <div className="container-x">
            <SectionHeading eyebrow="What schools say" title="Trusted by teachers and students" />
            <div className="grid gap-5 md:grid-cols-3">
              {settings.testimonials!.map((t) => (
                <figure key={t.id ?? t.name} className="card flex flex-col p-7">
                  <blockquote className="flex-1 font-display text-lg leading-relaxed">“{t.quote}”</blockquote>
                  <figcaption className="mt-5 text-sm">
                    <span className="font-semibold">{t.name}</span>
                    {t.role && <span className="text-muted"> — {t.role}</span>}
                  </figcaption>
                </figure>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* The Examiner's Desk */}
      {posts.length > 0 && (
        <section id="insights" className="section scroll-mt-[72px] border-t border-line">
          <div className="container-x">
            <SectionHeading
              eyebrow={DESK_COPY.eyebrow}
              title={DESK_COPY.heading}
              action={<Link href="/insights" className="btn-outline">All notes</Link>}
            />
            <DeskSection posts={posts} limit={3} tabs={false} />
          </div>
        </section>
      )}

      {/* Final CTA */}
      <section className="bg-ink">
        <div className="container-x flex flex-col items-start gap-6 py-14 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-3xl text-paper">Final exams are coming. Prepare your students now.</h2>
            <p className="mt-2 text-paper/70">Dates fill up quickly in the weeks before exams — request yours early.</p>
          </div>
          <Link href="#lectures" className="btn-primary flex-none">Book a pre-final lecture</Link>
        </div>
      </section>
    </>
  )
}
