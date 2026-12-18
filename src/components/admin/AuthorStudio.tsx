'use client'

import { Button } from '@payloadcms/ui'
import { useRef, useState, type ReactNode } from 'react'

import { BOOK_CATEGORIES, BOOK_LEVELS } from '@/lib/catalog'
import { POST_CATEGORIES, summaryFromMarkdown } from '@/lib/desk'

import { MarkdownPreview } from './MarkdownPreview'
import { createStudioEbook, publishStudioInsight, type StudioResult } from './studio-actions'
import './studio.scss'

/**
 * Author Studio: the two everyday jobs (add an e-book, post a short insight)
 * as simple forms on the admin dashboard. Everything else stays in the full
 * editors in the sidebar.
 */

type Tab = 'ebook' | 'insight'

/** `directUploads`: files go straight from the browser to R2 (set when R2 is configured). */
export function AuthorStudio({ directUploads = false }: { directUploads?: boolean }) {
  const [tab, setTab] = useState<Tab>('ebook')
  return (
    <section className="studio" aria-labelledby="studio-heading">
      <header className="studio__head">
        <div>
          <p className="studio__eyebrow">Author Studio</p>
          <h2 id="studio-heading" className="studio__title">What would you like to publish?</h2>
        </div>
        <a className="studio__site-link" href="/" target="_blank" rel="noreferrer">
          View the website ↗
        </a>
      </header>
      <div className="studio__tabs" role="tablist">
        <TabButton active={tab === 'ebook'} onClick={() => setTab('ebook')}>Upload New E-Book</TabButton>
        <TabButton active={tab === 'insight'} onClick={() => setTab('insight')}>Publish Short Insight</TabButton>
      </div>
      <div className="studio__panel" role="tabpanel">
        {/* Both stay mounted so switching tabs never loses what was typed. */}
        <div hidden={tab !== 'ebook'}>
          <EbookForm directUploads={directUploads} />
        </div>
        <div hidden={tab !== 'insight'}>
          <InsightForm />
        </div>
      </div>
    </section>
  )
}

function TabButton({ active, onClick, children }: { active: boolean; onClick: () => void; children: ReactNode }) {
  return (
    <button type="button" role="tab" aria-selected={active} className="studio__tab" onClick={onClick}>
      {children}
    </button>
  )
}

/* ------------------------------------------------------------------ */
/* Shared bits                                                        */
/* ------------------------------------------------------------------ */

type Errors = Record<string, string>

function Field({
  label,
  name,
  errors,
  hint,
  required,
  children,
}: {
  label: string
  name: string
  errors: Errors
  hint?: ReactNode
  required?: boolean
  children: ReactNode
}) {
  return (
    <div className={`studio__field${errors[name] ? ' studio__field--error' : ''}`}>
      <label htmlFor={`studio-${name}`} className="studio__label">
        {label}
        {required && <span className="studio__req"> *</span>}
      </label>
      {children}
      {errors[name] ? <p className="studio__error">{errors[name]}</p> : hint && <p className="studio__hint">{hint}</p>}
    </div>
  )
}

function Done({ result, kind, onReset }: { result: StudioResult; kind: 'ebook' | 'insight'; onReset: () => void }) {
  const collection = kind === 'ebook' ? 'books' : 'posts'
  const publicPath = kind === 'ebook' ? `/books/${result.slug}` : `/insights/${result.slug}`
  return (
    <div className="studio__done" role="status">
      <p className="studio__done-title">
        {result.published
          ? kind === 'ebook'
            ? 'E-book published. It is now on the e-book page and in the shop.'
            : 'Insight published on The Examiner’s Desk.'
          : 'Saved as a draft. It is not on the website yet.'}
      </p>
      <div className="studio__actions">
        {result.published && (
          <Button el="anchor" url={publicPath} newTab buttonStyle="secondary" size="medium">
            View on the website
          </Button>
        )}
        <Button el="anchor" url={`/admin/collections/${collection}/${result.id}`} buttonStyle="secondary" size="medium">
          {kind === 'insight' ? 'Open in full editor (live preview)' : 'Open in full editor'}
        </Button>
        <Button buttonStyle="primary" size="medium" onClick={onReset}>
          {kind === 'ebook' ? 'Add another e-book' : 'Write another insight'}
        </Button>
      </div>
    </div>
  )
}

type UploadCollection = 'media' | 'ebook-files'

