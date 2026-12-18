import type { Metadata } from 'next'
import Link from 'next/link'

import { DESK_COPY, DeskSection } from '@/components/desk/DeskSection'
import { getPosts } from '@/lib/data'

export const metadata: Metadata = {
  title: 'The Examiner’s Desk',
  description: 'Short exam tips, marking insights and tour & book news from an experienced English examiner.',
}

export default async function InsightsPage() {
  const posts = await getPosts(100)

  return (
    <>
      <section className="border-b border-line bg-paper-deep/50">
        <div className="container-x grid gap-8 py-14 sm:py-20 lg:grid-cols-12 lg:items-end">
          <div className="lg:col-span-8">
            <p className="eyebrow mb-3">{DESK_COPY.eyebrow}</p>
            <h1 className="max-w-3xl text-4xl leading-[1.08] sm:text-5xl">{DESK_COPY.heading}</h1>
            <p className="mt-5 max-w-2xl text-lg leading-relaxed text-muted">
              Short notes from the marking room: what earns and loses marks, what examiners are seeing this season, and where the
              pre-final tour is heading next.
            </p>
          </div>
          <div className="rounded-xl border border-line bg-white p-5 text-sm lg:col-span-4">
            <p className="font-semibold text-ink">For teachers</p>
            <p className="mt-1 text-muted">
              Want these notes delivered as a session for your department?{' '}
              <Link href="/talks#book" className="font-semibold text-ink underline underline-offset-4">Book a marking workshop</Link>.
            </p>
          </div>
        </div>
      </section>
      <section className="section pt-10">
        <div className="container-x">
          <DeskSection posts={posts} />
        </div>
      </section>
    </>
  )
}
