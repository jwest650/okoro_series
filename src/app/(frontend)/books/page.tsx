import type { Metadata } from 'next'
import Link from 'next/link'

import { BookCatalog } from '@/components/shop/BookCatalog'
import { BulkTierBanner } from '@/components/shop/BulkTierBanner'
import { SHOP_COPY, toShopBooks } from '@/components/shop/shared'
import { PageHeader } from '@/components/ui'
import { getBooks, getSettings } from '@/lib/data'
import { ratesFrom, siteTiers } from '@/lib/pricing'

export const metadata: Metadata = {
  title: 'Bulk Bookshop',
  description:
    'Order Okoro Series English textbooks and annotated past questions for your school or bookstore, with bulk discounts applied automatically.',
}

export default async function BooksPage({ searchParams }: { searchParams: Promise<{ category?: string }> }) {
  const [{ category }, books, settings] = await Promise.all([searchParams, getBooks(), getSettings()])
  const tiers = siteTiers(settings)

  return (
    <>
      <PageHeader
        eyebrow={SHOP_COPY.eyebrow}
        title={SHOP_COPY.heading}
        intro="Order a single copy or a whole class set. Discounts are worked out from the total copies in your order bag, across all titles, and you can generate a pro-forma invoice for your bursar in one step."
      />

      <section className="section pt-10">
        <div className="container-x">
          <BulkTierBanner tiers={tiers} />
          <div className="mt-8">
            <BookCatalog books={toShopBooks(books, ratesFrom(settings))} tiers={tiers} initialCategory={category} syncUrl />
          </div>

          <div className="mt-20 grid gap-6 rounded-xl bg-ink p-8 text-paper sm:p-10 md:grid-cols-[1.5fr_1fr] md:items-center">
            <div>
              <h2 className="text-2xl text-paper sm:text-3xl">Supplying a whole region or a bookstore chain?</h2>
              <p className="mt-3 text-paper/75">
                For very large orders, or to buy through a local agent in your country, get in touch and we will arrange supply and
                delivery directly.
              </p>
            </div>
            <div className="flex flex-wrap gap-3 md:justify-end">
              <Link href="/agents#find" className="btn bg-white text-ink hover:bg-paper">Find a local agent</Link>
              <Link href="/contact" className="btn-outline-light">Contact us</Link>
            </div>
          </div>
        </div>
      </section>
    </>
  )
}
