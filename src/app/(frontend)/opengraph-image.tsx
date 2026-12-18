import { ImageResponse } from 'next/og'

import { ogFonts } from '@/lib/og-fonts'

export const alt = 'Okoro Series — English examiner, books and pre-exam talks'
export const size = { width: 1200, height: 630 }
export const contentType = 'image/png'

/**
 * The picture shown when a page is shared on WhatsApp, Facebook, X or
 * LinkedIn (pages with their own cover, like a book, use that instead).
 */
export default async function OpengraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          padding: '72px 80px',
          background: '#14213d',
          color: '#faf8f5',
          fontFamily: 'Playfair Display',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 20 }}>
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              width: 72,
              height: 72,
              borderRadius: 16,
              border: '3px solid #d97706',
              fontSize: 34,
              fontWeight: 700,
            }}
          >
            OS
          </div>
          <div style={{ fontSize: 28, letterSpacing: 8, color: '#fcd9a8', fontFamily: 'Plus Jakarta Sans' }}>OKORO SERIES</div>
        </div>
        <div style={{ display: 'flex', flexDirection: 'column' }}>
          <div style={{ fontSize: 68, fontWeight: 700, lineHeight: 1.1, maxWidth: 980 }}>
            Learn English from the examiner who marks the papers.
          </div>
          <div style={{ marginTop: 28, fontSize: 30, color: 'rgba(250,248,245,0.75)', fontFamily: 'Plus Jakarta Sans' }}>
            Pre-exam talks · Books & past questions · E-books
          </div>
        </div>
        <div style={{ display: 'flex', height: 10, width: 220, borderRadius: 5, background: '#b91c1c' }} />
      </div>
    ),
    { ...size, fonts: await ogFonts() },
  )
}
