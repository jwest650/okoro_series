import { GetObjectCommand, HeadObjectCommand, PutObjectCommand, S3Client } from '@aws-sdk/client-s3'
import { getSignedUrl } from '@aws-sdk/s3-request-presigner'
import crypto from 'crypto'
import fs from 'fs/promises'
import path from 'path'
import { PDFDocument, StandardFonts, rgb } from 'pdf-lib'

import { s3Config, STORAGE_PREFIXES } from './storage'

/** Loads the original PDF bytes from R2/S3 in production, or local disk in development. */
export async function readEbookFile(filename: string): Promise<Uint8Array> {
  const cfg = s3Config()
  if (cfg) {
    const client = new S3Client(cfg.client)
    const res = await client.send(
      new GetObjectCommand({ Bucket: cfg.bucket, Key: `${cfg.ebookPrefix}/${filename}` }),
    )
    if (!res.Body) throw new Error(`Ebook file not found in storage: ${filename}`)
    return res.Body.transformToByteArray()
  }
  const safeName = path.basename(filename)
  return fs.readFile(path.resolve(process.cwd(), 'private/ebooks', safeName))
}

/** pdf-lib's standard fonts only cover basic Latin, so strip anything else. */
function toAscii(value: string): string {
  return value
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^\x20-\x7E]/g, '?')
}

/**
 * Returns a copy of the PDF with the buyer's details printed in the footer
 * of every page and written into the document metadata. This doesn't make
 * sharing impossible, but every leaked copy is traceable to its buyer.
 */
export async function stampEbook(
  original: Uint8Array,
  buyer: { name: string; email: string; orderNumber: string },
): Promise<Uint8Array> {
  const pdf = await PDFDocument.load(original, { ignoreEncryption: true })
  const font = await pdf.embedFont(StandardFonts.Helvetica)
  const line = toAscii(
    `Licensed to ${buyer.name} (${buyer.email}) - Order ${buyer.orderNumber} - Personal copy, do not share`,
  )

  for (const page of pdf.getPages()) {
    const { width } = page.getSize()
    let size = 7
    while (size > 4 && font.widthOfTextAtSize(line, size) > width - 40) size -= 0.5
    const textWidth = font.widthOfTextAtSize(line, size)
    page.drawText(line, {
      x: (width - textWidth) / 2,
      y: 12,
      size,
      font,
      color: rgb(0.45, 0.45, 0.45),
    })
  }

  pdf.setSubject(toAscii(`Licensed to ${buyer.name} <${buyer.email}>`))
  pdf.setKeywords([toAscii(buyer.orderNumber), toAscii(buyer.email)])
  pdf.setProducer('Okoro Series')
  return pdf.save()
}

/** How long the signed storage link handed to the buyer's browser works. */
export const DELIVERY_LINK_SECONDS = 5 * 60

type Buyer = { name: string; email: string; orderNumber: string }

function isMissing(err: unknown): boolean {
  const e = err as { name?: string; $metadata?: { httpStatusCode?: number } }
  return e?.name === 'NotFound' || e?.name === 'NoSuchKey' || e?.$metadata?.httpStatusCode === 404
}

/**
 * Prepares a buyer's copy in the bucket and returns a short-lived signed link to it,
 * so large files never pass through the web server (Vercel caps a response at 4.5 MB).
 *
 * PDFs: stamped once and saved under `deliveries/`, then reused on later downloads.
 * The key includes the link version, the source file and the buyer details, so
 * revoking links, replacing the PDF or correcting the buyer's name makes a fresh copy.
 * EPUBs are not stamped, so the link points at the original file.
 *
 * Returns null without S3 storage (local development): the caller sends the bytes itself.
 */
export async function signedEbookDownload(args: {
  orderId: number
  bookId: number
  version: number
  format: 'pdf' | 'epub'
  file: { filename: string; updatedAt?: string | null }
  buyer: Buyer
  downloadName: string
}): Promise<string | null> {
  const cfg = s3Config()
  if (!cfg) return null
  const client = new S3Client(cfg.client)
  const sourceKey = `${cfg.ebookPrefix}/${args.file.filename}`
  let key = sourceKey

  if (args.format === 'pdf') {
    const fingerprint = crypto
      .createHash('sha256')
      .update([args.file.filename, args.file.updatedAt ?? '', args.buyer.name, args.buyer.email, args.buyer.orderNumber].join('|'))
      .digest('hex')
      .slice(0, 16)
    key = `${STORAGE_PREFIXES.deliveries}/${args.orderId}/${args.bookId}-v${args.version}-${fingerprint}.pdf`

    let exists = true
    try {
      await client.send(new HeadObjectCommand({ Bucket: cfg.bucket, Key: key }))
    } catch (err) {
      if (!isMissing(err)) throw err
      exists = false
    }
    if (!exists) {
      const stamped = await stampEbook(await readEbookFile(args.file.filename), args.buyer)
      await client.send(
        new PutObjectCommand({ Bucket: cfg.bucket, Key: key, Body: stamped, ContentType: 'application/pdf' }),
      )
    }
  }

  return getSignedUrl(
    client,
    new GetObjectCommand({
      Bucket: cfg.bucket,
      Key: key,
      ResponseContentType: args.format === 'pdf' ? 'application/pdf' : 'application/epub+zip',
      ResponseContentDisposition: `attachment; filename="${args.downloadName}"`,
      ResponseCacheControl: 'private, no-store',
    }),
    { expiresIn: DELIVERY_LINK_SECONDS },
  )
}
