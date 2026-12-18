import type { Payload, PayloadRequest } from 'payload'

import type { Agent } from '@/payload-types'

import { formatMoney, type CurrencyCode } from './currency'
import { button, emailLayout, escapeHtml } from './email'
import { siteUrl } from './site'

/** One-time link to set (or reset) an agent's dashboard password. */
async function passwordLink(payload: Payload, email: string, req?: PayloadRequest): Promise<string | null> {
  const token = await payload.forgotPassword({
    collection: 'agents',
    data: { email },
    disableEmail: true,
    req,
  })
  return token ? siteUrl(`/agents/set-password?token=${encodeURIComponent(token)}`) : null
}

/** Sent when an admin approves an application. */
export async function sendAgentWelcome(payload: Payload, agent: Agent, req?: PayloadRequest): Promise<void> {
  try {
    const link = await passwordLink(payload, agent.email, req)
    if (!link) return
    await payload.sendEmail({
      to: agent.email,
      subject: 'You are approved — welcome to the Okoro Series agent programme',
      html: emailLayout(
        'Welcome, Country Agent',
        `<p>Dear ${escapeHtml(agent.name)},</p>
         <p>Your application to represent the Okoro Series in ${escapeHtml(agent.country)} has been approved.</p>
         <p>Set a password to open your agent dashboard, where you will find your personal referral link and code, and can track your sales and commission.</p>
         <p>${button(link, 'Set your password')}</p>
         <p style="font-size:13px;color:#6b7280">This link can be used once and expires in one hour. If it has expired, use “Forgot password?” on the agent login page.</p>`,
      ),
    })
  } catch (err) {
    payload.logger.error({ err, msg: `Agent welcome email failed for ${agent.email}` })
  }
}

/** "Forgot password?" for approved agents. Silent for unknown or unapproved emails. */
export async function sendAgentPasswordReset(payload: Payload, email: string): Promise<void> {
  const res = await payload.find({
    collection: 'agents',
    where: { and: [{ email: { equals: email } }, { status: { equals: 'approved' } }] },
    limit: 1,
    depth: 0,
    overrideAccess: true,
  })
  const agent = res.docs[0]
  if (!agent) return
  const link = await passwordLink(payload, agent.email)
  if (!link) return
  await payload.sendEmail({
    to: agent.email,
    subject: 'Reset your Okoro Series agent password',
    html: emailLayout(
      'Reset your password',
      `<p>Dear ${escapeHtml(agent.name)},</p>
       <p>Use the button below to choose a new password for your agent dashboard.</p>
       <p>${button(link, 'Choose a new password')}</p>
       <p style="font-size:13px;color:#6b7280">This link expires in one hour. If you did not ask for this, you can ignore this email.</p>`,
    ),
  })
}

const PAYOUT_METHODS: Record<string, string> = { bank: 'Bank transfer', momo: 'Mobile money', cash: 'Cash', other: 'Other' }

/** Tells an agent that a commission payment has been recorded. Never throws. */
export async function sendPayoutNotice(payload: Payload, payoutId: string | number, req?: PayloadRequest): Promise<void> {
  try {
    const payout = await payload.findByID({ collection: 'commission-payouts', id: payoutId, depth: 1, req })
    const agent = payout.agent
    if (!agent || typeof agent !== 'object') return
    const orders = (payout.orders ?? []).filter((o): o is Exclude<typeof o, number> => typeof o === 'object' && o !== null)
    const currency = payout.currency as CurrencyCode
    const rows = orders
      .map((o) => `<li>${escapeHtml(o.orderNumber)} — ${formatMoney(o.commissionAmount ?? 0, currency)}</li>`)
      .join('')
    await payload.sendEmail({
      to: agent.email,
      subject: `Commission paid: ${formatMoney(payout.amount ?? 0, currency)} — Okoro Series`,
      html: emailLayout(
        'Your commission has been paid',
        `<p>Dear ${escapeHtml(agent.name.split(' ')[0])},</p>
         <p>We have paid you <strong>${formatMoney(payout.amount ?? 0, currency)}</strong> in commission${
           payout.method ? ` by ${escapeHtml(PAYOUT_METHODS[payout.method] ?? payout.method)}` : ''
         }${payout.reference ? ` (reference ${escapeHtml(payout.reference)})` : ''}, covering:</p>
         <ul>${rows}</ul>
         <p>Thank you for representing the Okoro Series.</p>
         <p>${button(siteUrl('/agents/dashboard'), 'Open your dashboard')}</p>`,
      ),
    })
  } catch (err) {
    payload.logger.error({ err, msg: `Payout notice failed for payout ${payoutId}` })
  }
}
