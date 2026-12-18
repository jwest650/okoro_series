import type { Metadata } from 'next'

import { CartView } from '@/components/cart/CartView'
import { getSettings } from '@/lib/data'

export const metadata: Metadata = { title: 'Order bag', robots: { index: false } }

export default async function CartPage({ searchParams }: { searchParams: Promise<{ cancelled?: string }> }) {
  const [{ cancelled }, settings] = await Promise.all([searchParams, getSettings()])
  return (
    <section className="section pt-12">
      <div className="container-x">
        <CartView deliveryNote={settings.deliveryNote} cancelled={cancelled === '1'} />
      </div>
    </section>
  )
}
