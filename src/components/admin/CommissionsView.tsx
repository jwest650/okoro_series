import { DefaultTemplate } from '@payloadcms/next/templates'
import { Gutter } from '@payloadcms/ui'
import Link from 'next/link'
import { redirect } from 'next/navigation'
import type { AdminViewServerProps } from 'payload'

import { CURRENCY_ORDER, formatMoney, type CurrencyCode } from '@/lib/currency'

import { RecordPayoutForm } from './RecordPayoutForm'
import { StudioStepNav } from './StudioStepNav'
import './commissions.scss'

type Owed = { currency: CurrencyCode; orders: { id: number; orderNumber: string; amount: number; paidAt?: string | null }[]; total: number }

const METHOD: Record<string, string> = { bank: 'Bank transfer', momo: 'Mobile money', cash: 'Cash', other: 'Other' }

function relId(v: unknown): number | null {
  if (v && typeof v === 'object' && 'id' in v) return Number((v as { id: number }).id)
  return v == null ? null : Number(v)
}

function money(amount: number, currency: string) {
  return formatMoney(amount, currency as CurrencyCode)
}

function shortDate(iso?: string | null) {
  return iso ? new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }) : '—'
}

/**
 * Admin → Commissions (/admin/commissions): what each agent is owed, per
 * currency, with a one-step "Record payout", and the latest payouts.
 */
