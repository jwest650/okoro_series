import type { Metadata } from 'next'
import Link from 'next/link'
import { redirect } from 'next/navigation'

import { AgentLoginForm } from '@/components/forms/AgentForms'
import { getCurrentAgent } from '@/lib/auth'
import { DEMO_AGENT, DEMO_LOGIN_ENABLED } from '@/lib/demo-accounts'

export const metadata: Metadata = { title: 'Agent login', robots: { index: false } }
export const dynamic = 'force-dynamic'

export default async function AgentLoginPage() {
  if (await getCurrentAgent()) redirect('/agents/dashboard')

  return (
    <section className="section">
      <div className="container-x max-w-md">
        <p className="eyebrow mb-2">Agents</p>
        <h1 className="text-4xl">Agent login</h1>
        <p className="mt-3 text-muted">Sign in to get your referral link and track your sales and commission.</p>
        <div className="card mt-8 p-6 sm:p-8">
          <AgentLoginForm demo={DEMO_LOGIN_ENABLED ? DEMO_AGENT : undefined} />
        </div>
        <p className="mt-6 text-sm text-muted">
          Not an agent yet? <Link href="/agents#apply" className="underline">Apply here</Link>. Need help?{' '}
          <Link href="/contact" className="underline">Contact us</Link>.
        </p>
      </div>
    </section>
  )
}
