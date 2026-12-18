'use server'

import config from '@payload-config'
import { convertMarkdownToLexical, editorConfigFactory } from '@payloadcms/richtext-lexical'
import { headers } from 'next/headers'
import { getPayload, type Payload } from 'payload'

import { BOOK_CATEGORIES, BOOK_LEVELS } from '@/lib/catalog'
import { POST_CATEGORIES, summaryFromMarkdown } from '@/lib/desk'

/**
 * Author Studio (admin dashboard) actions. Files are uploaded beforehand through
 * Payload's own upload API, so these only receive the new upload ids.
 */

export type StudioResult = {
  ok: boolean
  message?: string
  errors?: Record<string, string>
  id?: string | number
  slug?: string | null
  published?: boolean
}

export type StudioEbookInput = {
  title: string
  category: string
  level: string
  summary: string
  priceUSD: string
  priceNGN: string
  excerpt: string
  coverId?: string | number
  pdfId?: string | number
  epubId?: string | number
  publish: boolean
}

export type StudioInsightInput = {
  title: string
  category: string
  summary: string
  body: string
  readMinutes: string
  publish: boolean
}

async function signedInAdmin() {
  const payload = await getPayload({ config })
  const { user } = await payload.auth({ headers: await headers() })
  return user && user.collection === 'users' ? { payload, user } : null
}

async function markdownToLexical(payload: Payload, markdown: string) {
  const editorConfig = await editorConfigFactory.default({ config: payload.config })
  return convertMarkdownToLexical({ editorConfig, markdown })
}

function price(value: string): number | null | undefined {
  if (!value.trim()) return undefined
  const n = Number(value.replace(/[^\d.]/g, ''))
  return Number.isFinite(n) && n > 0 ? Math.round(n * 100) / 100 : null
}

function failure(err: unknown): StudioResult {
  const message = err instanceof Error && err.message ? err.message : 'Something went wrong. Please try again.'
  return { ok: false, message }
}

export async function createStudioEbook(input: StudioEbookInput): Promise<StudioResult> {
  const session = await signedInAdmin()
  if (!session) return { ok: false, message: 'Your admin session has ended. Please sign in again.' }
  const { payload, user } = session

  const title = input.title.trim()
  const summary = input.summary.trim()
  const usd = price(input.priceUSD)
  const ngn = price(input.priceNGN)
  const errors: Record<string, string> = {}
  if (!title) errors.title = 'Enter the book title.'
  if (!summary) errors.summary = 'Add a one or two sentence description for the card.'
  if (usd == null) errors.priceUSD = 'Enter the e-book price in US dollars.'
  if (ngn === null) errors.priceNGN = 'Enter a valid naira amount, or leave it empty.'
  if (!BOOK_LEVELS.some((l) => l.value === input.level)) errors.level = 'Choose who the book is for.'
  if (input.category && !BOOK_CATEGORIES.some((c) => c.value === input.category)) errors.category = 'Choose a category.'
  if (!input.pdfId) errors.pdf = 'Upload the PDF buyers will download.'
  if (Object.keys(errors).length) return { ok: false, errors, message: 'Please check the highlighted fields.' }

  try {
    const book = await payload.create({
      collection: 'books',
      user,
      overrideAccess: false,
      data: {
        title,
        summary,
        level: input.level as (typeof BOOK_LEVELS)[number]['value'],
        category: (input.category || undefined) as (typeof BOOK_CATEGORIES)[number]['value'] | undefined,
        printAvailable: false,
        ebookAvailable: true,
        ebookPriceUSD: usd,
        ebookPriceNGN: ngn ?? undefined,
        cover: input.coverId ? Number(input.coverId) : undefined,
        ebookFile: Number(input.pdfId),
        epubFile: input.epubId ? Number(input.epubId) : undefined,
        excerpt: input.excerpt.trim() ? await markdownToLexical(payload, input.excerpt) : undefined,
        _status: input.publish ? 'published' : 'draft',
      },
    })
    return { ok: true, id: book.id, slug: book.slug, published: input.publish }
  } catch (err) {
    return failure(err)
  }
}

export async function publishStudioInsight(input: StudioInsightInput): Promise<StudioResult> {
  const session = await signedInAdmin()
  if (!session) return { ok: false, message: 'Your admin session has ended. Please sign in again.' }
  const { payload, user } = session

  const title = input.title.trim()
  const body = input.body.trim()
  const summary = input.summary.trim() || summaryFromMarkdown(body)
  const minutes = input.readMinutes.trim() ? Math.round(Number(input.readMinutes)) : undefined
  const errors: Record<string, string> = {}
  if (!title) errors.title = 'Enter a headline.'
  if (!POST_CATEGORIES.some((c) => c.value === input.category)) errors.category = 'Choose a category.'
  if (!body) errors.body = 'Write the note.'
  if (!summary) errors.summary = 'Add a short summary for the card.'
  if (summary.length > 280) errors.summary = 'Keep the summary under 280 characters.'
  if (minutes !== undefined && !(minutes >= 1)) errors.readMinutes = 'Enter a whole number of minutes, or leave it empty.'
  if (Object.keys(errors).length) return { ok: false, errors, message: 'Please check the highlighted fields.' }

  try {
    const post = await payload.create({
      collection: 'posts',
      user,
      overrideAccess: false,
      data: {
        title,
        category: input.category as (typeof POST_CATEGORIES)[number]['value'],
        publishedAt: new Date().toISOString(),
        excerpt: summary,
        readMinutes: minutes,
        content: await markdownToLexical(payload, body),
        _status: input.publish ? 'published' : 'draft',
      },
    })
    return { ok: true, id: post.id, slug: post.slug, published: input.publish }
  } catch (err) {
    return failure(err)
  }
}