async function errorMessage(res: Response, fallback: string) {
  const json = await res.json().catch(() => ({}))
  return json?.errors?.map((e: { message?: string }) => e.message).filter(Boolean).join(', ') || fallback
}

/**
 * Sends the file straight to R2 and returns the `file` reference Payload
 * expects instead of the bytes (the same steps the admin's own upload field uses):
 * 1. ask the server for a short-lived signed upload link (admins only),
 * 2. PUT the file to R2 with it,
 * 3. hand back the server-signed receipt so the record can be created.
 */
async function uploadToR2(collection: UploadCollection, file: File): Promise<string> {
  const mimeType = file.type || (file.name.toLowerCase().endsWith('.epub') ? 'application/epub+zip' : '')
  const signed = await fetch('/api/storage-s3-generate-signed-url', {
    method: 'POST',
    credentials: 'include',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ collectionSlug: collection, filename: file.name, filesize: file.size, mimeType }),
  })
  if (!signed.ok) throw new Error(await errorMessage(signed, `Could not start the upload of ${file.name}.`))
  const { url, headers, filename, clientUploadContext } = await signed.json()

  const put = await fetch(url, { method: 'PUT', headers, body: file })
  if (!put.ok) {
    throw new Error(
      `Upload of ${file.name} to storage failed (${put.status}). If this keeps happening, check the bucket's CORS settings.`,
    )
  }
  return JSON.stringify({
    clientUploadContext: { prefix: clientUploadContext.prefix, signedReceipt: clientUploadContext.signedReceipt },
    collectionSlug: collection,
    filename: filename || file.name,
    mimeType,
    size: file.size,
  })
}

/** Creates the upload record: with R2, the file is already in the bucket; otherwise it is sent here. */
async function uploadFile(collection: UploadCollection, file: File, data: Record<string, string>, direct: boolean) {
  const body = new FormData()
  body.append('_payload', JSON.stringify(data))
  body.append('file', direct ? await uploadToR2(collection, file) : file)
  const res = await fetch(`/api/${collection}`, { method: 'POST', body, credentials: 'include' })
  const json = await res.json().catch(() => ({}))
  if (!res.ok || !json?.doc?.id) {
    throw new Error(json?.errors?.map((e: { message?: string }) => e.message).filter(Boolean).join(', ') || `Could not upload ${file.name}.`)
  }
  return json.doc.id as number
}

async function removeUpload(collection: UploadCollection, id: number) {
  await fetch(`/api/${collection}/${id}`, { method: 'DELETE', credentials: 'include' }).catch(() => undefined)
}

/* ------------------------------------------------------------------ */
/* Upload New E-Book                                                  */
/* ------------------------------------------------------------------ */

const EMPTY_EBOOK = { title: '', category: '', level: 'final', summary: '', priceUSD: '', priceNGN: '', excerpt: '' }

