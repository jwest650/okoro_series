'use server'

import crypto from 'crypto'
import { cookies } from 'next/headers'
import { redirect } from 'next/navigation'

import { sendAgentPasswordReset } from '@/lib/agent-emails'
import { AGENT_REACH, AGENT_ROLES } from '@/lib/agent-options'
import { getPayloadClient } from '@/lib/data'
import { button, detailsTable, emailLayout, escapeHtml, sendAllLogged } from '@/lib/email'
import { notifyTeam } from '@/lib/fulfilment'
import { siteUrl } from '@/lib/site'

export type FormState = {
  ok: boolean
  message?: string
  errors?: Record<string, string>
  /** Booking reference, e.g. OKR-2026-842 */
  reference?: string
  email?: string
  /** What was submitted, so fields can be refilled after a validation error (React resets forms after an action). */
  values?: Record<string, string>
}

const NEVER_ECHO = new Set(['password', 'confirm', 'token', 'website', '$ACTION_ID'])
/** Submitted text values to send back with an error (never passwords or tokens). */
function keep(fd: FormData): Record<string, string> {
  const out: Record<string, string> = {}
  for (const [k, v] of fd.entries()) {
    if (typeof v === 'string' && !NEVER_ECHO.has(k) && !k.startsWith('$')) out[k] = v.slice(0, 4000)
  }
  return out
}

const str = (fd: FormData, key: string, max = 2000) => String(fd.get(key) ?? '').trim().slice(0, max)
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

/** Bots fill in every field; humans never see this one. */
function isSpam(fd: FormData) {
  return Boolean(str(fd, 'website'))
}

function requireFields(fd: FormData, fields: Record<string, string>) {
  const errors: Record<string, string> = {}
  for (const [key, label] of Object.entries(fields)) {
    if (!str(fd, key)) errors[key] = `${label} is required`
  }
  const email = str(fd, 'email')
  if (email && !EMAIL_RE.test(email)) errors.email = 'Enter a valid email address'
  return errors
}

// ---------------- Talk booking ----------------

/** Short, human-friendly reference like OKR-2026-842 (random, so it doesn't reveal booking volume). */
async function newBookingReference(payload: Awaited<ReturnType<typeof getPayloadClient>>): Promise<string> {
  const year = new Date().getFullYear()
  for (let attempt = 0; attempt < 12; attempt++) {
    const digits = attempt < 8 ? 3 : 4
    const n = crypto.randomInt(10 ** (digits - 1), 10 ** digits)
    const reference = `OKR-${year}-${n}`
    const taken = await payload.count({
      collection: 'booking-requests',
      where: { reference: { equals: reference } },
      overrideAccess: true,
    })
    if (!taken.totalDocs) return reference
  }
  return `OKR-${year}-${Date.now().toString().slice(-6)}`
}

