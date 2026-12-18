import type { Metadata } from 'next'
import { JetBrains_Mono, Playfair_Display, Plus_Jakarta_Sans } from 'next/font/google'
import React from 'react'

import { CartProvider } from '@/components/cart/CartProvider'
import { OrderBagDrawer } from '@/components/cart/OrderBagDrawer'
import { Footer } from '@/components/layout/Footer'
import { Header, UtilityBar } from '@/components/layout/Header'
import { RefCapture } from '@/components/RefCapture'
import { WhatsAppButton } from '@/components/WhatsAppButton'
import { checkoutModeOf } from '@/lib/checkout-mode'
import { getSettings } from '@/lib/data'
import { siteUrl } from '@/lib/site'

import './styles.css'

const playfair = Playfair_Display({ subsets: ['latin'], variable: '--font-playfair', display: 'swap' })
const jakarta = Plus_Jakarta_Sans({ subsets: ['latin'], variable: '--font-jakarta', display: 'swap' })
const jetbrains = JetBrains_Mono({ subsets: ['latin'], variable: '--font-jetbrains', display: 'swap' })

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl()),
  title: {
    default: 'Okoro Series — English examiner, books & pre-exam talks',
    template: '%s — Okoro Series',
  },
  description:
    'Book an experienced English examiner for pre-exam talks, order the Okoro Series English books and past questions in bulk, or buy the ebooks.',
  openGraph: { siteName: 'Okoro Series', type: 'website', locale: 'en_GB' },
  twitter: { card: 'summary_large_image' },
}

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const settings = await getSettings()
  return (
    <html lang="en" className={`${playfair.variable} ${jakarta.variable} ${jetbrains.variable}`}>
      <body className="flex min-h-screen flex-col">
        <CartProvider checkoutMode={checkoutModeOf(settings)}>
          <RefCapture />
          <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:top-2 focus:left-2 focus:z-50 focus:bg-white focus:p-2">
            Skip to content
          </a>
          <UtilityBar announcement={settings.announcement} link={settings.announcementLink} />
          <Header />
          <main id="main" className="flex-1">
            {children}
          </main>
          <Footer />
          <WhatsAppButton />
          <OrderBagDrawer deliveryNote={settings.deliveryNote} />
        </CartProvider>
      </body>
    </html>
  )
}
