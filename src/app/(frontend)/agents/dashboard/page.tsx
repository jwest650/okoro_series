import type { Metadata } from 'next'
import { redirect } from 'next/navigation'

import { logoutAgent } from '@/app/(frontend)/actions/forms'
import { CopyButton } from '@/components/CopyButton'
import { formatDate } from '@/components/ui'
import { COMMISSION_TIERS, nextTier, tierByKey, tierForCopies } from '@/lib/commission'
import { formatMoney, type CurrencyCode } from '@/lib/currency'
import { getBooks, getPayloadClient } from '@/lib/data'
import { getCurrentAgent } from '@/lib/auth'
import { siteUrl } from '@/lib/site'

export const metadata: Metadata = { title: 'Agent dashboard', robots: { index: false } }
export const dynamic = 'force-dynamic'

const COMMISSION_LABEL: Record<string, string> = {
  owed: 'Due to you',
  paid: 'Paid to you',
  void: 'Void',
  none: '—',
}

export default async function AgentDashboard() {
  const agent = await getCurrentAgent()
  if (!agent) redirect('/agents/login')

  const payload = await getPayloadClient()
  const [books, ordersRes] = await Promise.all([
    getBooks(),
    payload.find({
      collection: 'orders',
      where: { agent: { equals: agent.id } },
      sort: '-createdAt',
      limit: 200,
      depth: 0,
      overrideAccess: true,
      select: {
        orderNumber: true,
        status: true,
        currency: true,
        total: true,
        commissionAmount: true,
        commissionStatus: true,
        createdAt: true,
        customer: { organisation: true, country: true },
        items: { format: true, quantity: true },
      },
    }),
  ])
  const orders = ordersRes.docs
  // Tier: the agent's own tier, and this month's printed copies towards the next one.
  const agentTier = tierByKey(agent.commissionTier)
  const monthStart = new Date(Date.UTC(new Date().getUTCFullYear(), new Date().getUTCMonth(), 1)).toISOString()
  const monthCopies = orders
    .filter((o) => ['paid', 'fulfilled'].includes(o.status) && o.createdAt >= monthStart)
    .reduce((n, o) => n + (o.items ?? []).filter((i) => i.format === 'print').reduce((m, i) => m + (i.quantity ?? 0), 0), 0)
  const monthTier = tierForCopies(monthCopies)
  const shownTier = monthTier.rate > agentTier.rate ? monthTier : agentTier
  const upcoming = nextTier(shownTier)
  const fixedRate = typeof agent.commissionRate === 'number' ? agent.commissionRate : null
  // Lands on the bookshop, where visitors can order straight away (the code works on any page).
  const link = siteUrl(`/books?ref=${agent.referralCode}`)

  // Totals per currency, counting only paid orders.
  const totals = new Map<CurrencyCode, { sales: number; owed: number; paid: number; count: number }>()
  for (const o of orders) {
    if (!['paid', 'fulfilled'].includes(o.status)) continue
    const c = o.currency as CurrencyCode
    const t = totals.get(c) ?? { sales: 0, owed: 0, paid: 0, count: 0 }
    t.sales += o.total
    t.count += 1
    if (o.commissionStatus === 'owed') t.owed += o.commissionAmount ?? 0
    if (o.commissionStatus === 'paid') t.paid += o.commissionAmount ?? 0
    totals.set(c, t)
  }
  const pendingCount = orders.filter((o) => o.status === 'pending').length
  const shareText = `Prepare for your English exams with the Okoro Series — books, past questions and ebooks by an experienced examiner: ${link}`
  const wa = `https://wa.me/?text=${encodeURIComponent(shareText)}`

  return (
    <section className="section pt-12">
      <div className="container-x">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="eyebrow mb-2">Agent dashboard</p>
            <h1 className="text-4xl">Welcome, {agent.name.split(' ')[0]}</h1>
            <p className="mt-2 text-muted">
              {agent.country} ·{' '}
              {fixedRate !== null ? (
                <>Commission rate <strong className="text-ink">{fixedRate}%</strong></>
              ) : (
                <>Tier <strong className="text-ink">{agentTier.name} ({agentTier.rate}%)</strong></>
              )}
            </p>
          </div>
          <form action={logoutAgent}>
            <button type="submit" className="btn-outline py-2">Sign out</button>
          </form>
        </div>

        {/* Referral link */}
        <div className="mt-8 rounded-xl bg-ink p-6 text-paper sm:p-8">
          <p className="text-sm text-paper/70">Your referral link</p>
          <div className="mt-2 flex flex-wrap items-center gap-3">
            <code className="rounded-md bg-white/10 font-mono px-3 py-2 text-base break-all sm:text-lg">{link}</code>
            <span className="[&_.btn-outline]:border-paper/30 [&_.btn-outline]:text-paper">
              <CopyButton value={link} label="Copy link" />
            </span>
            <a href={wa} target="_blank" rel="noopener noreferrer" className="btn bg-[#25D366] py-2 text-white">
              Share on WhatsApp
            </a>
          </div>
          <p className="mt-3 text-sm text-paper/70">
            Your code: <strong className="font-mono text-ochre">{agent.referralCode}</strong>. Anyone who orders within 60 days of opening your link is
            credited to you.
          </p>
        </div>

        {/* Commission tier progress */}
        {fixedRate === null && (
          <div className="card mt-8 p-6 sm:p-8">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <p className="text-sm text-muted">Printed copies sold this month</p>
                <p className="font-display text-4xl text-ink">{monthCopies}</p>
              </div>
              <p className="max-w-md text-sm text-muted">
                {upcoming
                  ? `${upcoming.minCopies - monthCopies > 0 ? `${upcoming.minCopies - monthCopies} more copies this month reaches` : 'You have reached'} the ${upcoming.name} level (${upcoming.rate}%). Single orders of ${upcoming.minCopies}+ copies always earn ${upcoming.rate}%.`
                  : 'You are at the top commission tier.'}
              </p>
            </div>
            <ol className="mt-5 grid grid-cols-3 gap-2">
              {COMMISSION_TIERS.map((t) => {
                const reached = t.rate <= shownTier.rate
                return (
                  <li key={t.key} className={`rounded-lg border p-3 ${t.key === shownTier.key ? 'border-forest bg-forest text-paper' : reached ? 'border-forest/40 bg-forest/5' : 'border-line'}`}>
                    <p className="font-display text-2xl leading-none">{t.rate}%</p>
                    <p className="mt-1 text-xs font-semibold">{t.name}</p>
                    <p className={`text-[11px] ${t.key === shownTier.key ? 'text-paper/70' : 'text-muted'}`}>{t.range}</p>
                  </li>
                )
              })}
            </ol>
            <p className="mt-3 text-xs text-muted">
              Each order earns the higher of your tier ({agentTier.rate}%) and the rate its own size reaches. We review Country Lead status with
              agents who sell 150+ copies a month.
            </p>
          </div>
        )}

        {/* Stats */}
        <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {totals.size === 0 ? (
            <div className="card p-6 sm:col-span-2 lg:col-span-4">
              <p className="font-semibold">No paid orders yet</p>
              <p className="mt-1 text-sm text-muted">Share your link with schools and colleagues — sales will appear here as soon as they are paid.</p>
            </div>
          ) : (
            [...totals.entries()].flatMap(([c, t]) => [
              <div key={`${c}-sales`} className="card p-5">
                <p className="text-sm text-muted">Sales ({c})</p>
                <p className="mt-1 font-display text-3xl">{formatMoney(t.sales, c)}</p>
                <p className="text-xs text-muted">{t.count} paid orders</p>
              </div>,
              <div key={`${c}-owed`} className="card border-ochre p-5">
                <p className="text-sm text-muted">Commission due ({c})</p>
                <p className="mt-1 font-display text-3xl text-ochre-deep">{formatMoney(t.owed, c)}</p>
              </div>,
              <div key={`${c}-paid`} className="card p-5">
                <p className="text-sm text-muted">Commission paid ({c})</p>
                <p className="mt-1 font-display text-3xl text-forest">{formatMoney(t.paid, c)}</p>
              </div>,
            ])
          )}
          {pendingCount > 0 && (
            <div className="card p-5">
              <p className="text-sm text-muted">Awaiting payment</p>
              <p className="mt-1 font-display text-3xl">{pendingCount}</p>
              <p className="text-xs text-muted">orders (not yet counted)</p>
            </div>
          )}
        </div>

        {/* Orders */}
        <h2 className="mt-12 text-2xl">Orders from your link</h2>
        {orders.length ? (
          <div className="card mt-4 overflow-x-auto">
            <table className="w-full min-w-[640px] text-left text-sm">
              <thead className="border-b border-line bg-paper/60 text-muted">
                <tr>
                  <th className="px-4 py-3 font-medium">Date</th>
                  <th className="px-4 py-3 font-medium">Order</th>
                  <th className="px-4 py-3 font-medium">Customer</th>
                  <th className="px-4 py-3 font-medium">Status</th>
                  <th className="px-4 py-3 text-right font-medium">Total</th>
                  <th className="px-4 py-3 text-right font-medium">Commission</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {orders.map((o) => {
                  const c = o.currency as CurrencyCode
                  const paid = ['paid', 'fulfilled'].includes(o.status)
                  return (
                    <tr key={o.id}>
                      <td className="px-4 py-3 whitespace-nowrap">{formatDate(o.createdAt)}</td>
                      <td className="px-4 py-3 font-mono text-xs">{o.orderNumber}</td>
                      <td className="px-4 py-3">{[o.customer?.organisation, o.customer?.country].filter(Boolean).join(', ') || '—'}</td>
                      <td className="px-4 py-3">{paid ? 'Paid' : o.status === 'pending' ? 'Awaiting payment' : o.status}</td>
                      <td className="px-4 py-3 text-right">{formatMoney(o.total, c)}</td>
                      <td className="px-4 py-3 text-right">
                        {formatMoney(o.commissionAmount ?? 0, c)}
                        <span className="block text-xs text-muted">{paid ? COMMISSION_LABEL[o.commissionStatus ?? 'none'] : 'If paid'}</span>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="mt-3 text-muted">No orders yet.</p>
        )}

        {/* Book links */}
        <h2 className="mt-12 text-2xl">Links to individual books</h2>
        <p className="mt-1 text-sm text-muted">These include your code too.</p>
        <ul className="card mt-4 divide-y divide-line">
          {books.map((b) => {
            const url = siteUrl(`/books/${b.slug}?ref=${agent.referralCode}`)
            return (
              <li key={b.id} className="flex flex-wrap items-center justify-between gap-3 p-4">
                <span className="font-medium">{b.title}</span>
                <CopyButton value={url} label="Copy link" />
              </li>
            )
          })}
        </ul>

        <p className="mt-10 text-sm text-muted">
          Payout details on file: {agent.payoutDetails ? 'yes' : 'not yet — please send your bank or mobile-money details to us.'}
        </p>
      </div>
    </section>
  )
}
