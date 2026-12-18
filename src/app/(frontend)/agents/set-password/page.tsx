import type { Metadata } from 'next'
import Link from 'next/link'

import { SetPasswordForm } from '@/components/forms/AgentForms'

export const metadata: Metadata = { title: 'Set your password', robots: { index: false } }
export const dynamic = 'force-dynamic'

export default async function SetPasswordPage({ searchParams }: { searchParams: Promise<{ token?: string }> }) {
  const { token } = await searchParams

  return (
    <section className="section">
      <div className="container-x max-w-md">
        <p className="eyebrow mb-2">Country agents</p>
        <h1 className="text-4xl">Set your password</h1>
        <p className="mt-3 text-muted">Choose a password for your agent dashboard. You will be signed in straight away.</p>
        <div className="card mt-8 p-6 sm:p-8">
          {token ? (
            <SetPasswordForm token={token} />
          ) : (
            <p className="text-sm">
              This link is incomplete. Open the link from your email again, or request a new one from the{' '}
              <Link href="/agents/login" className="underline">agent login</Link> page.
            </p>
          )}
        </div>
      </div>
    </section>
  )
}
