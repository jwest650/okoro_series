'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'

import './studio.scss'

const LINKS = [
  { href: '/admin/studio', icon: '✎', label: 'Author Studio' },
  { href: '/admin/commissions', icon: '₵', label: 'Commissions' },
]

/** Sidebar links to the custom admin pages, above the collection groups. */
export function StudioNavLink() {
  const path = usePathname()
  return (
    <>
      {LINKS.map((l) => {
        const active = path?.startsWith(l.href)
        return (
          <Link key={l.href} href={l.href} className={`studio-nav-link${active ? ' studio-nav-link--active' : ''}`} prefetch={false}>
            <span aria-hidden>{l.icon}</span> {l.label}
          </Link>
        )
      })}
    </>
  )
}
