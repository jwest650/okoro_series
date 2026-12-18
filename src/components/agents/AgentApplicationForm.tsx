'use client'

import { applyAsAgent } from '@/app/(frontend)/actions/forms'
import { Field, Honeypot, Select, TextArea } from '@/components/forms/Field'
import { useFormAction } from '@/components/forms/useFormAction'
import { Notice } from '@/components/ui'

export function AgentApplicationForm({ roles, reach }: { roles: readonly string[]; reach: readonly { value: string; label: string }[] }) {
  const [state, action, pending, formKey] = useFormAction(applyAsAgent)

  if (state.ok) {
    return (
      <div role="status" className="py-4">
        <span className="flex h-12 w-12 items-center justify-center rounded-full bg-forest text-white" aria-hidden>
          <svg viewBox="0 0 20 20" className="h-6 w-6" fill="currentColor">
            <path fillRule="evenodd" d="M16.7 5.3a1 1 0 0 1 0 1.4l-8 8a1 1 0 0 1-1.4 0l-4-4a1 1 0 1 1 1.4-1.4L8 12.6l7.3-7.3a1 1 0 0 1 1.4 0z" clipRule="evenodd" />
          </svg>
        </span>
        <h3 className="mt-4 text-2xl">Application received</h3>
        <p className="mt-2 text-muted">
          Thank you. A confirmation is on its way{state.email ? <> to <strong className="text-charcoal">{state.email}</strong></> : ''}.
        </p>
        <ol className="mt-6 space-y-3 text-[15px]">
          {[
            ['Personal review', 'We review every application, and may contact you on WhatsApp about your plan.'],
            ['Approval email', 'Once approved, you get a link to set your password and open your agent dashboard.'],
            ['Start earning', 'Your dashboard has your referral link and code, and your co-branded marketing kit follows.'],
          ].map(([title, text], i) => (
            <li key={title} className="flex gap-3">
              <span className="flex h-6 w-6 flex-none items-center justify-center rounded-full bg-ink font-mono text-xs text-white">{i + 1}</span>
              <span><strong className="text-charcoal">{title}.</strong> <span className="text-muted">{text}</span></span>
            </li>
          ))}
        </ol>
      </div>
    )
  }

  return (
    <form key={formKey} action={action} className="relative grid gap-x-5 gap-y-5 sm:grid-cols-2" noValidate>
      <Honeypot />
      {state.message && (
        <div className="sm:col-span-2">
          <Notice tone="error">{state.message}</Notice>
        </div>
      )}
      <Field name="name" label="Full Name" required state={state} autoComplete="name" className="sm:col-span-2" />
      <Field name="country" label="Country" required state={state} autoComplete="country-name" placeholder="e.g., Ghana" />
      <Field name="city" label="City / Region" state={state} autoComplete="address-level2" placeholder="e.g., Kumasi, Ashanti Region" />
      <Select
        name="role"
        label="Current Role"
        required
        state={state}
        className="sm:col-span-2"
        options={[{ value: '', label: 'Select your role' }, ...roles.map((r) => ({ value: r, label: r }))]}
      />
      <Field name="email" label="Email Address" type="email" required state={state} autoComplete="email" />
      <Field
        name="whatsapp"
        label="WhatsApp Number"
        type="tel"
        required
        state={state}
        autoComplete="tel"
        placeholder="+233 24 123 4567"
        hint="Include your country code"
      />
      <Select
        name="networkReach"
        label="Estimated School Network Reach"
        required
        state={state}
        options={[{ value: '', label: 'Select reach' }, ...reach.map((r) => ({ value: r.value, label: r.label }))]}
      />
      <Field
        name="credentials"
        label="Teaching Credentials"
        state={state}
        placeholder="e.g., B.Ed English, WAEC examiner"
        hint="Optional"
      />
      <TextArea
        name="motivation"
        label="Brief Note on Your Distribution Plan"
        state={state}
        className="sm:col-span-2"
        rows={4}
        placeholder="Which schools, departments or bookshops will you reach, and how? e.g., 8 senior secondary schools in Kumasi through our English teachers' association."
      />
      <div className="space-y-3 text-sm sm:col-span-2">
        <label className="flex gap-3">
          <input
            type="checkbox"
            name="showInDirectory"
            defaultChecked={state.values ? state.values.showInDirectory === 'on' : true}
            className="mt-0.5 accent-[#14213d]" />
          <span>List me on the public “Find an agent” page (name, city and WhatsApp) once approved.</span>
        </label>
        <label className="flex gap-3">
          <input type="checkbox" name="terms" defaultChecked={state.values?.terms === 'on'} className="mt-0.5 accent-[#14213d]" aria-invalid={Boolean(state.errors?.terms) || undefined} />
          <span>
            I understand commission is paid on confirmed orders placed with my referral link, and that the programme terms may be updated.
            {state.errors?.terms && <span className="block text-oxblood">{state.errors.terms}</span>}
          </span>
        </label>
      </div>
      <div className="sm:col-span-2">
        <button type="submit" className="btn-primary w-full px-6 py-3.5 text-[15px]" disabled={pending}>
          {pending ? 'Submitting…' : 'Submit Country Agent Application'}
        </button>
        <p className="mt-2 text-center text-xs text-muted">No fee to join. We reply to every application.</p>
      </div>
    </form>
  )
}
