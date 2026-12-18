import type { Metadata } from 'next'
import Link from 'next/link'

import { PageHeader } from '@/components/ui'
import { getSettings } from '@/lib/data'
import { whatsappLink } from '@/lib/site'

export const metadata: Metadata = { title: 'Contact' }

export default async function ContactPage() {
  const settings = await getSettings()
  const wa = whatsappLink(settings.whatsapp, 'Hello, I have a question about the Okoro Series.')

  const channels = [
    wa && { label: 'WhatsApp', value: 'Chat with us', href: wa, note: 'Fastest response' },
    settings.email && { label: 'Email', value: settings.email, href: `mailto:${settings.email}` },
    settings.phone && { label: 'Phone', value: settings.phone, href: `tel:${settings.phone.replace(/\s/g, '')}` },
  ].filter(Boolean) as { label: string; value: string; href: string; note?: string }[]

  return (
    <>
      <PageHeader eyebrow="Contact" title="Get in touch" intro="Questions about talks, bulk orders, ebooks or the agent programme — we are happy to help." />
      <section className="section">
        <div className="container-x grid gap-10 lg:grid-cols-2">
          <div className="grid gap-4">
            {channels.length ? (
              channels.map((c) => (
                <a key={c.label} href={c.href} target={c.href.startsWith('http') ? '_blank' : undefined} rel="noopener noreferrer" className="card flex items-center justify-between p-6 hover:shadow-md">
                  <div>
                    <p className="text-sm text-muted">{c.label}</p>
                    <p className="mt-1 text-xl font-semibold">{c.value}</p>
                  </div>
                  {c.note && <span className="rounded-full bg-forest/10 px-3 py-1 text-xs font-medium text-forest">{c.note}</span>}
                </a>
              ))
            ) : (
              <p className="text-muted">Contact details coming soon.</p>
            )}
          </div>
          <div className="card p-7">
            <h2 className="text-2xl">Looking for something specific?</h2>
            <ul className="mt-5 space-y-4">
              <li><Link href="/talks#book" className="font-semibold underline decoration-pen underline-offset-4">Book a talk for your school →</Link></li>
              <li><Link href="/books" className="font-semibold underline decoration-pen underline-offset-4">Order books (bulk discounts automatic) →</Link></li>
              <li><Link href="/agents#find" className="font-semibold underline decoration-pen underline-offset-4">Find an agent in your country →</Link></li>
              <li><Link href="/agents#apply" className="font-semibold underline decoration-pen underline-offset-4">Become an agent →</Link></li>
            </ul>
          </div>
        </div>
      </section>
    </>
  )
}
