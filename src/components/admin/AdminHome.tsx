import Link from 'next/link'
import type { Payload, TypedUser } from 'payload'

import { checkoutModeOf } from '@/lib/checkout-mode'
import { formatMoney, type CurrencyCode } from '@/lib/currency'
import { DEMO_LOGIN_ENABLED } from '@/lib/demo-accounts'
import { s3Config } from '@/lib/storage'

import './admin-home.scss'

/**
 * The top of the admin dashboard: what needs attention, recent orders and a
 * setup checklist. Payload's own collection cards follow underneath.
 */

const ORDER_STATUS: Record<string, { label: string; tone: string }> = {
  pending: { label: 'Awaiting confirmation', tone: 'amber' },
  paid: { label: 'Paid', tone: 'green' },
  fulfilled: { label: 'Complete', tone: 'grey' },
  failed: { label: 'Failed', tone: 'red' },
  cancelled: { label: 'Cancelled', tone: 'grey' },
  refunded: { label: 'Refunded', tone: 'grey' },
}

const PERSONAL_MAIL = /@(gmail|googlemail|yahoo|ymail|outlook|hotmail|live|icloud|aol)\./i

function greeting(date: Date) {
  const h = Number(new Intl.DateTimeFormat('en-GB', { hour: 'numeric', hour12: false, timeZone: 'Africa/Accra' }).format(date))
  return h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening'
}

function listUrl(collection: string, where?: Record<string, string>) {
  const qs = where ? '?' + Object.entries(where).map(([k, v]) => `where[${k}][equals]=${encodeURIComponent(v)}`).join('&') : ''
  return `/admin/collections/${collection}${qs}`
}

