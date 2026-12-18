import type { Metadata } from "next";
import Link from "next/link";

import { AgentApplicationForm } from "@/components/agents/AgentApplicationForm";
import { AGENTS_COPY } from "@/components/agents/copy";
import { CommissionEstimator } from "@/components/agents/CommissionEstimator";
import { SectionHeading } from "@/components/ui";
import { AGENT_REACH, AGENT_ROLES } from "@/lib/agent-options";
import { COMMISSION_TIERS, MAX_COMMISSION_RATE } from "@/lib/commission";
import { CURRENCY_ORDER, type CurrencyCode } from "@/lib/currency";
import { getBooks, getDirectoryAgents, getSettings } from "@/lib/data";
import { pricesFor, ratesFrom, round, siteTiers } from "@/lib/pricing";
import { whatsappLink } from "@/lib/site";

export const metadata: Metadata = {
  title: "Become a Country Agent",
  description: `Represent the Okoro Series in your country: introduce proven exam preparation books to schools and earn up to ${MAX_COMMISSION_RATE}% commission on every bulk and digital sale.`,
};

const [standard, regional, lead] = COMMISSION_TIERS;

const PILLARS = [
  {
    title: `Up to ${MAX_COMMISSION_RATE}% Commission`,
    text: `Earn ${standard.rate}% on starter orders (${standard.range}), ${regional.rate}% on school adoptions (${regional.range}), and ${lead.rate}% as an exclusive Country Lead (${lead.range}).`,
    icon: "M12 3v18M16.5 7.5c0-1.9-2-3-4.5-3s-4.5 1.1-4.5 3 2 2.6 4.5 3.2 4.5 1.4 4.5 3.3-2 3-4.5 3-4.5-1.1-4.5-3",
  },
  {
    title: "Co-Branded Marketing Kit",
    text: "Receive digital inspection copies, principal pitch decks, and pre-exam seminar flyers tailored to your country’s exam board.",
    icon: "M4 5h16v11H4zM8 20h8M12 16v4M8 9h8M8 12h5",
  },
  {
    title: "Priority Speaking Allocation",
    text: "Country Agents get first priority to host Okoro for regional school tours and teacher workshops in their territory.",
    icon: "M12 3a3 3 0 0 1 3 3v5a3 3 0 0 1-6 0V6a3 3 0 0 1 3-3zM6 11a6 6 0 0 0 12 0M12 17v4M9 21h6",
  },
];

