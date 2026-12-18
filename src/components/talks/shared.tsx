/** Server-safe pieces shared by the talks booking engine and the pages that use it. */

export type SessionFormat = {
  id: number
  title: string
  tag?: string | null
  summary: string
  duration?: string | null
  highlighted?: boolean | null
  outcomes?: string[]
  priceNote?: string | null
}

/** Shape talk-package docs for the client component. */
export function toSessionFormats(
  docs: {
    id: number
    title: string
    tag?: string | null
    summary: string
    duration?: string | null
    highlighted?: boolean | null
    priceNote?: string | null
    outcomes?: { text: string }[] | null
  }[],
): SessionFormat[] {
  return docs.map((d) => ({
    id: d.id,
    title: d.title,
    tag: d.tag,
    summary: d.summary,
    duration: d.duration,
    highlighted: d.highlighted,
    priceNote: d.priceNote,
    outcomes: (d.outcomes ?? []).map((o) => o.text).filter(Boolean),
  }))
}

export const TALKS_COPY = {
  eyebrow: 'Pre-Final Exam Interventions',
  heading: 'Bring the Examiner Directly to Your Candidates',
  intro:
    'Most students lose critical marks not from a lack of knowledge, but from misunderstanding how examiners award and deduct marks. Book Okoro for targeted pre-exam clinics that transform candidate performance before exam day.',
  exams: ['WASSCE', 'NECO', 'BECE', 'IGCSE'],
}

export function ExamChips() {
  return (
    <p className="mt-5 flex flex-wrap items-center gap-2 text-sm text-muted">
      For candidate classes sitting
      {TALKS_COPY.exams.map((e) => (
        <span key={e} className="rounded border border-line bg-white px-2 py-0.5 font-mono text-xs text-ink">
          {e}
        </span>
      ))}
      and for English teachers.
    </p>
  )
}

