'use client'

import { useRouter } from 'next/navigation'
import { useTransition } from 'react'

import { simulatePayment } from '@/app/(frontend)/actions/checkout'

export function SimulatePaymentButton({ orderId, token }: { orderId: number; token: string }) {
  const router = useRouter()
  const [pending, start] = useTransition()
  return (
    <button
      type="button"
      className="btn-primary mt-3"
      disabled={pending}
      onClick={() =>
        start(async () => {
          await simulatePayment(orderId, token)
          router.refresh()
        })
      }
    >
      {pending ? 'Processing…' : 'Simulate successful payment'}
    </button>
  )
}
