# Okoro Series website: plan to launch

As of 18 December 2026

## Summary

The website is built and working on a development computer. What stands between it and launch is mostly content and accounts: the real books, the author's biography and photo, real prices, an email domain, and hosting with file storage. Development work left before launch is small: legal pages, spam protection on forms, and clearing test data.

Today customers order through WhatsApp: they place an order on the site, send it on WhatsApp, pay on confirmation, and the team marks the order Paid in the admin. Online card payment (Paystack for naira, Stripe for dollars) is built but switched off until merchant accounts are ready.

## What is built

Every feature below works end to end in testing. Content shown on the site is edited in the admin at /admin.

| Area | What visitors or staff can do | Where |
| --- | --- | --- |
| Talks | Choose a pre-exam talk package and send a booking request; the team is emailed | /talks |
| Bookshop | Browse books, add printed copies with bulk discounts, send a bulk order with a pro-forma invoice | /books |
| E-books | Buy e-books; download links expire and each PDF is stamped with the buyer's name | /ebooks |
| Ordering | Send the order on WhatsApp; staff confirm, mark it Paid, and download links are emailed automatically | Order page, admin |
| Delivering e-books again | Resend the download email, send the order page on WhatsApp, or copy its link | Admin, each order |
| Country agents | Apply, get approved, share a referral link to the bookshop, track sales and commission | /agents |
| Commission payouts | See what each agent is owed and record a payout; the agent is emailed | Admin, Commissions |
| Examiner's Desk | Short articles, tips and updates, with drafts and live preview | /insights |
| Author Studio | Upload an e-book or publish an insight from one simple page | Admin, Author Studio |
| Admin dashboard | See orders waiting, talks to answer, agents to approve, commission owed, and a setup checklist | /admin |
| Search and sharing | Sitemap, search-engine rules, site icon, and branded previews when links are shared | Automatic |

The project is saved in git version control. Secrets, uploaded files and the paid e-book PDFs are kept out of it.

## Launch blockers

Fourteen items must be done before the site goes live. Seven are content only the author or owner can supply; seven are setup and development.

### Content from the author and owner

| Item | Why it blocks launch | Owner | Done |
| --- | --- | --- | --- |
| Real Okoro Series books, with covers, prices and PDFs | The shop holds one test book, which must not be sold | Author | [ ] |
| Short and full biography, and 3 credentials | Placeholder text shows on the home and About pages | Author | [ ] |
| Author portrait photo | Home and About pages show an empty slot | Author | [ ] |
| Real exchange rates for GHS, GMD, SLE and NGN | Local prices are worked out from rough guesses | Owner | [ ] |
| Bank details | Shown to buyers who pay by transfer; currently a placeholder | Owner | [ ] |
| Review the 3 Examiner's Desk posts | Drafted by the developer, not the author | Author | [ ] |
| Wording for privacy, terms and refund or delivery policy | The site collects personal data and sells e-books | Owner | [ ] |

### Setup and development

| Item | Why it blocks launch | Owner | Done |
| --- | --- | --- | --- |
| Buy the domain and verify it in Resend for email | Order and download emails fail from a personal Gmail address | Owner | [ ] |
| Choose hosting and set up the live database | The site only runs on a development computer | Owner and developer | [ ] |
| Set up Cloudflare R2 file storage and test uploads | Most hosts do not keep uploaded files; e-book PDFs would be lost | Developer | [ ] |
| Build the legal pages from the owner's wording | Required by payment providers and for data protection | Developer | [ ] |
| Spam protection on the booking, contact and agent forms | Public forms attract spam once the site is found | Developer | [ ] |
| Clear test data: 12 test orders, 2 test agents, 2 test talk requests, test drafts | Test records would mix with real sales and commission | Developer | [ ] |
| Remove the demo logins and set strong admin passwords | Demo accounts must not exist on the live site | Developer | [ ] |

## Plan to launch

Launch takes four phases in order, and each ends with a check that must pass before the next starts. Phase 1 depends on the owner and author; the developer cannot start phase 2 until the domain and hosting are chosen. Dates are set once the domain and hosting are chosen.

1. **Decide and gather** (owner and author)
    - Choose the domain and hosting
    - Supply the books, biography and portrait
    - Set exchange rates and bank details
    - Write the privacy, terms and refund wording

    **Check:** all content supplied.

2. **Set up the live site** (developer, using the owner's accounts)
    - Verify the domain in Resend for email
    - Hosting, live database and daily backups
    - R2 file storage, uploads tested

    **Check:** a test order on the live site emails a working e-book link.

3. **Finish and clean up** (developer)
    - Legal pages and spam protection on forms
    - Real books and content entered in the admin
    - Test data and demo logins removed

    **Check:** the dashboard setup checklist is all green.

4. **Launch and run** (owner, author and developer)
    - Go live and submit the sitemap to Google
    - Approve the first country agents
    - Then the after-launch improvements below

The second check matters most: a real test order on the live site must email a working e-book link before any customer is invited.

## After launch

None of these block launch. They are ordered by how much each would help sales or save staff time.

| Improvement | What it gives | Effort |
| --- | --- | --- |
| Online payment for e-books (Paystack, Stripe) | E-books are paid and delivered instantly, with no staff step | Small: built, needs merchant accounts and keys |
| Visitor analytics | Shows which pages and agents bring orders | Small |
| Friendly error page | A branded page when something breaks, instead of a blank one | Small |
| Live preview for books | See a book page before publishing it, as insights already allow | Small |
| Payout summary on the agent dashboard | Agents see each payment they have received, not only totals | Small |
| Automated tests for checkout, downloads and commission | Catches breakage before customers do | Medium |

## Decisions needed

Five decisions shape the remaining setup; the first three are needed before hosting starts.

- [ ] **Domain name.** The address of the site and of its emails, for example orders@ the chosen domain.
- [ ] **Hosting.** Where the site and database run, and who pays for it monthly.
- [ ] **Launch with WhatsApp ordering only, or with online payment too.** WhatsApp is ready now; online payment needs Paystack and Stripe merchant accounts.
- [ ] **Commission rates and payout schedule for agents.** The site uses 15%, 20% and 25% tiers; decide whether these stand and how often agents are paid.
- [ ] **Who runs the admin day to day.** That person confirms orders on WhatsApp, marks them Paid and records agent payouts.

## Risks

The biggest risk is customers not receiving download emails; the others are manageable with the steps listed.

| Risk | Effect | How to handle it |
| --- | --- | --- |
| Emails not delivered | Buyers never get their e-book links | Verify the domain in Resend and test an order before launch. Staff can resend links or send the order page on WhatsApp from the admin. |
| Uploaded files lost on the host | Covers and paid e-book PDFs disappear | Use R2 storage from the first day on the live site |
| Lost orders or commission records | Sales and agent payments cannot be proved | Turn on daily database backups with the host |
| Manual WhatsApp step delays e-books | Buyers wait until staff mark the order Paid | Agree a response time; add online payment later |
| Wrong local prices | Under- or over-charging in GHS, GMD, SLE or NGN | Set real rates before launch and review them monthly |
| Spam through public forms | Fake bookings and agent applications | Add spam protection before launch |
