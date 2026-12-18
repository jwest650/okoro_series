'use client'

import { useState } from 'react'

import { useCart } from '@/components/cart/CartProvider'
import { COMMISSION_TIERS, tierForCopies } from '@/lib/commission'
import { CURRENCIES, CURRENCY_ORDER, formatMoney, type CurrencyCode } from '@/lib/currency'
import { discountFor, round, type Tier } from '@/lib/pricing'

const MIN = 20
const MAX = 500
const pct = (v: number) => ((v - MIN) / (MAX - MIN)) * 100

/**
 * Monthly copies slider → commission tier and estimated payout. Uses the same
 * tiers and bulk discounts as checkout: commission is a share of what schools pay.
 */
export function CommissionEstimator({
  avgPrice,
  bulkTiers,
}: {
  avgPrice: Partial<Record<CurrencyCode, number>>
  bulkTiers: Tier[]
}) {
  const { currency: selected, setCurrency } = useCart()
  const currencies = CURRENCY_ORDER.filter((c) => avgPrice[c])
  const currency: CurrencyCode = avgPrice[selected] ? selected : (currencies[0] ?? 'USD')
  const [copies, setCopies] = useState(60)

  const tier = tierForCopies(copies)
  const price = avgPrice[currency] ?? 0
  const gross = round(price * copies, currency)
  const discount = discountFor(copies, bulkTiers)
  const net = round(gross * (1 - discount / 100), currency)
  const payout = round((net * tier.rate) / 100, currency)

  return (
    <div className="relative overflow-hidden rounded-2xl bg-forest p-6 text-paper shadow-[0_30px_60px_-34px_rgba(31,57,45,.9)] sm:p-8">
      <div className="absolute inset-0 opacity-60 [background:radial-gradient(80%_60%_at_100%_0%,rgba(217,119,6,.22),transparent_70%)]" aria-hidden />
      <div className="relative">
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-ochre-soft">Commission estimator</p>
            <h3 className="mt-1 text-2xl text-paper">What could you earn each month?</h3>
          </div>
          <select
            value={currency}
            onChange={(e) => setCurrency(e.target.value as CurrencyCode)}
            aria-label="Currency"
            className="rounded-md border border-white/20 bg-white/10 px-2 py-1.5 text-sm text-paper [&>option]:text-ink"
          >
            {currencies.map((c) => (
              <option key={c} value={c}>{CURRENCIES[c].label}</option>
            ))}
          </select>
        </div>

        {/* Slider */}
        <div className="mt-8">
          <div className="flex items-baseline justify-between">
            <label htmlFor="monthly-copies" className="text-sm text-paper/80">Monthly copies sold</label>
            <output htmlFor="monthly-copies" className="font-display text-3xl text-paper">
              {copies}
              <span className="ml-1 font-sans text-sm text-paper/60">copies</span>
            </output>
          </div>
          <div className="relative mt-4">
            <input
              id="monthly-copies"
              type="range"
              min={MIN}
              max={MAX}
              step={1}
              value={copies}
              onChange={(e) => setCopies(Number(e.target.value))}
              aria-valuetext={`${copies} copies a month, ${tier.name} tier, ${tier.rate}% commission`}
              className="estimator-range w-full"
              style={{ ['--fill' as string]: `${pct(copies)}%` }}
            />
            {/* Tier thresholds */}
            <div className="relative mt-1 h-5 font-mono text-[10px] text-paper/50" aria-hidden>
              {COMMISSION_TIERS.slice(1).map((t) => (
                <span key={t.key} className="absolute -translate-x-1/2" style={{ left: `${pct(t.minCopies)}%` }}>
                  {t.minCopies}
                </span>
              ))}
              <span className="absolute right-0">{MAX}</span>
            </div>
          </div>
        </div>

        {/* Tier ladder */}
        <ol className="mt-5 grid grid-cols-3 gap-2" aria-label="Commission tiers">
          {COMMISSION_TIERS.map((t) => {
            const active = t.key === tier.key
            return (
              <li
                key={t.key}
                aria-current={active ? 'step' : undefined}
                className={`rounded-lg border p-3 transition-colors ${
                  active ? 'border-ochre bg-ochre text-ink' : 'border-white/15 bg-white/5 text-paper/70'
                }`}
              >
                <p className={`font-display text-2xl leading-none ${active ? 'text-ink' : 'text-paper'}`}>{t.rate}%</p>
                <p className="mt-1.5 text-[12px] font-semibold leading-tight">{t.name}</p>
                <p className={`mt-0.5 text-[11px] leading-tight ${active ? 'text-ink/70' : 'text-paper/50'}`}>{t.range}</p>
              </li>
            )
          })}
        </ol>

        {/* Payout */}
        <div className="mt-6 rounded-xl bg-paper p-5 text-ink" aria-live="polite">
          <p className="text-sm text-muted">Estimated monthly payout</p>
          <p className="font-display text-[2.6rem] leading-tight text-ink">{formatMoney(payout, currency)}</p>
          <dl className="mt-3 space-y-1 border-t border-line pt-3 text-[13px] text-muted">
            <div className="flex justify-between gap-3">
              <dt>{copies} copies × {formatMoney(price, currency)} average price</dt>
              <dd className="font-mono text-charcoal">{formatMoney(gross, currency)}</dd>
            </div>
            {discount > 0 && (
              <div className="flex justify-between gap-3">
                <dt>Less {discount}% school bulk discount</dt>
                <dd className="font-mono text-charcoal">{formatMoney(net, currency)}</dd>
              </div>
            )}
            <div className="flex justify-between gap-3 font-semibold text-ink">
              <dt>Your {tier.rate}% {tier.name} commission</dt>
              <dd className="font-mono">{formatMoney(payout, currency)}</dd>
            </div>
          </dl>
        </div>
        <p className="mt-3 text-xs text-paper/55">
          An estimate based on average printed-book prices. Actual commission depends on the books and order sizes your schools choose.
        </p>
      </div>
    </div>
  )
}
