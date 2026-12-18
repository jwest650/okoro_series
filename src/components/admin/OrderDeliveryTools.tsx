'use client'

import { toast, useConfig, useDocumentInfo, useForm, useFormModified } from '@payloadcms/ui'
import { useCallback, useEffect, useState } from 'react'

import './order-delivery.scss'

type ShareLinks = { orderLink: string; whatsappHref: string | null; text: string; phone: string | null }

type Downloads = {
  limit: number | null
  books: { bookId: number; title: string; used: number }[]
  recent: { at: string; outcome: string; format?: string | null; country?: string | null; title: string | null }[]
  totalAttempts: number
}

const OUTCOME: Record<string, string> = {
  downloaded: 'Downloaded',
  'wrong-email': 'Wrong email',
  limit: 'Limit reached',
  locked: 'Locked',
}

function when(iso: string) {
  return new Date(iso).toLocaleString([], { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })
}

/**
 * "Deliver e-books" box in an order's sidebar. Once the order is paid, an
 * admin can email the download links again, send the order page on WhatsApp,
 * or copy the order page link. The order page always makes fresh links.
 */
export function OrderDeliveryTools() {
  const { id, savedDocumentData } = useDocumentInfo()
  const modified = useFormModified()
  const { dispatchFields } = useForm()
  const {
    config: {
      routes: { api },
    },
  } = useConfig()
  const [busy, setBusy] = useState<'email' | 'whatsapp' | 'copy' | 'reset' | 'revoke' | null>(null)
  const [lastSent, setLastSent] = useState<string | null>(null)
  const [downloads, setDownloads] = useState<Downloads | null>(null)

  const saved0 = savedDocumentData as { status?: string } | undefined
  const paid0 = saved0?.status === 'paid' || saved0?.status === 'fulfilled'
  // Bumped after a reset, so the counts are fetched again.
  const [refreshKey, setRefreshKey] = useState(0)
  const loadDownloads = useCallback(() => setRefreshKey((k) => k + 1), [])
  useEffect(() => {
    if (!id || !paid0) return
    let live = true
    fetch(`${api}/orders/${id}/downloads`, { credentials: 'include' })
      .then((res) => (res.ok ? res.json() : null))
      .then((data: Downloads | null) => {
        if (live && data) setDownloads(data)
      })
      .catch(() => {})
    return () => {
      live = false
    }
  }, [api, id, paid0, refreshKey])

  if (!id) return null

  const saved = savedDocumentData as { status?: string; items?: { format?: string; book?: unknown }[] } | undefined
  const paid = saved?.status === 'paid' || saved?.status === 'fulfilled'
  const ebookCount = (saved?.items ?? []).filter((i) => i.format === 'ebook' && i.book != null).length
  const base = `${api}/orders/${id}`

  async function resendEmail() {
    setBusy('email')
    try {
      const res = await fetch(`${base}/resend-links`, { method: 'POST', credentials: 'include' })
      const body = await res.json()
      if (!res.ok) throw new Error(body.error || 'Could not send the email.')
      // Show the new date in the form too, so a later Save keeps it instead of the old value.
      dispatchFields({ type: 'UPDATE', path: 'linksLastSentAt', value: body.sentAt })
      setLastSent(`Sent to ${body.sentTo} at ${new Date(body.sentAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`)
      toast.success(`Download links emailed to ${body.sentTo}`)
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Could not send the email.')
    } finally {
      setBusy(null)
    }
  }

  async function shareLinks(): Promise<ShareLinks> {
    const res = await fetch(`${base}/share-links`, { credentials: 'include' })
    const body = await res.json()
    if (!res.ok) throw new Error(body.error || 'Could not load the order link.')
    return body
  }

  async function sendWhatsapp() {
    // Open the tab straight away (inside the click) so pop-up blockers allow it.
    const tab = window.open('about:blank', '_blank')
    setBusy('whatsapp')
    try {
      const links = await shareLinks()
      if (!links.whatsappHref) {
        tab?.close()
        await navigator.clipboard.writeText(links.text).catch(() => {})
        toast.warning('No usable phone number on this order. The message has been copied — paste it into WhatsApp.')
        return
      }
      if (tab) tab.location.href = links.whatsappHref
      else window.location.href = links.whatsappHref
    } catch (err) {
      tab?.close()
      toast.error(err instanceof Error ? err.message : 'Could not open WhatsApp.')
    } finally {
      setBusy(null)
    }
  }

  async function copyLink() {
    setBusy('copy')
    try {
      const links = await shareLinks()
      await navigator.clipboard.writeText(links.orderLink)
      toast.success('Order page link copied. It always shows fresh download buttons.')
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Could not copy the link.')
    } finally {
      setBusy(null)
    }
  }

  async function resetCount() {
    if (!window.confirm('Start this order\'s download count again? The buyer gets the full number of downloads back.')) return
    setBusy('reset')
    try {
      const res = await fetch(`${base}/reset-downloads`, { method: 'POST', credentials: 'include' })
      const body = await res.json()
      if (!res.ok) throw new Error(body.error || 'Could not reset the count.')
      dispatchFields({ type: 'UPDATE', path: 'downloadsResetAt', value: body.resetAt })
      toast.success('Download count reset.')
      loadDownloads()
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Could not reset the count.')
    } finally {
      setBusy(null)
    }
  }

  async function revokeLinks() {
    const ok = window.confirm(
      'Revoke all links for this order?\n\nEvery download link and order page link sent so far will stop working, including the buyer\'s. Then send fresh links with "Resend download email" or "Send on WhatsApp".',
    )
    if (!ok) return
    setBusy('revoke')
    try {
      const res = await fetch(`${base}/revoke-links`, { method: 'POST', credentials: 'include' })
      const body = await res.json()
      if (!res.ok) throw new Error(body.error || 'Could not revoke the links.')
      toast.success('Old links no longer work. Send the buyer fresh links when ready.')
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Could not revoke the links.')
    } finally {
      setBusy(null)
    }
  }

  return (
    <div className="order-delivery">
      <p className="order-delivery__title">Deliver e-books</p>
      {!paid ? (
        <p className="order-delivery__hint">
          {modified ? 'Save the order first. ' : ''}Available once the status is <strong>Paid</strong> and saved. Marking it
          paid emails the links automatically.
        </p>
      ) : ebookCount === 0 ? (
        <p className="order-delivery__hint">This order has no e-books to deliver.</p>
      ) : (
        <>
          <p className="order-delivery__hint">
            {ebookCount} e-book{ebookCount > 1 ? 's' : ''}. Each send makes fresh links.
          </p>
          <button type="button" className="order-delivery__btn order-delivery__btn--primary" onClick={resendEmail} disabled={busy !== null}>
            {busy === 'email' ? 'Sending…' : 'Resend download email'}
          </button>
          <button type="button" className="order-delivery__btn order-delivery__btn--wa" onClick={sendWhatsapp} disabled={busy !== null}>
            {busy === 'whatsapp' ? 'Opening…' : 'Send on WhatsApp'}
          </button>
          <button type="button" className="order-delivery__btn" onClick={copyLink} disabled={busy !== null}>
            {busy === 'copy' ? 'Copying…' : 'Copy order page link'}
          </button>
          {lastSent && <p className="order-delivery__ok">✓ {lastSent}</p>}

          <div className="order-delivery__section">
            <p className="order-delivery__subtitle">Downloads</p>
            {!downloads ? (
              <p className="order-delivery__hint">Loading…</p>
            ) : (
              <>
                <ul className="order-delivery__counts">
                  {downloads.books.map((b) => (
                    <li key={b.bookId}>
                      <span>{b.title}</span>
                      <strong className={downloads.limit !== null && b.used >= downloads.limit ? 'is-full' : undefined}>
                        {b.used}
                        {downloads.limit !== null ? ` of ${downloads.limit}` : ''}
                      </strong>
                    </li>
                  ))}
                </ul>
                {downloads.recent.length > 0 ? (
                  <ul className="order-delivery__log">
                    {downloads.recent.slice(0, 5).map((r, i) => (
                      <li key={i} className={r.outcome === 'downloaded' ? undefined : 'is-warn'}>
                        <span>{when(r.at)}</span>
                        <span>
                          {OUTCOME[r.outcome] ?? r.outcome}
                          {r.format ? ` · ${r.format.toUpperCase()}` : ''}
                          {r.country ? ` · ${r.country}` : ''}
                        </span>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="order-delivery__hint">No download attempts yet.</p>
                )}
                {downloads.totalAttempts > 5 && (
                  <a className="order-delivery__more" href={`/admin/collections/download-logs?where[order][equals]=${id}`}>
                    All {downloads.totalAttempts} attempts →
                  </a>
                )}
              </>
            )}
            <button type="button" className="order-delivery__btn" onClick={resetCount} disabled={busy !== null}>
              {busy === 'reset' ? 'Resetting…' : 'Reset download count'}
            </button>
            <button type="button" className="order-delivery__btn order-delivery__btn--danger" onClick={revokeLinks} disabled={busy !== null}>
              {busy === 'revoke' ? 'Revoking…' : 'Revoke all links'}
            </button>
            <p className="order-delivery__hint order-delivery__hint--small">
              Revoke if a link was shared: old download and order page links stop working, then send fresh ones above.
            </p>
          </div>
        </>
      )}
    </div>
  )
}
