import type { Metadata } from 'next'
import { cookies } from 'next/headers'

import { Notice } from '@/components/ui'
import { getPayloadClient, getSettings } from '@/lib/data'
import { LOCK_MINUTES, confirmCookieName, downloadLimitOf, downloadsLocked, downloadsUsed, maskEmail } from '@/lib/downloads'
import { whatsappLink } from '@/lib/site'
import { verifyDownload, verifyDownloadConfirmToken } from '@/lib/tokens'

import { DownloadButton } from './DownloadButton'

export const metadata: Metadata = { title: 'Download your e-book', robots: { index: false, follow: false } }
export const dynamic = 'force-dynamic'

type Search = { o?: string; b?: string; exp?: string; sig?: string; f?: string; e?: string }

const ERRORS: Record<string, string> = {
  email: 'That email address does not match this order. Use the address you ordered with.',
  locked: `Too many wrong email addresses were tried, so downloads for this order are paused for ${LOCK_MINUTES} minutes.`,
  limit: 'You have used all the downloads for this e-book.',
  unpaid: 'This order has not been confirmed as paid yet.',
  missing: 'The file is being prepared. We have been notified. Please try again later.',
  failed: 'Something went wrong preparing your file. Please try again shortly.',
  invalid: 'This download link has expired or is not valid.',
}

function Shell({ children }: { children: React.ReactNode }) {
  return (
    <section className="section pt-12">
      <div className="container-x max-w-xl">{children}</div>
    </section>
  )
}

/**
 * The page every e-book download link opens. The buyer confirms the order's
 * email (once per browser), then downloads. Opening the page downloads nothing.
 */
export default async function DownloadPage({ searchParams }: { searchParams: Promise<Search> }) {
  const sp = await searchParams
  const orderId = Number(sp.o)
  const bookId = Number(sp.b)
  const exp = Number(sp.exp)
  const format = sp.f === 'epub' ? 'epub' : 'pdf'
  const settings = await getSettings()
  const contact = whatsappLink(settings.whatsapp, 'Hello, I need help downloading my Okoro Series e-book.')

  const payload = await getPayloadClient()
  const order =
    Number.isInteger(orderId) && Number.isInteger(bookId)
      ? await payload.findByID({ collection: 'orders', id: orderId, depth: 0, overrideAccess: true }).catch(() => null)
      : null
  const valid = Boolean(order) && verifyDownload(orderId, bookId, exp, sp.sig, format, order!.downloadVersion)
  const item = valid
    ? order!.items.find((i) => i.format === 'ebook' && (i.book && typeof i.book === 'object' ? i.book.id : i.book) === bookId)
    : undefined

  if (!order || !valid || !item) {
    return (
      <Shell>
        <p className="eyebrow mb-2">E-book download</p>
        <h1 className="text-3xl">This link no longer works</h1>
        <p className="mt-4 text-muted">
          Download links expire after a few days, and stop working if they have been replaced. Open your order page from your
          confirmation email for a fresh link, or contact us and we will send you a new one.
        </p>
        {contact && (
          <a href={contact} target="_blank" rel="noopener noreferrer" className="btn-dark mt-6">
            Contact us on WhatsApp
          </a>
        )}
      </Shell>
    )
  }

  const paid = ['paid', 'fulfilled'].includes(order.status)
  const limit = downloadLimitOf(settings)
  const used = (await downloadsUsed(payload, order)).get(bookId) ?? 0
  const left = limit === null ? null : Math.max(0, limit - used)
  const locked = await downloadsLocked(payload, orderId)
  const remembered = verifyDownloadConfirmToken(orderId, (await cookies()).get(confirmCookieName(orderId))?.value, order.downloadVersion)
  const error = sp.e && ERRORS[sp.e]
  const blocked = !paid || locked || left === 0

  return (
    <Shell>
      <p className="eyebrow mb-2">E-book download · Order {order.orderNumber}</p>
      <h1 className="text-3xl">{item.title}</h1>
      <p className="mt-3 text-muted">
        {format === 'pdf'
          ? `Your PDF is personalised with your name and email, so please keep it to yourself.`
          : 'The EPUB edition, for e-reader apps.'}
      </p>

      {error && sp.e !== 'limit' && (
        <div className="mt-6">
          <Notice tone="error">{error}</Notice>
        </div>
      )}

      <div className="card mt-6 p-6">
        {!paid ? (
          <p className="text-muted">{ERRORS.unpaid}</p>
        ) : left === 0 ? (
          <>
            <h2 className="text-xl">Download limit reached</h2>
            <p className="mt-2 text-muted">
              Each e-book can be downloaded {limit} times. If you have lost your copy or changed device, contact us and we will reset
              it for you.
            </p>
            {contact && (
              <a href={contact} target="_blank" rel="noopener noreferrer" className="btn-dark mt-4">
                Contact us on WhatsApp
              </a>
            )}
          </>
        ) : locked ? (
          <p className="text-muted">{ERRORS.locked}</p>
        ) : (
          <form method="post" action="/api/download">
            <input type="hidden" name="o" value={String(orderId)} />
            <input type="hidden" name="b" value={String(bookId)} />
            <input type="hidden" name="exp" value={String(exp)} />
            <input type="hidden" name="sig" value={sp.sig} />
            {format === 'epub' && <input type="hidden" name="f" value="epub" />}
            {remembered ? (
              <p className="mb-4 text-sm text-muted">
                Confirmed for {maskEmail(order.customer.email)} on this browser.
              </p>
            ) : (
              <label className="mb-4 block">
                <span className="field-label">Confirm the email address you ordered with</span>
                <input
                  type="email"
                  name="email"
                  required
                  autoComplete="email"
                  placeholder={maskEmail(order.customer.email)}
                  className="field"
                />
                <span className="mt-1 block text-xs text-muted">Hint: {maskEmail(order.customer.email)}</span>
              </label>
            )}
            <DownloadButton label={`Download ${format === 'pdf' ? 'PDF' : 'EPUB'}`} />
            {left !== null && (
              <p className="mt-4 text-sm text-muted">
                {left} of {limit} downloads left for this e-book.
              </p>
            )}
          </form>
        )}
      </div>
      {!blocked && (
        <p className="mt-6 text-sm text-muted">
          Trouble downloading?{' '}
          {contact ? (
            <a href={contact} target="_blank" rel="noopener noreferrer" className="underline">
              Message us on WhatsApp
            </a>
          ) : (
            'Reply to your order email'
          )}
          .
        </p>
      )}
    </Shell>
  )
}
