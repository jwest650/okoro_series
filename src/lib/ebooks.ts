import { GetObjectCommand, S3Client } from '@aws-sdk/client-s3'
import fs from 'fs/promises'
import path from 'path'
import { PDFDocument, StandardFonts, rgb } from 'pdf-lib'

import { s3Config } from './storage'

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
