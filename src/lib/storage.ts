/**
 * Amazon S3, Cloudflare R2 or any S3-compatible storage, enabled when S3_BUCKET is set.
 * Amazon S3: set S3_REGION (e.g. eu-west-2) and leave S3_ENDPOINT empty.
 * R2: S3_REGION=auto and S3_ENDPOINT=https://<account-id>.r2.cloudflarestorage.com.
 * Without it, uploads are stored on local disk (fine for development only —
 * serverless hosts like Vercel have no persistent disk).
 */
/**
 * Folders inside the bucket. The download route reads e-books from `ebooks/` and keeps
 * each buyer's stamped copy in `deliveries/` (safe to expire with a bucket lifecycle rule).
 */
export const STORAGE_PREFIXES = { media: 'media', samples: 'samples', ebooks: 'ebooks', deliveries: 'deliveries' } as const

/** 100 MB: comfortably above any e-book PDF. */
export const MAX_UPLOAD_BYTES = 100 * 1024 * 1024

export function s3Config() {
  const bucket = process.env.S3_BUCKET
  if (!bucket) return null
  const endpoint = process.env.S3_ENDPOINT?.trim() || undefined
  return {
    bucket,
    mediaPrefix: STORAGE_PREFIXES.media,
    ebookPrefix: STORAGE_PREFIXES.ebooks,
    client: {
      region: process.env.S3_REGION || (endpoint ? 'auto' : 'us-east-1'),
      endpoint,
      // R2 and other S3-compatible services need path-style URLs; Amazon S3 prefers its default.
      forcePathStyle: Boolean(endpoint),
      credentials: {
        accessKeyId: process.env.S3_ACCESS_KEY_ID || '',
        secretAccessKey: process.env.S3_SECRET_ACCESS_KEY || '',
      },
    },
  }
}
