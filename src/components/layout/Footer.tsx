import Link from 'next/link'

import { getSettings } from '@/lib/data'
import { whatsappLink } from '@/lib/site'

export async function Footer() {
  const settings = await getSettings()
  const wa = whatsappLink(settings.whatsapp)

  return (
    <footer className="print:hidden bg-ink text-paper/80">
      <div className="container-x grid gap-10 py-14 sm:grid-cols-2 lg:grid-cols-4">
        <div className="lg:col-span-2">
          <p className="font-display text-2xl font-bold tracking-[0.06em] text-paper">
            OKORO <span className="text-ochre">SERIES</span>
          </p>
          <p className="mt-1 text-xs text-paper/60">English Language &amp; Examiner Publications</p>
          <p className="mt-3 max-w-sm text-sm leading-relaxed">
            {settings.authorName} — {settings.authorTitle}. Exam-focused English books, past questions and
            pre-exam talks for schools.
          </p>
        </div>

        <div>
          <p className="eyebrow mb-3 text-ochre">Explore</p>
          <ul className="space-y-2 text-sm">
            <li><Link href="/talks" className="hover:text-paper">Book a talk</Link></li>
            <li><Link href="/books" className="hover:text-paper">Bookshop</Link></li>
            <li><Link href="/ebooks" className="hover:text-paper">Ebooks</Link></li>
            <li><Link href="/insights" className="hover:text-paper">Examiner’s Desk</Link></li>
            <li><Link href="/agents" className="hover:text-paper">Become an agent</Link></li>
            <li><Link href="/agents/login" className="hover:text-paper">Agent login</Link></li>
          </ul>
        </div>

        <div>
          <p className="eyebrow mb-3 text-ochre">Contact</p>
          <ul className="space-y-2 text-sm">
            {settings.email && (
              <li><a href={`mailto:${settings.email}`} className="hover:text-paper">{settings.email}</a></li>
            )}
            {settings.phone && (
              <li><a href={`tel:${settings.phone.replace(/\s/g, '')}`} className="hover:text-paper">{settings.phone}</a></li>
            )}
            {wa && (
              <li><a href={wa} className="hover:text-paper" target="_blank" rel="noopener noreferrer">WhatsApp</a></li>
            )}
            {(settings.socials ?? []).map((s) => (
              <li key={s.id ?? s.url}>
                <a href={s.url} className="hover:text-paper" target="_blank" rel="noopener noreferrer">{s.platform}</a>
              </li>
            ))}
            <li><Link href="/contact" className="hover:text-paper">Contact page</Link></li>
          </ul>
        </div>
      </div>
      <div className="border-t border-white/10">
        <div className="container-x flex flex-col gap-2 py-5 text-xs text-paper/50 sm:flex-row sm:justify-between">
          <p className="flex items-center gap-3">
            <span>© {new Date().getFullYear()} Okoro Series. All rights reserved.</span>
            <Link
              href="/admin"
              prefetch={false}
              rel="nofollow"
              className="inline-flex items-center gap-1 text-paper/35 transition-colors hover:text-paper/80"
              title="Author Portal"
            >
              <svg aria-hidden viewBox="0 0 16 16" className="size-3" fill="none" stroke="currentColor" strokeWidth="1.5">
                <rect x="3" y="7" width="10" height="7" rx="1.5" />
                <path d="M5.5 7V5a2.5 2.5 0 0 1 5 0v2" />
              </svg>
              Author Portal
            </Link>
          </p>
          <p>Ebooks are licensed for personal use and stamped with the buyer&apos;s details.</p>
        </div>
      </div>
    </footer>
  )
}