function EbookForm({ directUploads }: { directUploads: boolean }) {
  const [values, setValues] = useState(EMPTY_EBOOK)
  const [cover, setCover] = useState<File | null>(null)
  const [pdf, setPdf] = useState<File | null>(null)
  const [epub, setEpub] = useState<File | null>(null)
  const [errors, setErrors] = useState<Errors>({})
  const [message, setMessage] = useState('')
  const [busy, setBusy] = useState('')
  const [done, setDone] = useState<StudioResult | null>(null)
  const [formKey, setFormKey] = useState(0)

  const set = (name: keyof typeof EMPTY_EBOOK) => (e: { target: { value: string } }) => {
    setValues((v) => ({ ...v, [name]: e.target.value }))
    setErrors(({ [name]: _, ...rest }) => rest)
  }

  function reset() {
    setValues(EMPTY_EBOOK)
    setCover(null)
    setPdf(null)
    setEpub(null)
    setErrors({})
    setMessage('')
    setDone(null)
    setFormKey((k) => k + 1)
  }

  async function submit(publish: boolean) {
    // Check the basics before uploading anything, so files are not left behind.
    const local: Errors = {}
    if (!values.title.trim()) local.title = 'Enter the book title.'
    if (!values.summary.trim()) local.summary = 'Add a one or two sentence description for the card.'
    if (!(Number(values.priceUSD) > 0)) local.priceUSD = 'Enter the e-book price in US dollars.'
    if (!pdf) local.pdf = 'Upload the PDF buyers will download.'
    if (Object.keys(local).length) {
      setErrors(local)
      setMessage('Please check the highlighted fields.')
      return
    }

    setMessage('')
    const uploaded: { collection: UploadCollection; id: number }[] = []
    try {
      let coverId: number | undefined
      if (cover) {
        setBusy('Uploading cover…')
        coverId = await uploadFile('media', cover, { alt: `${values.title.trim()} cover` }, directUploads)
        uploaded.push({ collection: 'media', id: coverId })
      }
      setBusy('Uploading PDF…')
      const pdfId = await uploadFile('ebook-files', pdf!, { label: `${values.title.trim()} (PDF)` }, directUploads)
      uploaded.push({ collection: 'ebook-files', id: pdfId })
      let epubId: number | undefined
      if (epub) {
        setBusy('Uploading EPUB…')
        epubId = await uploadFile('ebook-files', epub, { label: `${values.title.trim()} (EPUB)` }, directUploads)
        uploaded.push({ collection: 'ebook-files', id: epubId })
      }

      setBusy(publish ? 'Publishing…' : 'Saving draft…')
      const result = await createStudioEbook({ ...values, coverId, pdfId, epubId, publish })
      if (!result.ok) {
        await Promise.all(uploaded.map((u) => removeUpload(u.collection, u.id)))
        setErrors(result.errors ?? {})
        setMessage(result.message ?? 'Could not save the e-book.')
      } else {
        setDone(result)
      }
    } catch (err) {
      await Promise.all(uploaded.map((u) => removeUpload(u.collection, u.id)))
      setMessage(err instanceof Error ? err.message : 'Upload failed. Please try again.')
    } finally {
      setBusy('')
    }
  }

  if (done) return <Done result={done} kind="ebook" onReset={reset} />

  return (
    <form key={formKey} className="studio__form" onSubmit={(e) => (e.preventDefault(), submit(true))} noValidate>
      {message && <p className="studio__banner" role="alert">{message}</p>}
      <div className="studio__grid">
        <Field label="Title" name="title" errors={errors} required>
          <input id="studio-title" className="studio__input" value={values.title} onChange={set('title')} placeholder="e.g. WASSCE English Past Questions 2015–2026" />
        </Field>
        <div className="studio__row">
          <Field label="Category" name="category" errors={errors}>
            <select id="studio-category" className="studio__input" value={values.category} onChange={set('category')}>
              <option value="">No category</option>
              {BOOK_CATEGORIES.map((c) => <option key={c.value} value={c.value}>{c.label}</option>)}
            </select>
          </Field>
          <Field label="Who is it for?" name="level" errors={errors} required>
            <select id="studio-level" className="studio__input" value={values.level} onChange={set('level')}>
              {BOOK_LEVELS.map((l) => <option key={l.value} value={l.value}>{l.label}</option>)}
            </select>
          </Field>
        </div>
        <Field label="Short description" name="summary" errors={errors} required hint="One or two sentences, shown on the e-book card.">
          <textarea id="studio-summary" className="studio__input" rows={2} value={values.summary} onChange={set('summary')} />
        </Field>
        <div className="studio__row">
          <Field label="Price (US$)" name="priceUSD" errors={errors} required hint="Other currencies are worked out from Site settings.">
            <input id="studio-priceUSD" className="studio__input" inputMode="decimal" value={values.priceUSD} onChange={set('priceUSD')} placeholder="6.50" />
          </Field>
          <Field label="Price (₦), optional" name="priceNGN" errors={errors} hint="Leave empty to convert from the dollar price.">
            <input id="studio-priceNGN" className="studio__input" inputMode="decimal" value={values.priceNGN} onChange={set('priceNGN')} />
          </Field>
        </div>
        <Field
          label="Sample excerpt"
          name="excerpt"
          errors={errors}
          hint={<>Shown in the free “Read Sample” reader. Leave a blank line between paragraphs; <code>## Heading</code> and <code>**bold**</code> work.</>}
        >
          <textarea id="studio-excerpt" className="studio__input studio__input--mono" rows={7} value={values.excerpt} onChange={set('excerpt')} />
        </Field>
        <div className="studio__row studio__row--files">
          <FilePick label="Cover image" name="cover" accept="image/*" file={cover} onPick={setCover} errors={errors} hint="JPG or PNG, portrait." />
          <FilePick label="E-book PDF" name="pdf" accept="application/pdf,.pdf" file={pdf} onPick={(f) => { setPdf(f); setErrors(({ pdf: _, ...r }) => r) }} errors={errors} required hint="Stamped with each buyer’s details." />
          <FilePick label="EPUB (optional)" name="epub" accept="application/epub+zip,.epub" file={epub} onPick={setEpub} errors={errors} hint="Offered alongside the PDF." />
        </div>
      </div>
      <div className="studio__actions studio__actions--end">
        {busy && <span className="studio__busy" aria-live="polite">{busy}</span>}
        <Button buttonStyle="secondary" size="medium" disabled={!!busy} onClick={() => submit(false)}>Save as draft</Button>
        <Button type="submit" buttonStyle="primary" size="medium" disabled={!!busy}>Publish e-book</Button>
      </div>
    </form>
  )
}

function FilePick({
  label,
  name,
  accept,
  file,
  onPick,
  errors,
  hint,
  required,
}: {
  label: string
  name: string
  accept: string
  file: File | null
  onPick: (f: File | null) => void
  errors: Errors
  hint?: string
  required?: boolean
}) {
  const ref = useRef<HTMLInputElement>(null)
  return (
    <Field label={label} name={name} errors={errors} hint={hint} required={required}>
      <div className={`studio__file${file ? ' studio__file--set' : ''}`}>
        <input
          ref={ref}
          id={`studio-${name}`}
          type="file"
          accept={accept}
          className="studio__file-input"
          onChange={(e) => onPick(e.target.files?.[0] ?? null)}
        />
        <span className="studio__file-name">{file ? `${file.name} · ${formatSize(file.size)}` : 'Choose a file…'}</span>
        {file && (
          <button
            type="button"
            className="studio__file-clear"
            onClick={() => {
              onPick(null)
              if (ref.current) ref.current.value = ''
            }}
          >
            Remove
          </button>
        )}
      </div>
    </Field>
  )
}

function formatSize(bytes: number) {
  return bytes > 1024 * 1024 ? `${(bytes / 1024 / 1024).toFixed(1)} MB` : `${Math.max(1, Math.round(bytes / 1024))} KB`
}

/* ------------------------------------------------------------------ */
/* Publish Short Insight                                              */
/* ------------------------------------------------------------------ */

const EMPTY_INSIGHT = { title: '', category: 'tip', summary: '', body: '', readMinutes: '' }

const TOOLBAR: { label: string; title: string; wrap?: [string, string]; prefix?: string }[] = [
  { label: 'B', title: 'Bold', wrap: ['**', '**'] },
  { label: 'I', title: 'Italic', wrap: ['*', '*'] },
  { label: 'H', title: 'Heading', prefix: '## ' },
  { label: '•', title: 'Bullet list', prefix: '- ' },
  { label: '1.', title: 'Numbered list', prefix: '1. ' },
  { label: '❝', title: 'Quote', prefix: '> ' },
  { label: 'Link', title: 'Link', wrap: ['[', '](https://)'] },
]

function InsightForm() {
  const [values, setValues] = useState(EMPTY_INSIGHT)
  const [errors, setErrors] = useState<Errors>({})
  const [message, setMessage] = useState('')
  const [busy, setBusy] = useState(false)
  const [done, setDone] = useState<StudioResult | null>(null)
  const bodyRef = useRef<HTMLTextAreaElement>(null)

  const set = (name: keyof typeof EMPTY_INSIGHT) => (e: { target: { value: string } }) => {
    setValues((v) => ({ ...v, [name]: e.target.value }))
    setErrors(({ [name]: _, ...rest }) => rest)
  }

  function format(tool: (typeof TOOLBAR)[number]) {
    const el = bodyRef.current
    if (!el) return
    const { selectionStart: start, selectionEnd: end, value } = el
    let next: string
    let cursor: [number, number]
    if (tool.wrap) {
      const [a, b] = tool.wrap
      const picked = value.slice(start, end) || (tool.title === 'Link' ? 'link text' : 'text')
      next = value.slice(0, start) + a + picked + b + value.slice(end)
      cursor = [start + a.length, start + a.length + picked.length]
    } else {
      const lineStart = value.lastIndexOf('\n', start - 1) + 1
      next = value.slice(0, lineStart) + tool.prefix + value.slice(lineStart)
      cursor = [start + tool.prefix!.length, end + tool.prefix!.length]
    }
    setValues((v) => ({ ...v, body: next }))
    requestAnimationFrame(() => {
      el.focus()
      el.setSelectionRange(...cursor)
    })
  }

  async function submit(publish: boolean) {
    setBusy(true)
    setMessage('')
    const result = await publishStudioInsight({ ...values, publish }).catch(
      (): StudioResult => ({ ok: false, message: 'Could not reach the server. Please try again.' }),
    )
    setBusy(false)
    if (result.ok) setDone(result)
    else {
      setErrors(result.errors ?? {})
      setMessage(result.message ?? 'Could not save the insight.')
    }
  }

  function reset() {
    setValues(EMPTY_INSIGHT)
    setErrors({})
    setMessage('')
    setDone(null)
  }

  if (done) return <Done result={done} kind="insight" onReset={reset} />

  const category = POST_CATEGORIES.find((c) => c.value === values.category)
  const words = values.body.trim() ? values.body.trim().split(/\s+/).length : 0
  const minutes = Number(values.readMinutes) || Math.max(1, Math.round(words / 200))
  const lede = values.summary.trim() || summaryFromMarkdown(values.body)

  return (
    <form className="studio__form" onSubmit={(e) => (e.preventDefault(), submit(true))} noValidate>
      {message && <p className="studio__banner" role="alert">{message}</p>}
      <div className="studio__split">
        <div className="studio__grid">
          <Field label="Headline" name="title" errors={errors} required>
            <input id="studio-title-insight" className="studio__input" value={values.title} onChange={set('title')} />
          </Field>
          <div className="studio__row">
            <Field label="Category" name="category" errors={errors} required>
              <select id="studio-category-insight" className="studio__input" value={values.category} onChange={set('category')}>
                {POST_CATEGORIES.map((c) => <option key={c.value} value={c.value}>{c.label}</option>)}
              </select>
            </Field>
            <Field label="Read time (min)" name="readMinutes" errors={errors} hint={`Empty = about ${Math.max(1, Math.round(words / 200))}`}>
              <input id="studio-readMinutes" className="studio__input" inputMode="numeric" value={values.readMinutes} onChange={set('readMinutes')} />
            </Field>
          </div>
          <Field
            label="Card summary (optional)"
            name="summary"
            errors={errors}
            hint={`${values.summary.length}/280 · Empty = the first paragraph is used.`}
          >
            <textarea id="studio-summary-insight" className="studio__input" rows={2} maxLength={280} value={values.summary} onChange={set('summary')} />
          </Field>
          <Field label="The note" name="body" errors={errors} required>
            <div className="studio__editor">
              <div className="studio__toolbar" role="toolbar" aria-label="Formatting">
                {TOOLBAR.map((t) => (
                  <button key={t.title} type="button" title={t.title} aria-label={t.title} onClick={() => format(t)}>
                    {t.label}
                  </button>
                ))}
              </div>
              <textarea
                id="studio-body"
                ref={bodyRef}
                className="studio__input studio__input--mono studio__body"
                rows={14}
                value={values.body}
                onChange={set('body')}
                placeholder={'Write the note here.\n\n## A heading\n\nLeave a blank line between paragraphs. Use the buttons above for bold, lists and quotes.'}
              />
            </div>
          </Field>
        </div>

        <aside className="studio__preview" aria-label="Live preview">
          <p className="studio__preview-label">Live preview</p>
          <div className="studio__preview-card">
            <div className="studio__preview-meta">
              <span className={`studio__badge studio__badge--${values.category}`}>{category?.label.replace(/ \(.*\)$/, '')}</span>
              <span>Today · {minutes} min read</span>
            </div>
            <h3 className="studio__preview-title">{values.title || 'Your headline'}</h3>
            {lede && <p className="studio__preview-lede">{lede}</p>}
            <div className="studio__prose">
              {values.body.trim() ? <MarkdownPreview markdown={values.body} /> : <p className="studio__muted">Your note will appear here as you type.</p>}
            </div>
          </div>
        </aside>
      </div>
      <div className="studio__actions studio__actions--end">
        {busy && <span className="studio__busy" aria-live="polite">Saving…</span>}
        <Button buttonStyle="secondary" size="medium" disabled={busy} onClick={() => submit(false)}>Save as draft</Button>
        <Button type="submit" buttonStyle="primary" size="medium" disabled={busy}>Publish insight</Button>
      </div>
    </form>
  )
}
