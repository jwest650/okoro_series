# Okoro Series

Website for an English examiner and author: talk bookings, a bookshop with bulk pricing, PDF ebooks, country agents earning commission, and short insights.

**Stack:** Next.js 16 · Payload CMS 3 (admin at `/admin`) · PostgreSQL · Tailwind CSS 4 · Paystack (Naira) + Stripe (USD) · Resend (email) · Cloudflare R2 (files)

## Run locally

```bash
pnpm install
cp .env.example .env        # set DATABASE_URL and PAYLOAD_SECRET at minimum
createdb okoro_series
pnpm seed                   # sample content + admin login (printed in the terminal)
pnpm dev                    # http://localhost:3000  ·  admin: http://localhost:3000/admin
```

Requires Node 22, 24 or 26+ (Payload's supported versions).

Without payment keys, checkout in development offers a **"Simulate successful payment"** button on the order page so the whole flow (ebook download, agent commission) can be tested. This button never appears in production. Without `RESEND_API_KEY`, emails are printed to the server log.

## How it works

| Feature | Where | Notes |
|---|---|---|
| Talks | `/talks` | Packages are edited in Admin → Talks. Requests land in **Booking requests** and email the team. |
| Bookshop | `/books`, `/books/[slug]`, `/cart` | Bulk tiers (e.g. 50+ copies = 15% off) apply automatically to print copies. They are set per book or as defaults in Site settings. Prices are always recalculated on the server. |
| Payment | `src/lib/payments.ts` | NGN → Paystack, USD → Stripe. Customers can also choose **Request an invoice** (bank transfer). Admin marks the order **Paid** once the money arrives. |
| Ebooks | `/ebooks`, `/api/download` | PDFs are stored privately (Admin → Ebook files). Buyers get signed links that expire, and each download is stamped with the buyer's name, email and order number. |
| Agents | `/agents`, `/agents/dashboard` | Teachers apply (status *Pending*). Admin sets them to *Approved*, which generates a referral code. Visitors who arrive through `/books?ref=CODE` (works on any page) are credited for 60 days. Commission is fixed when the order is placed and becomes *Owed* once the order is paid. |
| Insights | `/insights` | Admin → Content → Insights, with drafts and publishing. |
| Settings | Admin → Settings → Site settings | Bio, credentials, stats, testimonials, contact details, WhatsApp, bank details, commission rate, bulk tiers. |

When an order becomes **Paid** (through a webhook, the Paystack callback, or an admin setting it), [src/collections/Orders.ts](src/collections/Orders.ts) records the commission and emails the buyer their links. All payment paths go through this one place.

## Before launch

- [ ] Replace every **PLACEHOLDER / SAMPLE** item: bio, credentials, exam bodies, stats, testimonials, books, prices, PDFs, bank details
- [ ] Delete the seeded **Demo Agent** and test orders
- [ ] Set real contact email, WhatsApp number and **notification email**
- [ ] Production env: `NEXT_PUBLIC_SITE_URL`, Paystack and Stripe live keys, `STRIPE_WEBHOOK_SECRET`, Resend key with a verified domain, R2 bucket (`S3_*`)
- [ ] Webhooks: Paystack → `https://DOMAIN/api/webhooks/paystack`; Stripe (`checkout.session.completed`) → `https://DOMAIN/api/webhooks/stripe`
- [ ] Database migrations for production: `pnpm payload migrate:create` then `pnpm payload migrate` (dev uses automatic schema push)

## Deploy (Vercel + Neon + R2)

1. Create a Neon Postgres database and set `DATABASE_URL`.
2. Create an R2 bucket and API token, then set the `S3_*` variables. This is required because Vercel has no persistent disk.
3. Import the repo into Vercel and add all variables from `.env.example`.
4. Run migrations against the production database, then create the admin user at `/admin`.
