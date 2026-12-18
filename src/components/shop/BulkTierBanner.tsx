import { tierRanges, type Tier } from '@/lib/pricing'

import { SHOP_COPY } from './shared'

/** Horizontal incentive bar above the book grid, built from the live tiers. */
export function BulkTierBanner({ tiers }: { tiers: Tier[] }) {
  const ranges = tierRanges(tiers)
  return (
    <div className="relative overflow-hidden rounded-xl bg-ink px-5 py-4 text-paper sm:px-6">
      <div className="absolute inset-y-0 left-0 w-1.5 bg-ochre" aria-hidden />
      <div className="flex flex-col gap-3 xl:flex-row xl:items-center xl:justify-between xl:gap-6">
        <p className="flex items-center gap-3 text-[15px] font-semibold xl:whitespace-nowrap">
          <svg viewBox="0 0 24 24" className="h-6 w-6 flex-none text-ochre-soft" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden>
            <path d="M3 7h11v9H3zM14 10h4l3 3v3h-7z" strokeLinejoin="round" />
            <circle cx="7" cy="17.5" r="1.8" />
            <circle cx="17" cy="17.5" r="1.8" />
          </svg>
          {SHOP_COPY.bannerLead}:
        </p>
        <ul className="flex flex-wrap items-center gap-2 text-sm xl:flex-nowrap">
          {ranges.map((r) => (
            <li key={r.minQuantity}>
              <span className="block whitespace-nowrap rounded-full border border-paper/20 bg-white/5 px-3 py-1">
                {r.label} <strong className="text-ochre-soft">({r.discountPercent}% Off)</strong>
              </span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  )
}
