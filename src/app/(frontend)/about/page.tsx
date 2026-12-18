import type { Metadata } from 'next'
import Image from 'next/image'
import { imageSrc } from '@/lib/image-src'
import Link from 'next/link'

import { RichText } from '@/components/RichText'
import { Check, PageHeader } from '@/components/ui'
import { getSettings } from '@/lib/data'
import type { Media } from '@/payload-types'

export const metadata: Metadata = {
  title: 'About',
  description: 'About the English examiner and author behind the Okoro Series.',
}

export default async function AboutPage() {
  const settings = await getSettings()
  const portrait = typeof settings.portrait === 'object' ? (settings.portrait as Media | null) : null

  return (
    <>
      <PageHeader eyebrow="About" title={settings.authorName} intro={settings.authorTitle} />
      <section className="section">
        <div className="container-x grid gap-12 lg:grid-cols-[1fr_1.6fr]">
          <div>
            {portrait?.url ? (
              <div className="relative aspect-[4/5] overflow-hidden rounded-xl">
                <Image src={imageSrc(portrait.url)} alt={portrait.alt || settings.authorName} fill className="object-cover" sizes="(min-width: 1024px) 35vw, 100vw" />
              </div>
            ) : (
              <div className="flex aspect-[4/5] items-center justify-center rounded-xl bg-paper-deep text-sm text-muted">
                Portrait photo — upload in Site settings
              </div>
            )}
            {(settings.credentials ?? []).length > 0 && (
              <div className="card mt-6 p-6">
                <p className="eyebrow mb-3">Credentials</p>
                <ul className="space-y-2.5 text-[15px]">
                  {settings.credentials!.map((c) => (
                    <li key={c.id ?? c.text} className="flex gap-2"><Check />{c.text}</li>
                  ))}
                </ul>
              </div>
            )}
          </div>
          <div>
            {settings.bio ? (
              <RichText data={settings.bio} />
            ) : (
              <p className="text-lg leading-relaxed">{settings.shortBio}</p>
            )}
            <div className="mt-10 flex flex-wrap gap-3">
              <Link href="/talks#book" className="btn-primary">Book a talk</Link>
              <Link href="/books" className="btn-outline">See the books</Link>
            </div>
          </div>
        </div>
      </section>
    </>
  )
}
