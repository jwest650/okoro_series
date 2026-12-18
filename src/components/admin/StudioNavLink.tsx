'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'

import './studio.scss'

/** Sidebar link to the Author Studio page, above the collection groups. */
export function StudioNavLink() {
  const active = usePathname()?.startsWith('/admin/studio')
  return (
    <Link href="/admin/studio" className={`studio-nav-link${active ? ' studio-nav-link--active' : ''}`} prefetch={false}>
      <span aria-hidden>✎</span> Author Studio
    </Link>
  )
}
