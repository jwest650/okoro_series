import { ImageResponse } from 'next/og'

import { ogFonts } from '@/lib/og-fonts'

export const size = { width: 180, height: 180 }
export const contentType = 'image/png'

/** Home-screen icon for iPhone / iPad: the "OS" monogram. */
export default async function AppleIcon() {
  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          background: '#14213d',
          color: '#faf8f5',
          fontFamily: 'Playfair Display',
        }}
      >
        <div style={{ fontSize: 92, fontWeight: 700, letterSpacing: -4 }}>OS</div>
        <div style={{ width: 96, height: 8, marginTop: 6, borderRadius: 4, background: '#d97706' }} />
      </div>
    ),
    { ...size, fonts: await ogFonts() },
  )
}
