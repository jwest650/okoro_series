import type { FormState } from '@/app/(frontend)/actions/forms'

type Common = {
  name: string
  label: string
  state?: FormState
  required?: boolean
  hint?: string
  className?: string
}

function ErrorText({ state, name }: { state?: FormState; name: string }) {
  const error = state?.errors?.[name]
  return error ? (
    <p id={`${name}-error`} className="mt-1 text-sm text-oxblood">
      {error}
    </p>
  ) : null
}

export function Field({
  name,
  label,
  state,
  required,
  hint,
  className = '',
  defaultValue,
  ...input
}: Common & React.InputHTMLAttributes<HTMLInputElement>) {
  const invalid = Boolean(state?.errors?.[name])
  // Refill after a failed submit (React resets the form once the action returns).
  const refill = input.type === 'password' ? undefined : (state?.values?.[name] ?? defaultValue)
  return (
    <div className={className}>
      <label htmlFor={name} className="field-label">
        {label}
        {required && <span className="text-oxblood"> *</span>}
      </label>
      <input
        id={name}
        name={name}
        required={required}
        aria-invalid={invalid || undefined}
        aria-describedby={invalid ? `${name}-error` : undefined}
        className={`field ${invalid ? 'border-oxblood' : ''}`}
        defaultValue={refill}
        {...input}
      />
      {hint && <p className="mt-1 text-xs text-muted">{hint}</p>}
      <ErrorText state={state} name={name} />
    </div>
  )
}

export function TextArea({
  name,
  label,
  state,
  required,
  hint,
  className = '',
  defaultValue,
  ...input
}: Common & React.TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return (
    <div className={className}>
      <label htmlFor={name} className="field-label">
        {label}
        {required && <span className="text-oxblood"> *</span>}
      </label>
      <textarea
        id={name}
        name={name}
        required={required}
        rows={4}
        className="field"
        defaultValue={state?.values?.[name] ?? defaultValue}
        {...input}
      />
      {hint && <p className="mt-1 text-xs text-muted">{hint}</p>}
      <ErrorText state={state} name={name} />
    </div>
  )
}

export function Select({
  name,
  label,
  state,
  required,
  className = '',
  options,
  defaultValue,
  ...input
}: Common & React.SelectHTMLAttributes<HTMLSelectElement> & { options: { value: string; label: string }[] }) {
  // Controlled selects (value + onChange) manage themselves; otherwise refill after a failed submit.
  const refill = 'value' in input ? undefined : (state?.values?.[name] ?? defaultValue)
  return (
    <div className={className}>
      <label htmlFor={name} className="field-label">
        {label}
        {required && <span className="text-oxblood"> *</span>}
      </label>
      <select
        id={name}
        name={name}
        required={required}
        className="field"
        aria-invalid={Boolean(state?.errors?.[name]) || undefined}
        {...(refill !== undefined ? { defaultValue: refill } : {})}
        {...input}
      >
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
      <ErrorText state={state} name={name} />
    </div>
  )
}

/** Hidden from people; bots fill it and get silently ignored. */
export function Honeypot() {
  return (
    <div aria-hidden className="absolute -left-[9999px] h-0 w-0 overflow-hidden">
      <label>
        Website
        <input type="text" name="website" tabIndex={-1} autoComplete="off" />
      </label>
    </div>
  )
}
