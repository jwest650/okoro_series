import { SITE_NAME, siteUrl } from './site'

export function escapeHtml(value: unknown): string {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
}

/** Minimal, email-client-safe wrapper. `body` must already be escaped HTML. */
export function emailLayout(heading: string, body: string): string {
  return `<!doctype html><html><body style="margin:0;background:#faf8f5;font-family:Georgia,'Times New Roman',serif;color:#1f2937">
<table width="100%" cellpadding="0" cellspacing="0" style="padding:32px 12px"><tr><td align="center">
<table width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;background:#ffffff;border-radius:8px;overflow:hidden">
<tr><td style="background:#14213d;padding:20px 28px;color:#f6f3ec;font-size:18px;letter-spacing:.5px">${SITE_NAME}</td></tr>
<tr><td style="padding:28px;font-family:Helvetica,Arial,sans-serif;font-size:15px;line-height:1.6">
<h1 style="font-family:Georgia,serif;font-size:22px;margin:0 0 16px;color:#14213d">${escapeHtml(heading)}</h1>
${body}
</td></tr>
<tr><td style="padding:16px 28px;background:#faf8f5;font-family:Helvetica,Arial,sans-serif;font-size:12px;color:#6b7280">
<a href="${siteUrl()}" style="color:#6b7280">${siteUrl().replace(/^https?:\/\//, '')}</a></td></tr>
</table></td></tr></table></body></html>`
}

export function button(href: string, label: string): string {
  return `<a href="${escapeHtml(href)}" style="display:inline-block;background:#b91c1c;color:#ffffff;text-decoration:none;font-weight:bold;padding:10px 18px;border-radius:6px;margin:4px 0">${escapeHtml(label)}</a>`
}

/** Renders a simple label/value table for admin notifications. */
export function detailsTable(rows: Array<[string, unknown]>): string {
  return `<table cellpadding="6" style="border-collapse:collapse;width:100%;font-size:14px">${rows
    .filter(([, v]) => v !== undefined && v !== null && v !== '')
    .map(
      ([k, v]) =>
        `<tr><td style="color:#6b7280;vertical-align:top;white-space:nowrap">${escapeHtml(k)}</td><td>${escapeHtml(v).replace(/\n/g, '<br>')}</td></tr>`,
    )
    .join('')}</table>`
}

/**
 * Sends several emails without letting one failure block the others or the
 * order itself, and logs any that fail (e.g. an unverified sender domain).
 */
export async function sendAllLogged(
  payload: { logger: { error: (obj: object) => void } },
  context: string,
  sends: Promise<unknown>[],
): Promise<void> {
  const results = await Promise.allSettled(sends)
  for (const r of results) {
    if (r.status === 'rejected') payload.logger.error({ err: r.reason, msg: `Email failed (${context})` })
  }
}
