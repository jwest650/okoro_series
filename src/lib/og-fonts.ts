import { readFile } from 'node:fs/promises'
import path from 'node:path'

const dir = path.join(process.cwd(), 'src/assets/fonts')

/** Brand fonts for next/og images (share pictures and the app icon). */
export async function ogFonts() {
  const [serif, sans] = await Promise.all([
    readFile(path.join(dir, 'PlayfairDisplay-Bold.ttf')),
    readFile(path.join(dir, 'PlusJakartaSans-Medium.ttf')),
  ])
  return [
    { name: 'Playfair Display', data: serif, weight: 700 as const, style: 'normal' as const },
    { name: 'Plus Jakarta Sans', data: sans, weight: 500 as const, style: 'normal' as const },
  ]
}
