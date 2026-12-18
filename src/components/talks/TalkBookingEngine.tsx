'use client'

import { useRef, useState } from 'react'

import { submitBooking } from '@/app/(frontend)/actions/forms'
import { CopyButton } from '@/components/CopyButton'
import { Field, Honeypot, Select, TextArea } from '@/components/forms/Field'
import { useFormAction } from '@/components/forms/useFormAction'
import { Notice } from '@/components/ui'

import { ExamChips, TALKS_COPY, type SessionFormat } from './shared'

/**
 * Session-format cards (left, 5 cols) + booking inquiry card (right, 7 cols).
 * Picking a card pre-selects that format in the form, and vice versa.
 */
export function TalkBookingEngine({
  formats,
  defaultFormat,
  showHeading = true,
}: {
  formats: SessionFormat[]
  defaultFormat?: string
  showHeading?: boolean
}) {
  const initial =
    formats.find((f) => String(f.id) === defaultFormat)?.id ?? formats.find((f) => f.highlighted)?.id ?? formats[0]?.id
  const [selected, setSelected] = useState<number | undefined>(initial)
  const [formKey, setFormKey] = useState(0)
  const formRef = useRef<HTMLDivElement>(null)

  function choose(id: number) {
    setSelected(id)
    // On stacked (mobile/tablet) layouts, bring the form into view after choosing.
    if (window.matchMedia('(max-width: 1023px)').matches) {
      formRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
    }
  }

  return (
    <div>
      {showHeading && (
        <div className="mb-12 max-w-3xl">
          <p className="eyebrow mb-3">{TALKS_COPY.eyebrow}</p>
          <h2 className="text-3xl leading-tight sm:text-[2.6rem]">{TALKS_COPY.heading}</h2>
          <p className="mt-4 text-[17px] leading-relaxed text-muted">{TALKS_COPY.intro}</p>
          <ExamChips />
        </div>
      )}

      <div className="grid gap-8 lg:grid-cols-12 lg:gap-10">
        {/* Session formats */}
        <fieldset className="lg:col-span-5">
          <legend className="mb-4 text-sm font-semibold text-charcoal">1. Choose a session format</legend>
          <div className="grid gap-4">
            {formats.map((f) => {
              const isSelected = f.id === selected
              return (
                <label
                  key={f.id}
                  className={`group relative block cursor-pointer rounded-xl border bg-white p-5 transition-all sm:p-6 ${
                    isSelected
                      ? 'border-ink shadow-[0_12px_30px_-18px_rgba(20,33,61,.6)] ring-2 ring-ink'
                      : f.highlighted
                        ? 'border-ochre hover:shadow-md'
                        : 'border-line hover:border-ink/40 hover:shadow-md'
                  }`}
                >
                  <input
                    type="radio"
                    name="session-format-card"
                    value={f.id}
                    checked={isSelected}
                    onChange={() => choose(f.id)}
                    className="peer sr-only"
                  />
                  <span
                    className={`absolute top-5 right-5 flex h-6 w-6 items-center justify-center rounded-full border-2 transition-colors peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-ochre ${
                      isSelected ? 'border-ink bg-ink text-white' : 'border-line bg-white text-transparent'
                    }`}
                    aria-hidden
                  >
                    <svg viewBox="0 0 20 20" className="h-3.5 w-3.5" fill="currentColor">
                      <path fillRule="evenodd" d="M16.7 5.3a1 1 0 0 1 0 1.4l-8 8a1 1 0 0 1-1.4 0l-4-4a1 1 0 1 1 1.4-1.4L8 12.6l7.3-7.3a1 1 0 0 1 1.4 0z" clipRule="evenodd" />
                    </svg>
                  </span>
                  {f.tag &&
                    (f.highlighted ? (
                      <span className="badge mb-3">{f.tag}</span>
                    ) : (
                      <span className="mb-2 block text-[11px] font-semibold uppercase tracking-[0.14em] text-ochre-deep">{f.tag}</span>
                    ))}
                  <span className="block pr-8 font-display text-xl leading-snug text-ink">{f.title}</span>
                  <span className="mt-2 block text-[15px] leading-relaxed text-muted">{f.summary}</span>
                  {(f.duration || f.priceNote) && (
                    <span className="mt-3 block font-mono text-xs text-charcoal">
                      {[f.duration, f.priceNote].filter(Boolean).join(' · ')}
                    </span>
                  )}
                  {isSelected && f.outcomes && f.outcomes.length > 0 && (
                    <span className="mt-4 block space-y-1.5 border-t border-line pt-4">
                      {f.outcomes.map((o) => (
                        <span key={o} className="flex gap-2 text-sm text-charcoal">
                          <span className="text-forest" aria-hidden>✓</span>
                          {o}
                        </span>
                      ))}
                    </span>
                  )}
                </label>
              )
            })}
          </div>
        </fieldset>

        {/* Booking inquiry card */}
        <div ref={formRef} className="scroll-mt-[90px] lg:col-span-7">
          <p className="mb-4 text-sm font-semibold text-charcoal">2. Tell us about your school</p>
          <div className="card p-6 shadow-[0_24px_60px_-30px_rgba(20,33,61,.35)] sm:p-8">
            <BookingInquiry
              key={formKey}
              formats={formats}
              selected={selected}
              onSelect={setSelected}
              onReset={() => setFormKey((k) => k + 1)}
            />
          </div>
        </div>
      </div>
    </div>
  )
}

