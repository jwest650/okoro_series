"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";

import { useCart } from "@/components/cart/CartProvider";
import { CURRENCIES, CURRENCY_ORDER } from "@/lib/currency";

export const NAV = [
  { href: "/about", label: "Examiner Profile" },
  { href: "/talks", label: "Exam Talks" },
  { href: "/books", label: "Bulk Bookshop" },
  { href: "/ebooks", label: "E-Books" },
  { href: "/agents", label: "Country Agents" },
  { href: "/insights", label: "Examiner’s Desk" },
];

function BagIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      className="h-[22px] w-[22px]"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      aria-hidden
    >
      <path
        d="M5 8h14l-1.2 11.2a1 1 0 0 1-1 .8H7.2a1 1 0 0 1-1-.8z"
        strokeLinejoin="round"
      />
      <path d="M9 10V6.5a3 3 0 0 1 6 0V10" strokeLinecap="round" />
    </svg>
  );
}

/** Site-wide currency switcher. Every price on the site follows this choice. */
function CurrencySwitcher({ className = "" }: { className?: string }) {
  const { currency, setCurrency, ready } = useCart();
  return (
    <div
      role="group"
      aria-label="Currency"
      className={`flex items-center gap-0.5 ${className}`}
    >
      {CURRENCY_ORDER.map((c) => {
        const active = ready && c === currency;
        return (
          <button
            key={c}
            type="button"
            onClick={() => setCurrency(c)}
            aria-pressed={active}
            title={CURRENCIES[c].name}
            className={`rounded px-1.5 py-0.5 font-mono text-[11px] tracking-wide transition-colors sm:px-2 ${
              active ? "bg-paper text-ink" : "text-paper/70 hover:text-paper"
            }`}
          >
            {c}
          </button>
        );
      })}
    </div>
  );
}

export function UtilityBar({
  announcement,
  link,
}: {
  announcement?: string | null;
  link?: string | null;
}) {
  return (
    <div className="bg-ink text-paper print:hidden">
      <div className="container-x flex h-9 items-center justify-between gap-4">
        {announcement ? (
          link ? (
            <Link
              href={link}
              className="min-w-0 truncate text-xs text-paper/85 hover:text-paper"
            >
              <span
                className="mr-2 inline-block h-1.5 w-1.5 -translate-y-px rounded-full bg-ochre align-middle"
                aria-hidden
              />
              {announcement}
            </Link>
          ) : (
            <p className="min-w-0 truncate text-xs text-paper/85">
              {announcement}
            </p>
          )
        ) : (
          <span />
        )}
        <CurrencySwitcher className="flex-none" />
      </div>
    </div>
  );
}

