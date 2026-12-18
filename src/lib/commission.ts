/**
 * Agent commission tiers. The rate on an order is the higher of:
 *  - the agent's own tier (set by an admin, e.g. Country Lead = 25% on everything), and
 *  - the tier the order's size reaches (printed copies in that order).
 * An admin can also set a fixed rate on an agent, which overrides both.
 */
export const COMMISSION_TIERS = [
  { key: 'standard', name: 'Standard', rate: 15, minCopies: 20, label: 'Starter orders', range: '20–49 copies' },
  { key: 'regional', name: 'Regional Partner', rate: 20, minCopies: 50, label: 'School adoptions', range: '50–149 copies' },
  { key: 'lead', name: 'Country Lead', rate: 25, minCopies: 150, label: 'Exclusive Country Lead', range: '150+ copies/month' },
] as const

export type CommissionTierKey = (typeof COMMISSION_TIERS)[number]['key']
export type CommissionTier = (typeof COMMISSION_TIERS)[number]

export const BASE_TIER = COMMISSION_TIERS[0]
export const MAX_COMMISSION_RATE = COMMISSION_TIERS[COMMISSION_TIERS.length - 1].rate

/** The tier a number of copies reaches (anything below the first tier earns the base rate). */
export function tierForCopies(copies: number): CommissionTier {
  let tier: CommissionTier = BASE_TIER
  for (const t of COMMISSION_TIERS) if (copies >= t.minCopies) tier = t
  return tier
}

export function tierByKey(key: string | null | undefined): CommissionTier {
  return COMMISSION_TIERS.find((t) => t.key === key) ?? BASE_TIER
}

export function nextTier(tier: CommissionTier): CommissionTier | null {
  const i = COMMISSION_TIERS.findIndex((t) => t.key === tier.key)
  return COMMISSION_TIERS[i + 1] ?? null
}

/** Commission percent for one order referred by an agent. */
export function commissionRateFor(
  agent: { commissionRate?: number | null; commissionTier?: string | null },
  printCopies: number,
): number {
  if (typeof agent.commissionRate === 'number') return agent.commissionRate
  return Math.max(tierByKey(agent.commissionTier).rate, tierForCopies(printCopies).rate)
}
