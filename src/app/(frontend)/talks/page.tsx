import type { Metadata } from 'next'

import { PageHeader } from '@/components/ui'
import { ExamChips, TALKS_COPY, toSessionFormats } from '@/components/talks/shared'
import { TalkBookingEngine } from '@/components/talks/TalkBookingEngine'
import { getTalkPackages } from '@/lib/data'

export const metadata: Metadata = {
  title: 'Pre-final exam talks & lectures',
  description:
    'Book an experienced English examiner for pre-final exam clinics for WASSCE, NECO, BECE and IGCSE candidates, and marking workshops for English teachers — in person or live online.',
}

export default async function TalksPage({ searchParams }: { searchParams: Promise<{ package?: string }> }) {
  const [{ package: packageParam }, packages] = await Promise.all([searchParams, getTalkPackages()])

  return (
    <>
      <PageHeader eyebrow={TALKS_COPY.eyebrow} title={TALKS_COPY.heading} intro={TALKS_COPY.intro}>
        <ExamChips />
      </PageHeader>

      <section id="book" className="section scroll-mt-[72px]">
        <div className="container-x">
          <TalkBookingEngine formats={toSessionFormats(packages)} defaultFormat={packageParam} showHeading={false} />
        </div>
      </section>

      <section className="border-y border-line bg-white">
        <div className="container-x grid gap-10 py-16 md:grid-cols-3">
          {[
            ['1. Availability check', 'We check the calendar against your preferred date or exam window.'],
            ['2. Tailored proposal', 'Format, logistics, focus areas and fee, usually within two working days.'],
            ['3. Confirm & reserve', 'The weeks before final exams book up first, so request early. Bulk book orders can be delivered on the day.'],
          ].map(([title, text]) => (
            <div key={title}>
              <h3 className="text-xl">{title}</h3>
              <p className="mt-2 text-muted">{text}</p>
            </div>
          ))}
        </div>
      </section>
    </>
  )
}
