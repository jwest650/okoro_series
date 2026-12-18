'use client'

import { JetBrains_Mono, Playfair_Display, Plus_Jakarta_Sans } from 'next/font/google'
import type { ReactNode } from 'react'

const playfair = Playfair_Display({ subsets: ['latin'], display: 'swap' })
const jakarta = Plus_Jakarta_Sans({ subsets: ['latin'], display: 'swap' })
const jetbrains = JetBrains_Mono({ subsets: ['latin'], display: 'swap' })

/**
 * Admin provider: gives the admin the website's fonts (self-hosted by Next.js)
 * by pointing Payload's font variables at them.
 */
export function AdminFonts({ children }: { children?: ReactNode }) {
  return (
    <>
      <style>{`:root{--font-body:${jakarta.style.fontFamily},system-ui,sans-serif;--font-serif:${playfair.style.fontFamily},Georgia,serif;--font-mono:${jetbrains.style.fontFamily},ui-monospace,monospace;--okoro-display:${playfair.style.fontFamily},Georgia,serif}`}</style>
      {children}
    </>
  )
}
