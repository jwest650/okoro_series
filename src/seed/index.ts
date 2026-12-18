/**
 * Fills an empty database with SAMPLE content so the site can be explored.
 * Everything here is placeholder text — replace it in the admin panel with
 * real titles, prices, credentials and testimonials before launch.
 *
 *   pnpm seed
 *
 * Safe to re-run: it skips anything that already exists.
 */
import crypto from 'crypto'
import config from '@payload-config'
import { PDFDocument, StandardFonts, rgb } from 'pdf-lib'
import { getPayload, type Payload } from 'payload'

import type { Book } from '@/payload-types'

import { BULK_TIERS, FLAGSHIP_BOOKS, HERO_COPY, TALK_PACKAGES, slugify } from './content'
import { DEMO_LOGIN_ENABLED } from '@/lib/demo-accounts'

import { applyDeskPosts } from './desk-posts'
import { ensureDemoLogins } from './demo-logins'
import { applyShopCatalog } from './shop-catalog'

type Lexical = NonNullable<Book['description']>

const text = (t: string) => ({ type: 'text', text: t, format: 0, detail: 0, mode: 'normal', style: '', version: 1 })
const block = (type: 'paragraph' | 'heading', t: string, tag?: string) => ({
  type,
  ...(tag ? { tag } : { textFormat: 0 }),
  format: '',
  indent: 0,
  version: 1,
  direction: 'ltr',
  children: [text(t)],
})
/** Lines starting with "## " become headings, the rest paragraphs. */
function rich(...lines: string[]): Lexical {
  return {
    root: {
      type: 'root',
      format: '',
      indent: 0,
      version: 1,
      direction: 'ltr',
      children: lines.map((l) => (l.startsWith('## ') ? block('heading', l.slice(3), 'h2') : block('paragraph', l))),
    },
  } as Lexical
}

async function samplePdf(title: string): Promise<Buffer> {
  const pdf = await PDFDocument.create()
  const serif = await pdf.embedFont(StandardFonts.TimesRoman)
  const bold = await pdf.embedFont(StandardFonts.TimesRomanBold)
  for (let i = 1; i <= 3; i++) {
    const page = pdf.addPage([420, 595])
    page.drawText(i === 1 ? title : `Chapter ${i - 1}`, { x: 40, y: 520, size: i === 1 ? 20 : 16, font: bold, color: rgb(0.08, 0.13, 0.24) })
    page.drawText('SAMPLE PDF — replace this file in the admin panel.', { x: 40, y: 490, size: 11, font: serif })
    page.drawText(`Page ${i}`, { x: 40, y: 460, size: 11, font: serif })
  }
  return Buffer.from(await pdf.save())
}

async function exists(payload: Payload, collection: 'books' | 'posts' | 'talk-packages', slug: string) {
  const res = await payload.find({ collection, where: { slug: { equals: slug } }, limit: 1, depth: 0, draft: true })
  return res.docs.length > 0
}

