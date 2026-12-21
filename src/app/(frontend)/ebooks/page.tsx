import type { Metadata } from 'next'
import Link from 'next/link'

import { DEFAULT_EBOOK_TAGS, EBOOK_COPY, EbookLibrary, toEbookCards } from '@/components/ebooks/EbookLibrary'
import { ReaderDevice } from '@/components/ebooks/ReaderDevice'
import { CURRENCY_ORDER } from '@/lib/currency'
import { checkoutModeOf } from '@/lib/checkout-mode'
import { getBooks, getSettings } from '@/lib/data'
import { ratesFrom } from '@/lib/pricing'

export const metadata: Metadata = {
  title: 'E-Book Library',
  description: 'Instant digital editions of the Okoro Series English books and past questions. Read a free excerpt, then download.',
}

function Icon({ d }: { d: string }) {
  return (
    <svg viewBox="0 0 24 24" className="h-5 w-5 flex-none text-ochre-soft" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden>
      <path d={d} strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

export default async function EbooksPage() {
  const [books, settings] = await Promise.all([getBooks(), getSettings()])
  const rates = ratesFrom(settings)
  const whatsapp = checkoutModeOf(settings) === 'whatsapp'
  const tags = settings.ebookTags?.length ? settings.ebookTags.map((t) => t.text) : DEFAULT_EBOOK_TAGS
  const days = settings.ebookLinkDays ?? 7

  // Hero device: the first featured ebook that has an excerpt.
  const cards = toEbookCards(books, { rates })
  const showcase = cards.find((c) => c.excerpt)
  const anyEpub = cards.some((c) => c.formatTag.includes('EPUB'))

  const faqs: [string, string][] = [
    [
      'How quickly do I get my e-book?',
      'Straight after online payment. Your download link appears on your order page and arrives by email at the same time.',
    ],
    [
      'Which devices can I read it on?',
      `Any phone, tablet or computer that opens PDF files${anyEpub ? ', and EPUB readers where an EPUB edition is listed' : ''}. Most devices already have a PDF reader built in.`,
    ],
    [
      'What if my download link expires?',
      `Links stay active for ${days} days. Open your order page (the link is in your confirmation email) at any time to get a fresh one.`,
    ],
    [
      'Can I share my copy?',
      'Each PDF is personalised with the buyer’s name and email, so please keep it to yourself. Schools that need copies for a whole class can ask us about a group licence.',
    ],
    [
      'Which currencies can I pay in?',
      `Prices show in ${CURRENCY_ORDER.join(', ')}. Choose your currency in the bar at the top of the page.`,
    ],
  ]

  return (
    <>
      {/* Hero */}
      <section className="relative overflow-hidden bg-ink text-paper">
        <div className="absolute inset-0 opacity-70 [background:radial-gradient(60%_70%_at_85%_40%,rgba(217,119,6,.16),transparent_70%)]" aria-hidden />
        <div className="container-x relative grid items-center gap-14 py-16 sm:py-20 lg:grid-cols-12 lg:gap-10 lg:py-24">
          <div className="lg:col-span-7">
            <p className="eyebrow mb-4 text-ochre-soft">{EBOOK_COPY.eyebrow}</p>
            <h1 className="max-w-2xl text-4xl leading-[1.08] text-paper sm:text-5xl lg:text-[3.4rem]">{EBOOK_COPY.heading}</h1>
            <p className="mt-6 max-w-xl text-lg leading-relaxed text-paper/75">{EBOOK_COPY.intro}</p>
            <div className="mt-9 flex flex-wrap gap-3">
              <a href="#library" className="btn-primary px-6 py-3.5 text-[15px]">Browse the library</a>
              <Link href="/books" className="btn-outline-light px-6 py-3.5 text-[15px]">Need printed class sets?</Link>
            </div>
            <ul className="mt-12 grid gap-5 border-t border-white/10 pt-8 text-sm sm:grid-cols-3">
              <li className="flex gap-3">
                <Icon d="M13 3L4 14h7l-1 7 9-11h-7l1-7z" />
                <span><strong className="block text-paper">{whatsapp ? 'Delivered by email' : 'Delivered instantly'}</strong><span className="text-paper/60">{whatsapp ? 'Download link sent once paid' : 'Download right after payment'}</span></span>
              </li>
              <li className="flex gap-3">
                <Icon d="M7 3h10a1 1 0 0 1 1 1v16a1 1 0 0 1-1 1H7a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1zM11 18h2" />
                <span><strong className="block text-paper">Any device</strong><span className="text-paper/60">Phone, tablet or laptop</span></span>
              </li>
              <li className="flex gap-3">
                <Icon d="M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM3.5 9h17M3.5 15h17M12 3c2.5 2.5 3.5 5.5 3.5 9s-1 6.5-3.5 9c-2.5-2.5-3.5-5.5-3.5-9s1-6.5 3.5-9z" />
                <span><strong className="block text-paper">Worldwide</strong><span className="text-paper/60">Pay in {CURRENCY_ORDER.length} currencies</span></span>
              </li>
            </ul>
          </div>
          {showcase && (
            <div className="lg:col-span-5">
              <ReaderDevice bookId={showcase.book.id} title={showcase.book.title} excerpt={showcase.excerpt} />
            </div>
          )}
        </div>
      </section>

      {/* Library */}
      <section id="library" className="section scroll-mt-[72px]">
        <div className="container-x">
          <div className="mb-8 flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="eyebrow mb-2">The library</p>
              <h2 className="text-3xl sm:text-4xl">Choose your e-book</h2>
            </div>
            <div className="max-w-sm text-sm text-muted">
              <p>Every title has a free excerpt. Read it first, then download the full book.</p>
              <p className="mt-1 font-medium text-ink">{tags.join(' · ')}</p>
            </div>
          </div>
          <EbookLibrary books={books} rates={rates} tabs />
        </div>
      </section>

      {/* How delivery works */}
      <section className="border-y border-line bg-white">
        <div className="container-x py-16">
          <p className="eyebrow mb-2">How it works</p>
          <h2 className="text-3xl">{whatsapp ? 'From order to reading, in three steps' : 'From checkout to reading in under a minute'}</h2>
          <ol className="mt-10 grid gap-8 md:grid-cols-3">
            {[
              [
                'Pick your e-book',
                `Read the free excerpt, then tap “${whatsapp ? 'Order' : 'Download'} E-Book” to add it to your order bag.`,
              ],
              whatsapp
                ? ['Send your order on WhatsApp', 'One tap sends us your order. We confirm payment with you there. No delivery address or shipping fees.']
                : ['Pay online', 'Pay securely by card in your currency. No delivery address or shipping fees.'],
              ['Download & read', `Your personalised PDF is ready on your order page and by email. Links last ${days} days and can be renewed any time.`],
            ].map(([title, text], i) => (
              <li key={title} className="relative flex gap-4">
                <span className="flex h-10 w-10 flex-none items-center justify-center rounded-full bg-ink font-mono text-sm text-paper">{i + 1}</span>
                <div>
                  <h3 className="text-xl">{title}</h3>
                  <p className="mt-1.5 text-muted">{text}</p>
                </div>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* E-book vs print */}
      <section className="section">
        <div className="container-x grid gap-6 md:grid-cols-2">
          <div className="rounded-2xl bg-[#1b2742] p-8 text-paper sm:p-10">
            <p className="eyebrow mb-3 text-ochre-soft">E-books</p>
            <h2 className="text-2xl text-paper sm:text-3xl">For individual students, teachers and readers abroad</h2>
            <ul className="mt-6 space-y-2.5 text-[15px] text-paper/80">
              <li>• {whatsapp ? 'Emailed to you, no shipping wait' : 'Instant access, no shipping wait'}</li>
              <li>• One personal copy per buyer</li>
              <li>• Study anywhere on your own device</li>
            </ul>
            <a href="#library" className="btn-primary mt-8">Browse e-books</a>
          </div>
          <div className="card p-8 sm:p-10">
            <p className="eyebrow mb-3">Printed books</p>
            <h2 className="text-2xl sm:text-3xl">For schools ordering class sets</h2>
            <ul className="mt-6 space-y-2.5 text-[15px] text-muted">
              <li>• Bulk discounts from 20 copies, applied automatically</li>
              <li>• Pro-forma invoice for your bursar in one step</li>
              <li>• Delivery arranged to your school</li>
            </ul>
            <Link href="/books" className="btn-dark mt-8">Go to the bulk bookshop</Link>
          </div>
        </div>
      </section>

      {/* FAQ */}
      <section className="section pt-0">
        <div className="container-x grid gap-10 lg:grid-cols-12">
          <div className="lg:col-span-4">
            <p className="eyebrow mb-2">Questions</p>
            <h2 className="text-3xl">E-book FAQs</h2>
            <p className="mt-3 text-muted">
              Something else? <Link href="/contact" className="font-semibold text-ink underline underline-offset-4">Contact us</Link>.
            </p>
          </div>
          <div className="divide-y divide-line border-y border-line lg:col-span-8">
            {faqs.map(([q, a]) => (
              <details key={q} className="group py-5">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-semibold text-ink [&::-webkit-details-marker]:hidden">
                  {q}
                  <span className="flex h-7 w-7 flex-none items-center justify-center rounded-full border border-line text-lg leading-none transition-transform group-open:rotate-45" aria-hidden>+</span>
                </summary>
                <p className="mt-3 max-w-2xl text-muted">{a}</p>
              </details>
            ))}
          </div>
        </div>
      </section>
    </>
  )
}
