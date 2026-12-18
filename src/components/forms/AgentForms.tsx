'use client'

import { useActionState, useState } from 'react'

import { loginAgent, requestAgentPasswordReset, setAgentPassword, type FormState } from '@/app/(frontend)/actions/forms'
import { Notice } from '@/components/ui'

import { Field } from './Field'
import { useFormAction } from './useFormAction'

type DemoLogin = { email: string; password: string }

/** `demo` is passed only in development: shows a one-click demo agent sign-in. */
export function AgentLoginForm({ demo }: { demo?: DemoLogin }) {
  const [mode, setMode] = useState<'login' | 'reset'>('login')
  return mode === 'login' ? (
    <LoginForm demo={demo} onForgot={() => setMode('reset')} />
  ) : (
    <ResetRequestForm onBack={() => setMode('login')} />
  )
}

function LoginForm({ demo, onForgot }: { demo?: DemoLogin; onForgot: () => void }) {
  const [state, action, pending, formKey] = useFormAction(loginAgent)
  return (
    <form key={formKey} action={action} className="grid gap-5">
      {state.message && <Notice tone="error">{state.message}</Notice>}
      <Field name="email" label="Email" type="email" required autoComplete="email" state={state} />
      <Field name="password" label="Password" type="password" required autoComplete="current-password" />
      <button type="submit" className="btn-dark" disabled={pending}>
        {pending ? 'Signing in…' : 'Sign in'}
      </button>
      <button type="button" onClick={onForgot} className="justify-self-start text-sm font-semibold text-ink underline underline-offset-4">
        Forgot password? / First time signing in?
      </button>
      {demo && (
        <div className="rounded-md border border-dashed border-ochre bg-ochre-soft/40 p-4 text-sm">
          <p className="font-semibold text-ink">Development only</p>
          <p className="mt-1 text-muted">
            Demo agent: <span className="font-mono">{demo.email}</span> / <span className="font-mono">{demo.password}</span>
          </p>
          <button
            type="submit"
            formNoValidate
            name="demo"
            value="1"
            className="btn-outline mt-3 w-full"
            disabled={pending}
            onClick={(e) => {
              const form = e.currentTarget.form
              if (!form) return
              ;(form.elements.namedItem('email') as HTMLInputElement).value = demo.email
              ;(form.elements.namedItem('password') as HTMLInputElement).value = demo.password
            }}
          >
            Sign in as demo agent
          </button>
        </div>
      )}
    </form>
  )
}

function ResetRequestForm({ onBack }: { onBack: () => void }) {
  const [state, action, pending] = useActionState<FormState, FormData>(requestAgentPasswordReset, { ok: false })
  return (
    <form action={action} className="grid gap-5">
      <p className="text-sm text-muted">Enter the email you applied with. If your account is approved, we will email you a link to set a new password.</p>
      {state.ok && state.message ? (
        <Notice tone="success">{state.message}</Notice>
      ) : (
        <>
          <Field name="email" label="Email" type="email" required autoComplete="email" state={state} />
          <button type="submit" className="btn-dark" disabled={pending}>
            {pending ? 'Sending…' : 'Email me a link'}
          </button>
        </>
      )}
      <button type="button" onClick={onBack} className="justify-self-start text-sm font-semibold text-ink underline underline-offset-4">
        ← Back to sign in
      </button>
    </form>
  )
}

export function SetPasswordForm({ token }: { token: string }) {
  const [state, action, pending] = useActionState<FormState, FormData>(setAgentPassword, { ok: false })
  return (
    <form action={action} className="grid gap-5">
      {state.message && <Notice tone="error">{state.message}</Notice>}
      <input type="hidden" name="token" value={token} />
      <Field
        name="password"
        label="New password"
        type="password"
        required
        minLength={8}
        autoComplete="new-password"
        state={state}
        hint="At least 8 characters."
      />
      <Field name="confirm" label="Confirm password" type="password" required autoComplete="new-password" state={state} />
      <button type="submit" className="btn-dark" disabled={pending}>
        {pending ? 'Saving…' : 'Save password & open dashboard'}
      </button>
    </form>
  )
}