export default async function AgentsPage() {
  const [settings, agents, books] = await Promise.all([
    getSettings(),
    getDirectoryAgents(),
    getBooks(),
  ]);
  // Average print price per currency (derived currencies use the exchange rates).
  const rates = ratesFrom(settings);
  const print = books
    .filter((b) => b.printAvailable)
    .map((b) => pricesFor(b, "print", rates));
  const avgPrice: Partial<Record<CurrencyCode, number>> = {};
  for (const c of CURRENCY_ORDER) {
    const values = print
      .map((p) => p[c])
      .filter((v): v is number => v !== undefined);
    if (values.length)
      avgPrice[c] = round(values.reduce((a, b) => a + b, 0) / values.length, c);
  }

  const byCountry = agents.reduce<Record<string, typeof agents>>((acc, a) => {
    (acc[a.country] ??= []).push(a);
    return acc;
  }, {});
  const countries = Object.keys(byCountry).sort();

  return (
    <>
      {/* Intro + value pillars */}
      <section className="border-b border-line bg-paper-deep/50">
        <div className="container-x py-14 sm:py-20">
          <div className="grid gap-10 lg:grid-cols-12 lg:items-end">
            <div className="lg:col-span-8">
              <p className="eyebrow mb-3">{AGENTS_COPY.eyebrow}</p>
              <h1 className="text-4xl leading-[1.08] sm:text-5xl">
                {AGENTS_COPY.heading}
              </h1>
              <p className="mt-5 max-w-2xl text-lg leading-relaxed text-muted">
                {AGENTS_COPY.intro}
              </p>
              <div className="mt-8 flex flex-wrap gap-3">
                <a href="#apply" className="btn-primary">
                  Apply as Country Agent
                </a>
                <a href="#apply" className="btn-outline">
                  Estimate your commission
                </a>
                <Link href="/agents/login" className="btn-outline">
                  Agent login
                </Link>
              </div>
            </div>
            <ol
              className="grid grid-cols-3 gap-2 lg:col-span-4 lg:grid-cols-1"
              aria-label="Commission tiers"
            >
              {COMMISSION_TIERS.map((t) => (
                <li
                  key={t.key}
                  className="flex flex-col gap-1 rounded-xl border border-forest/20 bg-white p-4 lg:flex-row lg:items-center lg:gap-4"
                >
                  <span className="font-display text-3xl leading-none text-forest">
                    {t.rate}%
                  </span>
                  <span>
                    <span className="block text-sm font-semibold text-ink">
                      {t.name}
                    </span>
                    <span className="block text-xs text-muted">{t.range}</span>
                  </span>
                </li>
              ))}
            </ol>
          </div>
          <ul className="mt-14 grid gap-5 md:grid-cols-3">
            {PILLARS.map((p) => (
              <li key={p.title} className="card p-6">
                <span
                  className="flex h-11 w-11 items-center justify-center rounded-lg bg-forest/10 text-forest"
                  aria-hidden
                >
                  <svg
                    viewBox="0 0 24 24"
                    className="h-6 w-6"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.7"
                  >
                    <path
                      d={p.icon}
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                </span>
                <h2 className="mt-4 text-xl">{p.title}</h2>
                <p className="mt-2 text-[15px] leading-relaxed text-muted">
                  {p.text}
                </p>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* Estimator + application */}
      <section id="apply" className="section scroll-mt-[72px]">
        <div className="container-x grid gap-8 lg:grid-cols-12 lg:gap-10">
          <div id="calculator" className="scroll-mt-[90px] lg:col-span-5">
            <div className="lg:sticky lg:top-24">
              {Object.keys(avgPrice).length ? (
                <CommissionEstimator
                  avgPrice={avgPrice}
                  bulkTiers={siteTiers(settings)}
                />
              ) : (
                <p className="text-muted">
                  The estimator will appear once book prices are published.
                </p>
              )}
            </div>
          </div>
          <div className="lg:col-span-7">
            <div className="card p-6 shadow-[0_24px_60px_-30px_rgba(20,33,61,.35)] sm:p-8">
              <p className="eyebrow mb-2">Country Agent application</p>
              <h2 className="text-2xl sm:text-3xl">
                Tell us about you and your schools
              </h2>
              <p className="mt-2 mb-7 text-sm text-muted">
                Takes about three minutes. We review every application
                personally.
              </p>
              <AgentApplicationForm roles={AGENT_ROLES} reach={AGENT_REACH} />
            </div>
          </div>
        </div>
      </section>

      {/* How it works */}
      <section className="section border-t border-line bg-white">
        <div className="container-x">
          <SectionHeading
            eyebrow="How it works"
            title="From application to your first commission"
          />
          <ol className="grid gap-6 md:grid-cols-4">
            {[
              [
                "Apply",
                "Send the short application above. We review every one personally.",
              ],
              [
                "Get approved",
                "You receive an email to set your password and open your agent dashboard.",
              ],
              [
                "Share your link",
                "Introduce the books to schools with your personal referral link, by WhatsApp, email or in person.",
              ],
              [
                "Earn",
                `Earn ${standard.rate}–${lead.rate}% on every paid bulk and e-book order placed through your link, tracked in your dashboard.`,
              ],
            ].map(([title, text], i) => (
              <li key={title} className="border-t-2 border-forest pt-5">
                <span className="font-mono text-sm text-forest">0{i + 1}</span>
                <h3 className="mt-1 text-xl">{title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-muted">
                  {text}
                </p>
              </li>
            ))}
          </ol>
          <p className="mt-10 max-w-3xl text-sm text-muted">
            Orders placed within 60 days of a school clicking your link are
            credited to you. Each order earns the higher of your tier rate and
            the rate its size reaches ({regional.minCopies}+ copies:{" "}
            {regional.rate}%, {lead.minCopies}+ copies: {lead.rate}%).
            Commission is paid after the order is confirmed.
          </p>
        </div>
      </section>

      <section
        id="find"
        className="section scroll-mt-[72px] border-y border-line bg-white"
      >
        <div className="container-x">
          <SectionHeading
            eyebrow="Find an agent"
            title="Order through someone local"
            intro="Agents can help your school order, pay in local ways and receive books faster."
          />
          {countries.length ? (
            <div className="grid gap-8 md:grid-cols-2 lg:grid-cols-3">
              {countries.map((country) => (
                <div key={country}>
                  <h3 className="border-b border-line pb-2 text-xl">
                    {country}
                  </h3>
                  <ul className="mt-3 space-y-3">
                    {byCountry[country].map((a) => {
                      const wa = whatsappLink(
                        a.whatsapp || a.phone,
                        "Hello, I would like to order Okoro Series books.",
                      );
                      return (
                        <li
                          key={a.id}
                          className="flex items-start justify-between gap-3"
                        >
                          <div>
                            <p className="font-medium">{a.name}</p>
                            <p className="text-sm text-muted">
                              {[a.city, a.organisation]
                                .filter(Boolean)
                                .join(" · ")}
                            </p>
                          </div>
                          {wa && (
                            <a
                              href={wa}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="flex-none text-sm font-semibold text-forest underline"
                            >
                              WhatsApp
                            </a>
                          )}
                        </li>
                      );
                    })}
                  </ul>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-muted">
              We are appointing our first agents now. In the meantime,{" "}
              <Link href="/books" className="underline">
                order directly
              </Link>{" "}
              — we ship internationally.
            </p>
          )}
        </div>
      </section>
    </>
  );
}