export function Header() {
  const pathname = usePathname();
  const { count, ready, openBag } = useCart();
  // The drawer is "open for a given page", so it closes by itself after navigating.
  const [openOn, setOpenOn] = useState<string | null>(null);
  const open = openOn === pathname;
  const close = () => setOpenOn(null);

  // While the drawer is open: lock page scroll and close on Escape.
  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpenOn(null);
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const isActive = (href: string) =>
    pathname === href || pathname.startsWith(`${href}/`);

  return (
    <>
      <header className="print:hidden sticky top-0 z-40 border-b border-line bg-paper/95 backdrop-blur">
        <div className="container-x flex h-[72px] items-center justify-between gap-4">
          <Link
            href="/"
            className="flex min-w-0 flex-col leading-none"
            aria-label="Okoro Series home"
          >
            <span className="font-display text-[19px] font-bold tracking-[0.06em] text-ink sm:text-[21px]">
              OKORO SERIES
            </span>
            <span className="mt-1 hidden truncate text-[11px] leading-tight text-muted sm:block">
              English Language &amp; Examiner Publications
            </span>
          </Link>

          <nav className="hidden items-center gap-6 xl:flex" aria-label="Main">
            {NAV.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                aria-current={isActive(item.href) ? "page" : undefined}
                className={`relative py-1 text-[14px] transition-colors hover:text-ink ${
                  isActive(item.href)
                    ? "font-semibold text-ink after:absolute after:inset-x-0 after:-bottom-1 after:h-0.5 after:bg-pen"
                    : "text-muted"
                }`}
              >
                {item.label}
              </Link>
            ))}
          </nav>

          <div className="flex flex-none items-center gap-1.5 sm:gap-2">
            <button
              type="button"
              onClick={openBag}
              className="relative rounded-md p-2 text-ink hover:bg-white"
              aria-label={`Open order bag, ${ready ? count : 0} copies`}
            >
              <BagIcon />
              {ready && count > 0 && (
                <span className="absolute -top-0.5 -right-0.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-ink px-1 text-[11px] font-bold text-white">
                  {count > 999 ? "999+" : count}
                </span>
              )}
            </button>
            <Link
              href="/talks#book"
              className="btn-primary px-3 py-2 text-xs sm:px-5 sm:py-2.5 sm:text-sm"
            >
              Book a Talk
            </Link>
            <button
              type="button"
              className="rounded-md p-2 text-ink xl:hidden"
              aria-expanded={open}
              aria-controls="mobile-drawer"
              onClick={() => setOpenOn(open ? null : pathname)}
            >
              <span className="sr-only">
                {open ? "Close menu" : "Open menu"}
              </span>
              <svg
                viewBox="0 0 24 24"
                className="h-6 w-6"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
                aria-hidden
              >
                <path d="M4 7h16M4 12h16M4 17h16" strokeLinecap="round" />
              </svg>
            </button>
          </div>
        </div>
      </header>

      {/* Slide-out drawer (below xl). Outside <header>: its backdrop-blur would trap position:fixed. */}
      <div
        className={`fixed inset-0 z-50 xl:hidden ${open ? "" : "pointer-events-none"}`}
        aria-hidden={!open}
      >
        <div
          className={`absolute inset-0 bg-ink/40 transition-opacity duration-300 ${open ? "opacity-100" : "opacity-0"}`}
          onClick={close}
        />
        <nav
          id="mobile-drawer"
          aria-label="Mobile"
          className={`absolute inset-y-0 right-0 flex w-[min(320px,86vw)] flex-col bg-paper shadow-2xl transition-transform duration-300 ${
            open ? "translate-x-0" : "translate-x-full"
          }`}
        >
          <div className="flex h-[72px] items-center justify-between border-b border-line px-5">
            <span className="font-display text-lg font-bold tracking-[0.06em] text-ink">
              OKORO SERIES
            </span>
            <button
              type="button"
              onClick={close}
              className="rounded-md p-2 text-ink"
              tabIndex={open ? 0 : -1}
            >
              <span className="sr-only">Close menu</span>
              <svg
                viewBox="0 0 24 24"
                className="h-6 w-6"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
                aria-hidden
              >
                <path d="M6 6l12 12M18 6L6 18" strokeLinecap="round" />
              </svg>
            </button>
          </div>
          <div className="flex-1 overflow-y-auto px-5 py-2">
            {NAV.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                tabIndex={open ? 0 : -1}
                className={`flex items-center justify-between border-b border-line py-3.5 text-[15px] ${
                  isActive(item.href)
                    ? "font-semibold text-ink"
                    : "text-charcoal"
                }`}
              >
                {item.label}
                <span className="text-muted" aria-hidden>
                  ›
                </span>
              </Link>
            ))}
          </div>
          <div className="space-y-3 border-t border-line p-5">
            <Link
              href="/talks#book"
              className="btn-primary w-full"
              tabIndex={open ? 0 : -1}
            >
              Book a Talk
            </Link>
            <button
              type="button"
              className="btn-outline w-full"
              tabIndex={open ? 0 : -1}
              onClick={() => {
                close();
                openBag();
              }}
            >
              Order bag{ready && count > 0 ? ` (${count})` : ""}
            </button>
          </div>
        </nav>
      </div>
    </>
  );
}
