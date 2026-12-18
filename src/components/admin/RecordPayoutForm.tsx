'use client'

import { toast } from '@payloadcms/ui'
import { useRouter } from 'next/navigation'
import { useState, useTransition } from 'react'

import { recordPayout, type PayoutInput } from './commission-actions'

/** "Mark as paid" form for one agent's owed commission in one currency. */
export function RecordPayoutForm({
  agentId,
  orderIds,
  amountLabel,
  agentName,
}: {
  agentId: string | number
  orderIds: (string | number)[]
  amountLabel: string
  agentName: string
}) {
  const router = useRouter()
  const [open, setOpen] = useState(false)
  const [method, setMethod] = useState<PayoutInput['method']>('bank')
  const [reference, setReference] = useState('')
  const [notifyAgent, setNotifyAgent] = useState(true)
  const [pending, startTransition] = useTransition()

  if (!open) {
    return (
      <button type="button" className="commissions__pay" onClick={() => setOpen(true)}>
        Record payout
      </button>
    )
  }

  function submit(e: React.FormEvent) {
    e.preventDefault()
    startTransition(async () => {
      const res = await recordPayout({ agentId, orderIds, method, reference, notifyAgent })
      if (res.ok) {
        toast.success(`${agentName}: ${res.message}`)
        router.refresh()
      } else {
        toast.error(res.message)
      }
    })
  }

  return (
    <form className="commissions__form" onSubmit={submit}>
      <p className="commissions__form-title">
        Pay <strong>{amountLabel}</strong> to {agentName}
      </p>
      <label>
        <span>Paid by</span>
        <select value={method} onChange={(e) => setMethod(e.target.value as PayoutInput['method'])}>
          <option value="bank">Bank transfer</option>
          <option value="momo">Mobile money</option>
          <option value="cash">Cash</option>
          <option value="other">Other</option>
        </select>
      </label>
      <label>
        <span>Reference (optional)</span>
        <input value={reference} onChange={(e) => setReference(e.target.value)} placeholder="e.g. transfer ID" maxLength={120} />
      </label>
      <label className="commissions__check">
        <input type="checkbox" checked={notifyAgent} onChange={(e) => setNotifyAgent(e.target.checked)} />
        <span>Email the agent a payout notice</span>
      </label>
      <p className="commissions__form-note">Only record this once the money has actually been sent.</p>
      <div className="commissions__form-actions">
        <button type="submit" className="commissions__pay" disabled={pending}>
          {pending ? 'Saving…' : 'Confirm payout'}
        </button>
        <button type="button" className="commissions__cancel" onClick={() => setOpen(false)} disabled={pending}>
          Cancel
        </button>
      </div>
    </form>
  )
}
