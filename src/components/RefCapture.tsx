'use client'

import { useEffect } from 'react'

import { REF_COOKIE } from '@/lib/constants'

/**
 * Remembers an agent's referral code for 60 days when a visitor arrives via
 * a link like https://site.com/books?ref=ABC4K2X. The checkout reads the cookie.
 */
export function RefCapture() {
  useEffect(() => {
    const ref = new URLSearchParams(window.location.search).get('ref')
    if (ref && /^[A-Za-z0-9]{4,16}$/.test(ref)) {
      document.cookie = `${REF_COOKIE}=${ref.toUpperCase()}; path=/; max-age=${60 * 60 * 24 * 60}; samesite=lax`
    }
  }, [])
  return null
}