function BookingInquiry({
  formats,
  selected,
  onSelect,
  onReset,
}: {
  formats: SessionFormat[]
  selected?: number
  onSelect: (id: number) => void
  onReset: () => void
}) {
  const [state, action, pending, formKey] = useFormAction(submitBooking)

  if (state.ok && state.reference) {
    const format = formats.find((f) => f.id === selected)
    return (
      <div role="status" aria-live="polite">
        <div className="flex items-center gap-3">
          <span className="flex h-11 w-11 flex-none items-center justify-center rounded-full bg-forest text-white" aria-hidden>
            <svg viewBox="0 0 20 20" className="h-6 w-6" fill="currentColor">
              <path fillRule="evenodd" d="M16.7 5.3a1 1 0 0 1 0 1.4l-8 8a1 1 0 0 1-1.4 0l-4-4a1 1 0 1 1 1.4-1.4L8 12.6l7.3-7.3a1 1 0 0 1 1.4 0z" clipRule="evenodd" />
            </svg>
          </span>
          <div>
            <h3 className="text-2xl">Request received</h3>
            {format && <p className="text-sm text-muted">{format.title}</p>}
          </div>
        </div>

        <div className="mt-6 rounded-lg border border-dashed border-ink/30 bg-paper p-5">
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-muted">Your booking reference</p>
          <div className="mt-2 flex flex-wrap items-center gap-3">
            <p className="font-mono text-3xl font-semibold tracking-wide text-ink">{state.reference}</p>
            <CopyButton value={state.reference} label="Copy" />
          </div>
          {state.email && (
            <p className="mt-2 text-sm text-muted">
              A confirmation has been sent to <span className="font-medium text-charcoal">{state.email}</span>.
            </p>
          )}
        </div>

        <h4 className="mt-7 font-sans text-sm font-semibold text-charcoal">What happens next</h4>
        <ol className="mt-3 space-y-3">
          {[
            ['Availability check', 'We check the calendar against your preferred date or exam window.'],
            ['Tailored proposal within 2 working days', 'Format, logistics, focus areas and fee — by email and WhatsApp.'],
            ['Confirm & reserve', 'Once you confirm, the date is held for your candidates.'],
          ].map(([title, text], i) => (
            <li key={title} className="flex gap-3">
              <span className="flex h-6 w-6 flex-none items-center justify-center rounded-full bg-ink font-mono text-xs text-white">{i + 1}</span>
              <span className="text-[15px]">
                <span className="font-semibold text-charcoal">{title}.</span> <span className="text-muted">{text}</span>
              </span>
            </li>
          ))}
        </ol>

        <button type="button" onClick={onReset} className="mt-7 text-sm font-semibold text-ink underline underline-offset-4">
          Submit another request
        </button>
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
      <Field
        name="organisation"
        label="School / Organization Name"
        placeholder="e.g., St. Augustine's Senior Secondary School"
        required
        state={state}
        autoComplete="organization"
      />
      <Field
        name="contactName"
        label="Contact Person & Role"
        placeholder="e.g., Mrs. Amina Conteh, Head of English"
        required
        state={state}
        autoComplete="name"
      />
      <Field name="email" label="Email Address" type="email" required state={state} autoComplete="email" placeholder="name@school.edu" />
      <Field name="phone" label="WhatsApp / Phone Number" type="tel" required state={state} autoComplete="tel" placeholder="+220 …" />
      <Field
        name="country"
        label="Country & City"
        placeholder="e.g., Banjul, The Gambia / Accra, Ghana"
        required
        state={state}
      />
      <Select
        name="package"
        label="Session Format"
        required
        state={state}
        value={selected ? String(selected) : ''}
        onChange={(e) => onSelect(Number(e.target.value))}
        options={[{ value: '', label: 'Select a format' }, ...formats.map((f) => ({ value: String(f.id), label: f.title }))]}
      />
      <Field
        name="examWindow"
        label="Preferred Date / Exam Window"
        placeholder="e.g., 2nd week of March, or before mocks"
        state={state}
      />
      <Field
        name="audienceSize"
        label="Estimated Audience Size"
        type="number"
        min={1}
        inputMode="numeric"
        placeholder="e.g., 150 Candidates"
        state={state}
      />
      <TextArea
        name="message"
        label="Specific Focus Areas"
        state={state}
        className="sm:col-span-2"
        rows={3}
        placeholder="e.g., Summary writing, formal letter structure, oral English..."
      />
      <div className="flex flex-col gap-3 sm:col-span-2 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-xs text-muted">No commitment — we reply with availability and a tailored proposal.</p>
        <button type="submit" className="btn-primary whitespace-nowrap px-6 py-3.5 text-[15px]" disabled={pending}>
          {pending ? 'Sending…' : 'Request Speaking Availability'}
        </button>
      </div>
    </form>
  )
}
