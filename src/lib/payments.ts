import crypto from 'crypto'
import Stripe from 'stripe'

import type { Order } from '@/payload-types'

import { toMinorUnits } from './currency'
import { orderUrl, siteUrl } from './site'

// ---------- Stripe (USD and other international currencies) ----------

let stripeClient: Stripe | null = null

export function stripe(): Stripe | null {
  const key = process.env.STRIPE_SECRET_KEY
  if (!key) return null
  stripeClient ??= new Stripe(key)
  return stripeClient
}

export async function createStripeCheckout(order: Order): Promise<string> {
  const client = stripe()
  if (!client) throw new Error('Stripe is not configured')
  const session = await client.checkout.sessions.create({
    mode: 'payment',
    customer_email: order.customer.email,
    client_reference_id: String(order.id),
    metadata: { orderId: String(order.id), orderNumber: order.orderNumber },
    line_items: order.items.map((item) => ({
      quantity: 1,
      price_data: {
        currency: order.currency.toLowerCase(),
        unit_amount: toMinorUnits(item.lineTotal),
        product_data: {
          name: `${item.title} (${item.format === 'ebook' ? 'Ebook' : `Print × ${item.quantity}`})`,
          description: item.discountPercent ? `Includes ${item.discountPercent}% bulk discount` : undefined,
        },
      },
    })),
    success_url: `${orderUrl(order.id, order.downloadVersion)}&paid=1`,
    cancel_url: siteUrl('/cart?cancelled=1'),
  })
  if (!session.url) throw new Error('Stripe did not return a checkout URL')
  return session.url
}

// ---------- Paystack (Naira and other African currencies) ----------

const PAYSTACK_API = 'https://api.paystack.co'

export function paystackConfigured(): boolean {
  return Boolean(process.env.PAYSTACK_SECRET_KEY)
}

async function paystackRequest<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${PAYSTACK_API}${path}`, {
    ...init,
    headers: {
      Authorization: `Bearer ${process.env.PAYSTACK_SECRET_KEY}`,
      'Content-Type': 'application/json',
      ...init?.headers,
    },
    cache: 'no-store',
  })
  const json = (await res.json()) as { status: boolean; message: string; data: T }
  if (!res.ok || !json.status) throw new Error(`Paystack: ${json.message || res.statusText}`)
  return json.data
}

export async function createPaystackCheckout(order: Order): Promise<string> {
  const data = await paystackRequest<{ authorization_url: string }>('/transaction/initialize', {
    method: 'POST',
    body: JSON.stringify({
      email: order.customer.email,
      amount: toMinorUnits(order.total),
      currency: order.currency,
      reference: order.orderNumber,
      callback_url: siteUrl(`/api/payments/paystack/callback`),
      metadata: { orderId: String(order.id), orderNumber: order.orderNumber },
    }),
  })
  return data.authorization_url
}

export type PaystackTransaction = {
  status: 'success' | 'failed' | 'abandoned' | string
  reference: string
  amount: number
  currency: string
}

export function verifyPaystackTransaction(reference: string): Promise<PaystackTransaction> {
  return paystackRequest<PaystackTransaction>(`/transaction/verify/${encodeURIComponent(reference)}`)
}

export function verifyPaystackSignature(rawBody: string, signature: string | null): boolean {
  const key = process.env.PAYSTACK_SECRET_KEY
  if (!key || !signature) return false
  const expected = crypto.createHmac('sha512', key).update(rawBody).digest('hex')
  const a = Buffer.from(expected)
  const b = Buffer.from(signature)
  return a.length === b.length && crypto.timingSafeEqual(a, b)
}
