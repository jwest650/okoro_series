'use client'

import { MAX_QTY } from '@/components/cart/CartProvider'

/** − [ n ] + with a typeable number in the middle. */
export function QuantityStepper({
  value,
  onChange,
  label,
  size = 'md',
  id,
}: {
  value: number
  onChange: (n: number) => void
  label: string
  size?: 'sm' | 'md'
  id?: string
}) {
  const clamp = (n: number) => Math.min(MAX_QTY, Math.max(1, Math.floor(n) || 1))
  const h = size === 'sm' ? 'h-8' : 'h-10'
  const btn = `flex ${h} w-9 flex-none items-center justify-center text-lg text-ink transition-colors hover:bg-paper-deep disabled:opacity-35`
  return (
    <div className={`inline-flex items-stretch overflow-hidden rounded-md border border-line bg-white ${h}`} role="group" aria-label={label}>
      <button type="button" className={btn} onClick={() => onChange(clamp(value - 1))} disabled={value <= 1} aria-label={`Decrease ${label.toLowerCase()}`}>
        −
      </button>
      <input
        id={id}
        type="number"
        inputMode="numeric"
        min={1}
        max={MAX_QTY}
        value={value}
        onChange={(e) => onChange(clamp(Number(e.target.value)))}
        onFocus={(e) => e.target.select()}
        aria-label={label}
        className={`w-14 border-x border-line text-center font-mono text-sm text-ink [appearance:textfield] focus:outline-2 focus:outline-ochre [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none`}
      />
      <button type="button" className={btn} onClick={() => onChange(clamp(value + 1))} disabled={value >= MAX_QTY} aria-label={`Increase ${label.toLowerCase()}`}>
        +
      </button>
    </div>
  )
}