async function seed() {
  const payload = await getPayload({ config })
  const log = (m: string) => payload.logger.info(`[seed] ${m}`)

  // ---------- Admin user ----------
  const adminEmail = process.env.SEED_ADMIN_EMAIL || 'admin@okoroseries.test'
  const users = await payload.find({ collection: 'users', limit: 1, depth: 0 })
  if (!users.docs.length) {
    const password = process.env.SEED_ADMIN_PASSWORD || crypto.randomBytes(9).toString('base64url')
    await payload.create({ collection: 'users', data: { email: adminEmail, password, name: 'Site admin' } })
    log(`Admin user created → ${adminEmail} / ${password}  (change this password after logging in)`)
  } else {
    log('Admin user exists — skipped')
  }

  // ---------- Site settings ----------
  const settings = await payload.findGlobal({ slug: 'site-settings', depth: 0 })
  if (!settings.shortBio) {
    await payload.updateGlobal({
      slug: 'site-settings',
      data: {
        authorName: 'Mr. Okoro',
        authorTitle: 'English Examiner & Author of the Okoro Series',
        shortBio:
          'PLACEHOLDER BIO — An English teacher and experienced examiner who has spent years marking national English papers, now sharing that insight with students and teachers through talks and the Okoro Series.',
        bio: rich(
          'PLACEHOLDER — replace with the real biography in Admin → Site settings → Author.',
          '## Inside the marking room',
          'Describe years of examining, which papers and exam bodies, and roles held (e.g. team leader, chief examiner). Only include what can be verified.',
          '## Why the Okoro Series',
          'Explain how the books grew out of seeing the same avoidable mistakes on thousands of scripts.',
          '## Talks and lectures',
          'Summarise the schools and regions visited and the kind of feedback received.',
        ),
        credentials: [
          { text: 'PLACEHOLDER: Examiner, English Language (exam body)' },
          { text: 'PLACEHOLDER: XX years teaching English' },
          { text: 'PLACEHOLDER: Author of the Okoro Series' },
        ],
        examBodies: ['Exam body 1', 'Exam body 2'],
        ...HERO_COPY,
        testimonials: [
          {
            quote: 'SAMPLE TESTIMONIAL — our students finally understood what examiners look for in the essay section.',
            name: 'Replace with a real name',
            role: 'Principal, School name',
          },
          {
            quote: 'SAMPLE TESTIMONIAL — we ordered class sets for all our final-year students. Delivery was smooth.',
            name: 'Replace with a real name',
            role: 'Head of English, School name',
          },
          {
            quote: 'SAMPLE TESTIMONIAL — the past questions with examiner comments are the best revision material I have used.',
            name: 'Replace with a real name',
            role: 'Student',
          },
        ],
        defaultBulkTiers: BULK_TIERS,
        defaultCommissionRate: 10,
        bankDetails: 'PLACEHOLDER\nBank: —\nAccount name: —\nAccount number: —',
        email: 'hello@okoroseries.test',
        phone: '+000 000 000 0000',
        whatsapp: '',
        notificationEmail: adminEmail,
      },
    })
    log('Site settings filled with placeholders')
  }

  // ---------- Exchange rates & announcement (placeholders: verify before launch) ----------
  const current = await payload.findGlobal({ slug: 'site-settings', depth: 0 })
  if (!current.exchangeRates?.ghs && !current.exchangeRates?.gmd && !current.exchangeRates?.sle) {
    await payload.updateGlobal({
      slug: 'site-settings',
      data: {
        // APPROXIMATE placeholder rates per US$1 — update with current rates in Site settings.
        exchangeRates: { ghs: 15, gmd: 72, sle: 23 },
        announcement:
          current.announcement ||
          '2026/2027 Exam Season Bookings Now Open — Available for In-Person School Bootcamps & Virtual Masterclasses',
        announcementLink: current.announcementLink || '/talks#book',
      },
    })
    log('Placeholder exchange rates set (GHS 15, GMD 72, SLE 23 per $1) — verify before launch')
  }

  // ---------- Sample ebook PDF ----------
  let ebookFileId: number | undefined
  const files = await payload.find({ collection: 'ebook-files', limit: 1, depth: 0 })
  if (files.docs.length) {
    ebookFileId = files.docs[0].id
  } else {
    const data = await samplePdf('Okoro Series — Sample Ebook')
    const file = await payload.create({
      collection: 'ebook-files',
      data: { label: 'Sample PDF (replace)' },
      file: { data, mimetype: 'application/pdf', name: 'sample-ebook.pdf', size: data.length },
    })
    ebookFileId = file.id
    log('Sample ebook PDF uploaded')
  }

  // ---------- Books ----------
  const books = [
    {
      title: 'English Language for Senior Secondary',
      subtitle: 'The complete course, with examiner notes',
      level: 'senior' as const,
      exams: ['Final exam', 'Mock'],
      coverColor: 'ink' as const,
      summary: 'SAMPLE — Every topic in the senior English syllabus, explained with marking-scheme notes showing where candidates gain and lose marks.',
      highlights: ['Examiner notes on every topic', 'Graded practice exercises', 'Model answers with commentary'],
      printPriceNGN: 6500,
      printPriceUSD: 12,
      ebookPriceNGN: 4000,
      ebookPriceUSD: 7,
      featured: true,
      pages: 312,
      sortOrder: 10,
    },
    {
      slug: FLAGSHIP_BOOKS[1].slug,
      title: FLAGSHIP_BOOKS[1].title,
      subtitle: FLAGSHIP_BOOKS[1].subtitle,
      level: 'final' as const,
      exams: ['Final exam'],
      coverColor: 'oxblood' as const,
      summary: 'SAMPLE — A decade of past papers with complete answers and the examiner’s comments on common mistakes.',
      highlights: ['Objective and theory sections', 'Answers explained, not just given', 'Common-error notes from marking'],
      printPriceNGN: 5000,
      printPriceUSD: 10,
      ebookPriceNGN: 3000,
      ebookPriceUSD: 6,
      featured: true,
      pages: 280,
      sortOrder: 20,
    },
    {
      slug: FLAGSHIP_BOOKS[0].slug,
      title: FLAGSHIP_BOOKS[0].title,
      subtitle: FLAGSHIP_BOOKS[0].subtitle,
      level: 'senior' as const,
      exams: ['Final exam'],
      coverColor: 'forest' as const,
      summary: 'SAMPLE — How continuous writing is actually marked: content, organisation, expression and mechanical accuracy, with annotated scripts.',
      highlights: ['Annotated real-style scripts', 'Formal, informal and semi-formal letters', 'Speeches, articles and reports'],
      printPriceNGN: 4500,
      printPriceUSD: 9,
      ebookPriceNGN: 2500,
      ebookPriceUSD: 5,
      featured: true,
      pages: 196,
      sortOrder: 30,
    },
    {
      title: 'Comprehension & Summary Made Clear',
      level: 'senior' as const,
      exams: ['Final exam'],
      coverColor: 'amber' as const,
      summary: 'SAMPLE — A step-by-step method for comprehension and summary questions, with timed practice passages.',
      highlights: ['A repeatable method', '40 practice passages', 'Summary-writing checklists'],
      printPriceNGN: 4000,
      printPriceUSD: 8,
      featured: true,
      pages: 168,
      sortOrder: 40,
    },
    {
      title: 'Oral English & Lexis Drills',
      level: 'junior' as const,
      exams: ['Junior exam'],
      coverColor: 'ink' as const,
      summary: 'SAMPLE — Sounds, stress, intonation and vocabulary drills for junior students building a strong foundation.',
      printPriceNGN: 3500,
      printPriceUSD: 7,
      pages: 144,
      sortOrder: 50,
    },
    {
      title: 'The Teacher’s Companion',
      subtitle: 'Teaching to the marking scheme',
      level: 'teachers' as const,
      exams: [],
      coverColor: 'oxblood' as const,
      summary: 'SAMPLE — Lesson plans, marking guides and revision schedules for English teachers preparing final-year classes.',
      printPriceNGN: 7500,
      printPriceUSD: 15,
      ebookPriceNGN: 5000,
      ebookPriceUSD: 9,
      pages: 220,
      sortOrder: 60,
    },
  ]

  for (const b of books as (typeof books[number] & { slug?: string })[]) {
    const slug = b.slug ?? b.title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
    if (await exists(payload, 'books', slug)) continue
    const hasEbook = Boolean(b.ebookPriceNGN || b.ebookPriceUSD)
    await payload.create({
      collection: 'books',
      data: {
        ...b,
        slug,
        _status: 'published',
        highlights: (b.highlights ?? []).map((t) => ({ text: t })),
        printAvailable: true,
        ebookAvailable: hasEbook,
        ebookFile: hasEbook ? ebookFileId : undefined,
        edition: '2026 edition',
        description: rich(
          'SAMPLE DESCRIPTION — replace with the real description of this book.',
          'Explain who it is for, what is inside, and why it helps candidates score higher.',
        ),
      },
    })
    log(`Book: ${b.title}`)
  }

  // ---------- Bookshop catalogue (spec titles, prices, categories, badges) ----------
  await applyShopCatalog(payload, log)

  // ---------- Sample chapters (public previews) ----------
  const allBooks = await payload.find({ collection: 'books', limit: 100, depth: 0, draft: true })
  for (const book of allBooks.docs) {
    if (book.sampleChapter) continue
    const data = await samplePdf(`${book.title} — Sample chapter`)
    const file = await payload.create({
      collection: 'sample-files',
      data: { label: `Sample: ${book.title}` },
      file: { data, mimetype: 'application/pdf', name: `sample-${book.slug}.pdf`, size: data.length },
    })
    await payload.update({ collection: 'books', id: book.id, data: { sampleChapter: file.id }, draft: false })
    log(`Sample chapter: ${book.title}`)
  }

  // ---------- Talk packages (session formats) ----------
  for (const p of TALK_PACKAGES) {
    const slug = slugify(p.title)
    if (await exists(payload, 'talk-packages', slug)) continue
    await payload.create({ collection: 'talk-packages', data: { ...p, slug } })
    log(`Talk package: ${p.title}`)
  }

  // ---------- The Examiner's Desk (starter posts) ----------
  await applyDeskPosts(payload, log)

  // ---------- Demo logins (development only) ----------
  if (DEMO_LOGIN_ENABLED) await ensureDemoLogins(payload, log)

  log('Done.')
}

// `payload run` exits once the module has loaded, so await at the top level.
try {
  await seed()
  process.exit(0)
} catch (err) {
  console.error(err)
  process.exit(1)
}
