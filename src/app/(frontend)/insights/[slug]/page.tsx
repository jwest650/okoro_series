import type { Metadata } from 'next'
import Image from 'next/image'
import { imageSrc } from '@/lib/image-src'
import Link from 'next/link'
import { draftMode } from 'next/headers'
import { notFound } from 'next/navigation'

import { LivePreviewRefresh } from '@/components/LivePreviewRefresh'
import { RichText } from '@/components/RichText'
import { categoryLabel, formatDate } from '@/components/ui'
import { getPostBySlug, getPostPreview, getSettings } from '@/lib/data'
import { readMinutes } from '@/lib/desk'
import { siteUrl } from '@/lib/site'
import type { Media } from '@/payload-types'

type Props = { params: Promise<{ slug: string }> }

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const post = await getPostBySlug((await params).slug)
  if (!post) return {}
  const cover = typeof post.cover === 'object' ? post.cover : null
  const image = cover?.sizes?.card?.url || cover?.url
  return {
    title: post.title,
    description: post.excerpt,
    alternates: { canonical: `/insights/${post.slug}` },
    openGraph: {
      type: 'article',
      siteName: 'Okoro Series',
      publishedTime: post.publishedAt ?? undefined,
      ...(image ? { images: [{ url: image, alt: cover?.alt || post.title }] } : {}),
    },
    ...(image ? { twitter: { card: 'summary_large_image' as const, images: [image] } } : {}),
  }
}

export default async function PostPage({ params }: Props) {
  const { slug } = await params
  const { isEnabled: preview } = await draftMode()
  const [post, settings] = await Promise.all([preview ? getPostPreview(slug) : getPostBySlug(slug), getSettings()])
  if (!post) notFound()
  const cover = typeof post.cover === 'object' ? (post.cover as Media | null) : null

  return (
    <article className="section pt-12">
      {preview && (
        <>
          <LivePreviewRefresh serverURL={siteUrl()} />
          <div className="container-x mb-8 max-w-3xl">
            <p className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-dashed border-ochre bg-ochre-soft/40 px-4 py-2 text-sm text-ink">
              <span>
                <strong>Draft preview</strong> · {post._status === 'published' ? 'Published' : 'Not published yet'}. Only admins see this.
              </span>
              <a href={`/api/preview/exit?path=/insights/${slug}`} className="font-semibold underline underline-offset-4">
                Exit preview
              </a>
            </p>
          </div>
        </>
      )}
      <div className="container-x max-w-3xl">
        <Link href="/insights" className="text-sm text-muted hover:text-ink">← The Examiner’s Desk</Link>
        <div className="mt-6 flex items-center gap-3 text-sm">
          <span className="font-semibold uppercase tracking-wider text-ochre-deep">{categoryLabel(post.category)}</span>
          <time dateTime={post.publishedAt} className="text-muted">{formatDate(post.publishedAt)}</time>
          <span className="font-mono text-muted">· {readMinutes(post)} min read</span>
        </div>
        <h1 className="mt-3 text-4xl leading-tight sm:text-5xl">{post.title}</h1>
        <p className="mt-5 text-xl leading-relaxed text-muted">{post.excerpt}</p>
        {cover?.url && (
          <div className="relative mt-8 aspect-[16/9] overflow-hidden rounded-xl">
            <Image src={imageSrc(cover.url)} alt={cover.alt} fill className="object-cover" sizes="(min-width: 768px) 768px, 100vw" />
          </div>
        )}
        {post.content && <RichText data={post.content} className="reader-prose mt-10" />}

        <aside className="mt-14 rounded-xl bg-ink p-7 text-paper">
          <p className="font-display text-2xl text-paper">Want this for your whole school?</p>
          <p className="mt-2 text-paper/75">
            {settings.authorName} gives pre-exam talks to final-year students, in person and online.
          </p>
          <div className="mt-5 flex flex-wrap gap-3">
            <Link href="/talks#book" className="btn-primary">Book a talk</Link>
            <Link href="/books" className="btn-outline-light">See the books</Link>
          </div>
        </aside>
      </div>
    </article>
  )
}
