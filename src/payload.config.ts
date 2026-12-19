import { postgresAdapter } from '@payloadcms/db-postgres'
import { resendAdapter } from '@payloadcms/email-resend'
import { lexicalEditor } from '@payloadcms/richtext-lexical'
import { s3Storage } from '@payloadcms/storage-s3'
import { attachDatabasePool } from '@vercel/functions'
import path from 'path'
import { buildConfig } from 'payload'
import sharp from 'sharp'
import { fileURLToPath } from 'url'

import { Agents } from './collections/Agents'
import { CommissionPayouts } from './collections/CommissionPayouts'
import { DownloadLogs } from './collections/DownloadLogs'
import { BookingRequests } from './collections/BookingRequests'
import { Books } from './collections/Books'
import { EbookFiles } from './collections/EbookFiles'
import { Media } from './collections/Media'
import { Orders } from './collections/Orders'
import { Posts } from './collections/Posts'
import { SampleFiles } from './collections/SampleFiles'
import { TalkPackages } from './collections/TalkPackages'
import { Users } from './collections/Users'
import { SiteSettings } from './globals/SiteSettings'
import { DEMO_ADMIN, DEMO_LOGIN_ENABLED } from './lib/demo-accounts'
import { MAX_UPLOAD_BYTES, STORAGE_PREFIXES, s3Config } from './lib/storage'

const filename = fileURLToPath(import.meta.url)
const dirname = path.dirname(filename)

const storage = s3Config()

/**
 * Addresses allowed to make logged-in admin requests (Payload's CSRF check). Saves from
 * any other address are refused with "You are not allowed to perform this action".
 * The site URL, plus this deployment's own Vercel addresses (production, branch, preview).
 */
const trustedOrigins = [
  process.env.NEXT_PUBLIC_SITE_URL,
  ...[process.env.VERCEL_PROJECT_PRODUCTION_URL, process.env.VERCEL_BRANCH_URL, process.env.VERCEL_URL]
    .filter(Boolean)
    .map((host) => `https://${host}`),
]
  .filter((o): o is string => Boolean(o))
  .map((o) => o.replace(/\/$/, ''))

export default buildConfig({
  serverURL: process.env.NEXT_PUBLIC_SITE_URL || '',
  csrf: trustedOrigins,
  cors: trustedOrigins,
  admin: {
    user: Users.slug,
    importMap: { baseDir: path.resolve(dirname) },
    meta: { titleSuffix: ' — Okoro Series admin' },
    // The brand theme (custom.scss) is designed for light mode.
    theme: 'light',
    components: {
      // Branding: wordmark on the login screen, monogram in the top bar, the site's fonts.
      graphics: {
        Logo: '/components/admin/brand/AdminLogo#AdminLogo',
        Icon: '/components/admin/brand/AdminIcon#AdminIcon',
      },
      providers: ['/components/admin/brand/AdminFonts#AdminFonts'],
      // Dashboard: what needs attention, recent orders and a setup checklist.
      beforeDashboard: ['/components/admin/AdminHome#AdminHome'],
      // Author Studio: simple e-book upload and insight publishing, on its own page.
      beforeNavLinks: ['/components/admin/StudioNavLink#StudioNavLink'],
      views: {
        authorStudio: {
          Component: '/components/admin/AuthorStudioView#AuthorStudioView',
          path: '/studio',
          meta: { title: 'Author Studio' },
        },
        // Commissions: what each agent is owed, and recording payouts.
        commissions: {
          Component: '/components/admin/CommissionsView#CommissionsView',
          path: '/commissions',
          meta: { title: 'Commissions' },
        },
      },
    },
    livePreview: {
      breakpoints: [
        { label: 'Mobile', name: 'mobile', width: 390, height: 844 },
        { label: 'Tablet', name: 'tablet', width: 820, height: 1180 },
        { label: 'Desktop', name: 'desktop', width: 1440, height: 900 },
      ],
    },
    // Dev only: the admin login form comes pre-filled with the demo admin.
    autoLogin: DEMO_LOGIN_ENABLED ? { ...DEMO_ADMIN, prefillOnly: true } : false,
  },
  collections: [
    Orders,
    DownloadLogs,
    Books,
    EbookFiles,
    SampleFiles,
    Agents,
    CommissionPayouts,
    TalkPackages,
    BookingRequests,
    Posts,
    Media,
    Users,
  ],
  globals: [SiteSettings],
  editor: lexicalEditor(),
  secret: process.env.PAYLOAD_SECRET || '',
  typescript: { outputFile: path.resolve(dirname, 'payload-types.ts') },
  // Neon Postgres. The app uses the pooled URL (DATABASE_URL, host has -pooler);
  // `pnpm migrate` sets PAYLOAD_DB_DIRECT=1 so schema changes use the direct URL.
  // On Vercel, keeps a function alive just long enough to close idle Neon
  // connections before it is suspended, so they are not left open (Neon's advice).
  onInit: async (payload) => {
    if (process.env.VERCEL) attachDatabasePool(payload.db.pool)
  },
  db: postgresAdapter({
    pool: {
      connectionString:
        (process.env.PAYLOAD_DB_DIRECT && process.env.DATABASE_URL_UNPOOLED) ||
        process.env.DATABASE_URL ||
        '',
    },
    migrationDir: path.resolve(dirname, 'migrations'),
  }),
  // Without RESEND_API_KEY, Payload logs emails to the console instead of sending them.
  email: process.env.RESEND_API_KEY
    ? resendAdapter({
        apiKey: process.env.RESEND_API_KEY,
        defaultFromAddress: process.env.EMAIL_FROM_ADDRESS || 'no-reply@example.com',
        defaultFromName: process.env.EMAIL_FROM_NAME || 'Okoro Series',
      })
    : undefined,
  sharp,
  // Largest file anyone can upload (also enforced on direct-to-R2 uploads).
  upload: { limits: { fileSize: MAX_UPLOAD_BYTES } },
  plugins: [
    // Always loaded, switched on only when R2 settings exist. Keeping it loaded
    // gives the same database columns and admin components with or without R2.
    s3Storage({
      enabled: Boolean(storage),
      alwaysInsertFields: true,
      bucket: storage?.bucket ?? '',
      config: storage?.client ?? {},
      // Browsers upload straight to R2 with a short-lived signed link, so large
      // e-books never pass through the web server (Vercel caps requests at 4.5 MB).
      // Only admins may ask for a link: agents also have logins.
      clientUploads: { access: ({ req }) => req.user?.collection === 'users' },
      collections: {
        media: { prefix: STORAGE_PREFIXES.media },
        'sample-files': { prefix: STORAGE_PREFIXES.samples },
        // Private: never served directly; the download route streams a stamped copy.
        'ebook-files': { prefix: STORAGE_PREFIXES.ebooks },
      },
    }),
  ],
})