export async function AdminHome({ payload, user }: { payload: Payload; user?: TypedUser | null }) {
  const [pendingOrders, paidOrders, newBookings, pendingAgents, owedCommission, books, posts, recent, settings] = await Promise.all([
    payload.count({ collection: 'orders', where: { status: { equals: 'pending' } } }),
    payload.count({ collection: 'orders', where: { status: { equals: 'paid' } } }),
    payload.count({ collection: 'booking-requests', where: { status: { equals: 'new' } } }),
    payload.count({ collection: 'agents', where: { status: { equals: 'pending' } } }),
    payload.count({ collection: 'orders', where: { commissionStatus: { equals: 'owed' } } }),
    payload.count({ collection: 'books', where: { _status: { equals: 'published' } } }),
    payload.count({ collection: 'posts', where: { _status: { equals: 'published' } } }),
    payload.find({ collection: 'orders', sort: '-createdAt', limit: 6, depth: 0 }),
    payload.findGlobal({ slug: 'site-settings', depth: 0 }),
  ])

  const name = (user && 'name' in user && typeof user.name === 'string' && user.name.trim()) || ''
  const now = new Date()
  const whatsappMode = checkoutModeOf(settings) === 'whatsapp'
  const sender = process.env.EMAIL_FROM_ADDRESS || ''

  const tiles = [
    {
      count: pendingOrders.totalDocs,
      label: whatsappMode ? 'Orders awaiting confirmation' : 'Orders awaiting payment',
      hint: whatsappMode ? 'Confirm on WhatsApp, then mark Paid' : 'Check payment, then mark Paid',
      href: listUrl('orders', { status: 'pending' }),
    },
    { count: paidOrders.totalDocs, label: 'Paid, to dispatch', hint: 'Mark complete once delivered', href: listUrl('orders', { status: 'paid' }) },
    { count: newBookings.totalDocs, label: 'New talk requests', hint: 'Reply with a quote', href: listUrl('booking-requests', { status: 'new' }) },
    { count: pendingAgents.totalDocs, label: 'Agent applications', hint: 'Approve or reject', href: listUrl('agents', { status: 'pending' }) },
    { count: owedCommission.totalDocs, label: 'Orders with commission owed', hint: 'Pay agents, then record it', href: '/admin/commissions' },
  ]

  const checks = [
    {
      ok: Boolean(settings.whatsapp),
      label: 'WhatsApp number',
      fix: 'Customers need it to send orders. Add it in Site settings.',
      href: '/admin/globals/site-settings',
    },
    {
      ok: Boolean(process.env.RESEND_API_KEY) && Boolean(sender) && !PERSONAL_MAIL.test(sender),
      label: 'Email sending',
      fix: !process.env.RESEND_API_KEY
        ? 'Not set up: emails are only written to the server log. Add RESEND_API_KEY.'
        : PERSONAL_MAIL.test(sender)
          ? `Sender ${sender} can't be used. Use an address on your own domain, verified in Resend.`
          : 'Set EMAIL_FROM_ADDRESS.',
    },
    {
      ok: Boolean(settings.notificationEmail || settings.email),
      label: 'Notification email',
      fix: 'Where new orders and bookings are sent. Add it in Site settings.',
      href: '/admin/globals/site-settings',
    },
    {
      ok: books.totalDocs > 0,
      label: 'Books in the shop',
      fix: 'No published books yet. Add one in Author Studio or Books.',
      href: '/admin/studio',
    },
    ...(whatsappMode
      ? []
      : [{ ok: Boolean(settings.bankDetails), label: 'Bank details', fix: 'Shown to customers paying by invoice.', href: '/admin/globals/site-settings' }]),
    { ok: Boolean(s3Config()), label: 'Cloud file storage (R2)', fix: 'Files are on this computer. Needed before going live.', optional: true },
  ]
  const outstanding = checks.filter((c) => !c.ok && !c.optional).length

  return (
    <div className="okoro-home">
      <header className="okoro-home__hero">
        <div>
          <p className="okoro-home__date">
            {now.toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Africa/Accra' })}
          </p>
          <h1 className="okoro-home__title">
            {greeting(now)}
            {name ? `, ${name.split(' ')[0]}` : ''}
          </h1>
          <p className="okoro-home__sub">
            {books.totalDocs} published {books.totalDocs === 1 ? 'book' : 'books'} · {posts.totalDocs} Desk{' '}
            {posts.totalDocs === 1 ? 'post' : 'posts'} · Orders by {whatsappMode ? 'WhatsApp' : 'online payment'}
          </p>
        </div>
        <div className="okoro-home__actions">
          <Link className="okoro-btn okoro-btn--primary" href="/admin/studio">
            ✎ Open Author Studio
          </Link>
          <Link className="okoro-btn" href="/admin/collections/orders">
            All orders
          </Link>
          <Link className="okoro-btn" href="/" target="_blank" rel="noreferrer">
            View website ↗
          </Link>
        </div>
      </header>

      <section aria-label="Needs attention" className="okoro-home__tiles">
        {tiles.map((t) => (
          <Link key={t.label} href={t.href} className={`okoro-tile${t.count ? ' okoro-tile--active' : ''}`}>
            <span className="okoro-tile__count">{t.count}</span>
            <span className="okoro-tile__label">{t.label}</span>
            <span className="okoro-tile__hint">{t.count ? t.hint : 'All clear'}</span>
          </Link>
        ))}
      </section>

      <div className="okoro-home__grid">
        <section className="okoro-panel">
          <div className="okoro-panel__head">
            <h2>Recent orders</h2>
            <Link href="/admin/collections/orders">View all →</Link>
          </div>
          {recent.docs.length ? (
            <ul className="okoro-orders">
              {recent.docs.map((o) => {
                const status = ORDER_STATUS[o.status] ?? ORDER_STATUS.pending
                return (
                  <li key={o.id}>
                    <Link href={`/admin/collections/orders/${o.id}`}>
                      <span className="okoro-orders__main">
                        <span className="okoro-orders__who">{o.customer.organisation || o.customer.name}</span>
                        <span className="okoro-orders__meta">
                          {o.orderNumber} · {new Date(o.createdAt).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })}
                          {o.customer.country ? ` · ${o.customer.country}` : ''}
                        </span>
                      </span>
                      <span className="okoro-orders__side">
                        <span className="okoro-orders__total">{formatMoney(o.total, o.currency as CurrencyCode)}</span>
                        <span className={`okoro-chip okoro-chip--${status.tone}`}>{status.label}</span>
                      </span>
                    </Link>
                  </li>
                )
              })}
            </ul>
          ) : (
            <p className="okoro-panel__empty">No orders yet. They will appear here as they come in.</p>
          )}
        </section>

        <section className="okoro-panel">
          <div className="okoro-panel__head">
            <h2>Setup checklist</h2>
            <span className={`okoro-chip ${outstanding ? 'okoro-chip--amber' : 'okoro-chip--green'}`}>
              {outstanding ? `${outstanding} to do` : 'All set'}
            </span>
          </div>
          <ul className="okoro-checks">
            {checks.map((c) => (
              <li key={c.label} className={c.ok ? 'is-ok' : c.optional ? 'is-optional' : 'is-todo'}>
                <span className="okoro-checks__icon" aria-hidden>
                  {c.ok ? '✓' : c.optional ? '○' : '!'}
                </span>
                <span>
                  <span className="okoro-checks__label">
                    {c.label}
                    {c.optional && !c.ok ? ' (before launch)' : ''}
                  </span>
                  {!c.ok &&
                    (c.href ? (
                      <Link className="okoro-checks__fix" href={c.href}>
                        {c.fix}
                      </Link>
                    ) : (
                      <span className="okoro-checks__fix">{c.fix}</span>
                    ))}
                </span>
              </li>
            ))}
          </ul>
          {DEMO_LOGIN_ENABLED && (
            <p className="okoro-panel__note">Development mode: demo logins are on. They are disabled automatically on the live site.</p>
          )}
        </section>
      </div>

      <h2 className="okoro-home__section">Manage everything</h2>
    </div>
  )
}