export async function submitBooking(_prev: FormState, fd: FormData): Promise<FormState> {
  if (isSpam(fd)) return { ok: true, reference: 'OKR-0000-000' }
  const errors = requireFields(fd, {
    organisation: 'School / organisation name',
    contactName: 'Contact person',
    email: 'Email address',
    phone: 'WhatsApp / phone number',
    country: 'Country & city',
    package: 'Session format',
  })
  if (Object.keys(errors).length) return { ok: false, errors, message: 'Please complete the highlighted fields.', values: keep(fd) }

  const payload = await getPayloadClient()
  const packageId = Number(str(fd, 'package')) || undefined
  const size = Number(str(fd, 'audienceSize'))
  const reference = await newBookingReference(payload)

  const doc = await payload.create({
    collection: 'booking-requests',
    overrideAccess: true,
    data: {
      reference,
      organisation: str(fd, 'organisation', 200),
      contactName: str(fd, 'contactName', 160),
      email: str(fd, 'email', 200).toLowerCase(),
      phone: str(fd, 'phone', 40),
      country: str(fd, 'country', 120),
      package: packageId,
      examWindow: str(fd, 'examWindow', 120),
      audienceSize: Number.isFinite(size) && size > 0 ? Math.round(size) : undefined,
      message: str(fd, 'message', 4000),
      status: 'new',
    },
    depth: 1,
  })

  const pkg = typeof doc.package === 'object' ? doc.package?.title : undefined
  await sendAllLogged(payload, 'form submission', [
    notifyTeam(
      payload,
      `New talk request ${reference} — ${doc.organisation}`,
      emailLayout(
        `Talk request ${reference}`,
        detailsTable([
          ['Reference', reference],
          ['School / organisation', doc.organisation],
          ['Contact', doc.contactName],
          ['Email', doc.email],
          ['WhatsApp / phone', doc.phone],
          ['Country & city', doc.country],
          ['Session format', pkg],
          ['Date / exam window', doc.examWindow],
          ['Audience size', doc.audienceSize],
          ['Focus areas', doc.message],
        ]) + `<p>${button(siteUrl(`/admin/collections/booking-requests/${doc.id}`), 'Open in admin')}</p>`,
      ),
    ),
    payload.sendEmail({
      to: doc.email,
      subject: `Speaking request received (${reference}) — Okoro Series`,
      html: emailLayout(
        'Your speaking request is in',
        `<p>Dear ${escapeHtml(doc.contactName.split(',')[0])},</p>
         <p>Thank you for inviting us to <strong>${escapeHtml(doc.organisation)}</strong>${pkg ? ` for a <strong>${escapeHtml(pkg)}</strong>` : ''}.</p>
         <p>Your reference is <strong style="font-family:monospace">${escapeHtml(reference)}</strong>. Please quote it in any correspondence.</p>
         <p><strong>What happens next</strong></p>
         <ol>
           <li>We check availability for your preferred date or exam window.</li>
           <li>Within 2 working days you receive a tailored proposal with format, logistics and fee.</li>
           <li>Once you confirm, the date is reserved for your candidates.</li>
         </ol>`,
      ),
    }),
  ])

  return { ok: true, reference, email: doc.email }
}

// ---------------- Agent application ----------------

export async function applyAsAgent(_prev: FormState, fd: FormData): Promise<FormState> {
  if (isSpam(fd)) return { ok: true, email: str(fd, 'email', 200) }
  const errors = requireFields(fd, {
    name: 'Full name',
    country: 'Country',
    role: 'Current role',
    email: 'Email address',
    whatsapp: 'WhatsApp number',
    networkReach: 'School network reach',
  })
  const email = str(fd, 'email', 200).toLowerCase()
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) errors.email = 'Enter a valid email address'
  const whatsapp = str(fd, 'whatsapp', 40)
  if (whatsapp && !/^\+\d[\d\s()-]{6,}$/.test(whatsapp)) errors.whatsapp = 'Include your country code, e.g. +233 24 123 4567'
  const role = str(fd, 'role', 120)
  if (role && !(AGENT_ROLES as readonly string[]).includes(role)) errors.role = 'Choose your current role'
  const reach = str(fd, 'networkReach', 10)
  if (reach && !AGENT_REACH.some((r) => r.value === reach)) errors.networkReach = 'Choose your network reach'
  if (!fd.get('terms')) errors.terms = 'Please accept the agent terms'
  if (Object.keys(errors).length) return { ok: false, errors, message: 'Please complete the highlighted fields.', values: keep(fd) }

  const payload = await getPayloadClient()
  const existing = await payload.find({
    collection: 'agents',
    where: { email: { equals: email } },
    limit: 1,
    overrideAccess: true,
    depth: 0,
  })
  if (existing.docs.length) {
    return {
      ok: false,
      errors: { email: 'An application with this email already exists' },
      message: 'You have already applied with this email. If approved, use “Forgot password?” on the agent login page.',
      values: keep(fd),
    }
  }

  const doc = await payload.create({
    collection: 'agents',
    overrideAccess: true,
    data: {
      email,
      // Agents choose their own password from the link emailed on approval.
      password: crypto.randomBytes(24).toString('base64url'),
      name: str(fd, 'name', 120),
      phone: whatsapp,
      whatsapp,
      country: str(fd, 'country', 80),
      city: str(fd, 'city', 80),
      role,
      networkReach: reach as '1-5' | '6-15' | '16+',
      credentials: str(fd, 'credentials', 300),
      motivation: str(fd, 'motivation', 4000),
      status: 'pending',
      showInDirectory: fd.get('showInDirectory') === 'on',
    },
  })
  const reachLabel = AGENT_REACH.find((r) => r.value === reach)?.label

  await sendAllLogged(payload, 'form submission', [
    notifyTeam(
      payload,
      `New country agent application — ${doc.name} (${doc.country})`,
      emailLayout(
        'New country agent application',
        detailsTable([
          ['Name', doc.name],
          ['Role', doc.role],
          ['Location', [doc.city, doc.country].filter(Boolean).join(', ')],
          ['Email', doc.email],
          ['WhatsApp', doc.whatsapp],
          ['Network reach', reachLabel],
          ['Teaching credentials', doc.credentials],
          ['Distribution plan', doc.motivation],
        ]) +
          `<p>To approve, set Status to “Approved”. The agent is emailed a link to set their password, and a referral code is created.</p><p>${button(siteUrl(`/admin/collections/agents/${doc.id}`), 'Review application')}</p>`,
      ),
    ),
    payload.sendEmail({
      to: doc.email,
      subject: 'Your Country Agent application — Okoro Series',
      html: emailLayout(
        'Application received',
        `<p>Dear ${escapeHtml(doc.name)},</p>
         <p>Thank you for applying to represent the Okoro Series in ${escapeHtml(doc.country)}. We review every application personally, usually within a few working days, and may contact you on WhatsApp.</p>
         <p>Once approved, you will receive an email with a link to set your password and open your agent dashboard, where you will find your referral link and marketing kit.</p>`,
      ),
    }),
  ])

  return { ok: true, email: doc.email }
}

