/**
 * Cloudflare R2 (or any S3-compatible) storage, enabled when S3_BUCKET is set.
 * Without it, uploads are stored on local disk (fine for development only —
 * serverless hosts like Vercel have no persistent disk).
 */
/** Folders inside the bucket. The download route reads e-books from `ebooks/`. */
export const STORAGE_PREFIXES = { media: 'media', samples: 'samples', ebooks: 'ebooks' } as const

/** 100 MB: comfortably above any e-book PDF. */
export const MAX_UPLOAD_BYTES = 100 * 1024 * 1024

export function s3Config() {
  const bucket = process.env.S3_BUCKET
  if (!bucket) return null
  return {
    bucket,
    mediaPrefix: STORAGE_PREFIXES.media,
    ebookPrefix: STORAGE_PREFIXES.ebooks,
    client: {
      region: process.env.S3_REGION || 'auto',
      endpoint: process.env.S3_ENDPOINT,
      forcePathStyle: true,
      credentials: {
        accessKeyId: process.env.S3_ACCESS_KEY_ID || '',
        secretAccessKey: process.env.S3_SECRET_ACCESS_KEY || '',
      },
    },
  }
}