export async function CommissionsView({ initPageResult, params, searchParams }: AdminViewServerProps) {
  const { req, permissions, visibleEntities, locale } = initPageResult
  if (!req.user || req.user.collection !== 'users') redirect('/admin/login?redirect=%2Fadmin%2Fcommissions')
  const { payload } = req

  const [owedRes, payoutsRes] = await Promise.all([
    payload.find({
      collection: 'orders',
      where: { commissionStatus: { equals: 'owed' } },
      depth: 0,
      pagination: false,
      sort: 'paidAt',
      select: { orderNumber: true, agent: true, currency: true, commissionAmount: true, paidAt: true },
    }),
    payload.find({ collection: 'commission-payouts', depth: 1, limit: 12, sort: '-createdAt' }),
  ])

  // Group owed orders by agent, then currency.
  const byAgent = new Map<number, Map<string, Owed>>()
  for (const o of owedRes.docs) {
    const agentId = relId(o.agent)
    if (agentId == null) continue
    const perCurrency = byAgent.get(agentId) ?? new Map<string, Owed>()
    const bucket = perCurrency.get(o.currency) ?? { currency: o.currency as CurrencyCode, orders: [], total: 0 }
    bucket.orders.push({ id: o.id, orderNumber: o.orderNumber, amount: o.commissionAmount ?? 0, paidAt: o.paidAt })
    bucket.total += o.commissionAmount ?? 0
    perCurrency.set(o.currency, bucket)
    byAgent.set(agentId, perCurrency)
  }

  const agentsRes = byAgent.size
    ? await payload.find({
        collection: 'agents',
        where: { id: { in: [...byAgent.keys()] } },
        depth: 0,
        pagination: false,
        select: { name: true, country: true, email: true, phone: true, payoutDetails: true },
      })
    : { docs: [] }
  const agents = agentsRes.docs.sort((a, b) => a.name.localeCompare(b.name))

  const owedTotals = new Map<string, number>()
  for (const perCurrency of byAgent.values()) {
    for (const b of perCurrency.values()) owedTotals.set(b.currency, (owedTotals.get(b.currency) ?? 0) + b.total)
  }
  const totalsSorted = CURRENCY_ORDER.filter((c) => owedTotals.has(c)).map((c) => [c, owedTotals.get(c) ?? 0] as const)

  return (
    <DefaultTemplate
      i18n={req.i18n}
      locale={locale}
      params={params}
      payload={payload}
      permissions={permissions}
      req={req}
      searchParams={searchParams}
      user={req.user}
      viewType="commissions"
      visibleEntities={visibleEntities}
    >
      <StudioStepNav label="Commissions" />
      <Gutter>
        <div className="commissions">
          <header className="commissions__head">
            <div>
              <h1>Agent commissions</h1>
              <p>
                Commission becomes owed when a referred order is marked <strong>Paid</strong>. Once you have sent an agent their
                money, record the payout here: their orders switch to “Paid to agent” and they get an email.
              </p>
            </div>
            <div className="commissions__totals">
              <span>Owed in total</span>
              {totalsSorted.length ? (
                totalsSorted.map(([c, t]) => <strong key={c}>{money(t, c)}</strong>)
              ) : (
                <strong>Nothing</strong>
              )}
            </div>
          </header>

          {agents.length === 0 ? (
            <div className="commissions__empty">
              <p>
                <strong>No commission is owed right now.</strong> It appears here when an order referred by an agent is marked
                Paid.
              </p>
            </div>
          ) : (
            <div className="commissions__list">
              {agents.map((agent) => {
                const perCurrency = [...(byAgent.get(agent.id)?.values() ?? [])]
                return (
                  <section key={agent.id} className="commissions__agent">
                    <div className="commissions__agent-info">
                      <h2>
                        <Link href={`/admin/collections/agents/${agent.id}`}>{agent.name}</Link>
                      </h2>
                      <p className="commissions__meta">
                        {agent.country} · {agent.email}
                        {agent.phone ? ` · ${agent.phone}` : ''}
                      </p>
                      <div className="commissions__payto">
                        <span>Pay to</span>
                        {agent.payoutDetails ? (
                          <pre>{agent.payoutDetails}</pre>
                        ) : (
                          <p className="commissions__warn">
                            No payout details yet.{' '}
                            <Link href={`/admin/collections/agents/${agent.id}`}>Add them on the agent</Link> or ask the agent.
                          </p>
                        )}
                      </div>
                    </div>
                    <div className="commissions__buckets">
                      {perCurrency.map((b) => (
                        <div key={b.currency} className="commissions__bucket">
                          <div className="commissions__bucket-head">
                            <strong>{money(b.total, b.currency)}</strong>
                            <span>
                              {b.orders.length} order{b.orders.length > 1 ? 's' : ''}
                            </span>
                          </div>
                          <ul>
                            {b.orders.map((o) => (
                              <li key={o.id}>
                                <Link href={`/admin/collections/orders/${o.id}`}>{o.orderNumber}</Link>
                                <span>{shortDate(o.paidAt)}</span>
                                <span>{money(o.amount, b.currency)}</span>
                              </li>
                            ))}
                          </ul>
                          <RecordPayoutForm
                            agentId={agent.id}
                            agentName={agent.name}
                            orderIds={b.orders.map((o) => o.id)}
                            amountLabel={money(b.total, b.currency)}
                          />
                        </div>
                      ))}
                    </div>
                  </section>
                )
              })}
            </div>
          )}

          <section className="commissions__history">
            <div className="commissions__history-head">
              <h2>Recent payouts</h2>
              <Link href="/admin/collections/commission-payouts">All payouts →</Link>
            </div>
            {payoutsRes.docs.length === 0 ? (
              <p className="commissions__muted">No payouts recorded yet.</p>
            ) : (
              <table>
                <thead>
                  <tr>
                    <th>Paid on</th>
                    <th>Agent</th>
                    <th>Amount</th>
                    <th>Orders</th>
                    <th>Method</th>
                    <th>Reference</th>
                  </tr>
                </thead>
                <tbody>
                  {payoutsRes.docs.map((p) => (
                    <tr key={p.id}>
                      <td>
                        <Link href={`/admin/collections/commission-payouts/${p.id}`}>{shortDate(p.paidOn)}</Link>
                      </td>
                      <td>{typeof p.agent === 'object' && p.agent ? p.agent.name : '—'}</td>
                      <td>{money(p.amount ?? 0, p.currency ?? 'USD')}</td>
                      <td>{p.orders?.length ?? 0}</td>
                      <td>{p.method ? METHOD[p.method] : '—'}</td>
                      <td>{p.reference || '—'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </section>
        </div>
      </Gutter>
    </DefaultTemplate>
  )
}