// ---------------- Agent login / logout ----------------

export async function loginAgent(_prev: FormState, fd: FormData): Promise<FormState> {
  const email = str(fd, 'email', 200).toLowerCase()
  const password = String(fd.get('password') ?? '')
  if (!email || !password) return { ok: false, message: 'Enter your email and password.', values: { email } }

  const payload = await getPayloadClient()
  try {
    const result = await payload.login({ collection: 'agents', data: { email, password } })
    if (!result.token) return { ok: false, message: 'Login failed. Please try again.' }
    const jar = await cookies()
    jar.set(`${payload.config.cookiePrefix}-token`, result.token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      path: '/',
      expires: result.exp ? new Date(result.exp * 1000) : undefined,
    })
  } catch (err) {
    const message = err instanceof Error && err.message ? err.message : 'Login failed.'
    return {
      ok: false,
      message: /incorrect|not found|invalid/i.test(message) ? 'Incorrect email or password.' : message,
      values: { email },
    }
  }
  redirect('/agents/dashboard')
}

export async function requestAgentPasswordReset(_prev: FormState, fd: FormData): Promise<FormState> {
  const email = str(fd, 'email', 200).toLowerCase()
  if (!email) return { ok: false, errors: { email: 'Enter your email address' }, values: keep(fd) }
  const payload = await getPayloadClient()
  try {
    await sendAgentPasswordReset(payload, email)
  } catch (err) {
    payload.logger.error({ err, msg: 'Agent password reset failed' })
  }
  // Same answer whether or not the email exists, so accounts can't be discovered.
  return { ok: true, message: 'If an approved agent account uses that email, a reset link is on its way.' }
}

export async function setAgentPassword(_prev: FormState, fd: FormData): Promise<FormState> {
  const token = str(fd, 'token', 200)
  const password = String(fd.get('password') ?? '')
  const confirm = String(fd.get('confirm') ?? '')
  const errors: Record<string, string> = {}
  if (password.length < 8) errors.password = 'Use at least 8 characters'
  else if (password !== confirm) errors.confirm = 'The passwords do not match'
  if (Object.keys(errors).length) return { ok: false, errors }

  const payload = await getPayloadClient()
  try {
    const result = await payload.resetPassword({
      collection: 'agents',
      data: { token, password },
      overrideAccess: true,
    })
    if (result.token) {
      const jar = await cookies()
      jar.set(`${payload.config.cookiePrefix}-token`, result.token, {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'lax',
        path: '/',
        maxAge: 60 * 60 * 24 * 7,
      })
    }
  } catch {
    return { ok: false, message: 'This link has expired or was already used. Request a new one from the agent login page.' }
  }
  redirect('/agents/dashboard')
}

export async function logoutAgent(): Promise<void> {
  const payload = await getPayloadClient()
  const jar = await cookies()
  jar.delete(`${payload.config.cookiePrefix}-token`)
  redirect('/agents/login')
}
