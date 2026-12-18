"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, useTransition } from "react";

import { getQuote, submitBulkOrder } from "@/app/(frontend)/actions/checkout";
import { QuantityStepper } from "@/components/shop/QuantityStepper";
import { Notice } from "@/components/ui";
import { DELIVERY_COUNTRIES } from "@/lib/catalog";
import { CURRENCIES, formatMoney } from "@/lib/currency";
import type { Quote } from "@/lib/orders";

import { useCart } from "./CartProvider";

/** Slide-over order bag: line items, automatic bulk tier, savings, delivery country and a one-step bulk order. */
export function OrderBagDrawer({
  deliveryNote,
}: {
  deliveryNote?: string | null;
}) {
  const cart = useCart();
  const router = useRouter();
  const open = cart.bagOpen;
  const closeRef = useRef<HTMLButtonElement>(null);
  const [step, setStep] = useState<"bag" | "details">("bag");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [message, setMessage] = useState<string | null>(null);
  const [submitting, startSubmit] = useTransition();

  // The quote is tagged with the cart it was computed for; while they differ, it is loading.
  const cartKey = JSON.stringify([cart.items, cart.currency]);
  const [quoted, setQuoted] = useState<{
    key: string;
    quote: Quote | null;
  } | null>(null);
  const q = quoted?.quote ?? null;
  const loading = quoted?.key !== cartKey;

  useEffect(() => {
    if (!open || !cart.ready || !cart.items.length) return;
    let alive = true;
    const key = cartKey;
    const t = setTimeout(async () => {
      const result = await getQuote(cart.items, cart.currency);
      if (alive) setQuoted({ key, quote: result });
    }, 200);
    return () => {
      alive = false;
      clearTimeout(t);
    };
  }, [open, cart.items, cart.currency, cart.ready, cartKey]);

  // While open: lock page scroll, close on Escape, focus the close button.
  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && cart.closeBag();
    window.addEventListener("keydown", onKey);
    closeRef.current?.focus();
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener("keydown", onKey);
    };
  }, [open, cart]);

  function close() {
    cart.closeBag();
    setStep("bag");
    setMessage(null);
  }

  const copies = cart.items
    .filter((i) => i.format === "print")
    .reduce((n, i) => n + i.quantity, 0);
  const ebookCount = cart.items.filter((i) => i.format === "ebook").length;
  // A bag of ebooks only goes straight to online checkout: there is nothing to deliver or invoice.
  const ebooksOnly = copies === 0 && ebookCount > 0;
  const country = DELIVERY_COUNTRIES.find(
    (c) => c.name === cart.deliveryCountry,
  );
  const suggested =
    country && country.currency !== cart.currency ? country.currency : null;
  const lineFor = (bookId: number, format: string) =>
    q?.lines.find((l) => l.bookId === bookId && l.format === format);
  const isUnavailable = (bookId: number, format: string) =>
    q?.unavailable.some((u) => u.bookId === bookId && u.format === format);
  const blocked = loading || !q?.lines.length || Boolean(q?.unavailable.length);
  const whatsapp = cart.checkoutMode === "whatsapp";

  // Progress towards the next tier, measured from the current tier's threshold.
  const tiers = q?.tiers ?? [];
  const current = [...tiers].reverse().find((t) => copies >= t.minQuantity);
  const next = q?.nextTier ?? null;
  const from = current?.minQuantity ?? 0;
  const progress = next
    ? Math.min(
        100,
        Math.round(((copies - from) / (next.minQuantity - from)) * 100),
      )
    : 100;

  function submit(form: HTMLFormElement) {
    const fd = new FormData(form);
    setMessage(null);
    startSubmit(async () => {
      const result = await submitBulkOrder({
        items: cart.items,
        currency: cart.currency,
        customer: {
          ...Object.fromEntries(fd.entries()),
          country: cart.deliveryCountry,
        },
      });
      if (!result.ok) {
        setErrors(result.errors ?? {});
        setMessage(result.message);
        if (result.errors?.country) setStep("bag");
        return;
      }
      cart.clear();
      close();
      router.push(result.redirectTo);
    });
  }

  return (
    <div
      className={`fixed inset-0 z-[60] print:hidden ${open ? "" : "pointer-events-none"}`}
      aria-hidden={!open}
    >
      <div
        className={`absolute inset-0 bg-ink/45 transition-opacity duration-300 ${open ? "opacity-100" : "opacity-0"}`}
        onClick={close}
      />
      <aside
        role="dialog"
        aria-modal="true"
        aria-label="Order bag"
        className={`absolute inset-y-0 right-0 flex w-full max-w-[440px] flex-col bg-paper shadow-2xl transition-transform duration-300 ${
          open ? "translate-x-0" : "translate-x-full"
        }`}
        inert={!open}
      >
        {/* Header */}
        <div className="flex h-[72px] flex-none items-center justify-between border-b border-line px-5">
          <div>
            <h2 className="text-xl leading-none">
              {step === "details"
                ? whatsapp
                  ? "Your details"
                  : "Submit bulk order"
                : "Order Bag"}
            </h2>
            <p className="mt-1 text-xs text-muted">
              {[
                copies > 0 &&
                  `${copies} printed ${copies === 1 ? "copy" : "copies"}`,
                ebookCount > 0 &&
                  `${ebookCount} ${ebookCount === 1 ? "e-book" : "e-books"}`,
              ]
                .filter(Boolean)
                .join(" + ") || "Empty"}
            </p>
          </div>
          <button
            ref={closeRef}
            type="button"
            onClick={close}
            className="rounded-md p-2 text-ink hover:bg-white"
          >
            <span className="sr-only">Close order bag</span>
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

        {!cart.items.length ? (
          <div className="flex flex-1 flex-col items-center justify-center px-8 text-center">
            <p className="font-display text-2xl text-ink">
              Your order bag is empty
            </p>
            <p className="mt-2 text-sm text-muted">
              Add class sets from the bookshop. Bulk discounts apply
              automatically from 20 copies.
            </p>
            <Link href="/books" onClick={close} className="btn-dark mt-6">
              Browse the bookshop
            </Link>
          </div>
        ) : step === "bag" ? (
          <>
            <div className="flex-1 overflow-y-auto">
              {/* Tier + savings (printed copies only) */}
              {copies > 0 && (
                <div className="border-b border-line bg-white px-5 py-4">
                  <div className="flex items-center justify-between gap-3">
                    <p className="text-sm font-semibold text-charcoal">
                      {q && q.discountPercent > 0
                        ? `${q.discountPercent}% bulk tier applied`
                        : "Bulk discount tier"}
                    </p>
                    {q && q.discountTotal > 0 && (
                      <span
                        className="rounded-full bg-forest px-2.5 py-1 text-xs font-semibold text-white"
                        aria-live="polite"
                      >
                        You save {formatMoney(q.discountTotal, cart.currency)}
                      </span>
                    )}
                  </div>
                  <div
                    className="mt-3 h-1.5 overflow-hidden rounded-full bg-paper-deep"
                    aria-hidden
                  >
                    <div
                      className="h-full rounded-full bg-ochre transition-[width] duration-500"
                      style={{ width: `${progress}%` }}
                    />
                  </div>
                  <p className="mt-2 text-xs text-muted" aria-live="polite">
                    {next
                      ? `Add ${next.minQuantity - copies} more ${next.minQuantity - copies === 1 ? "copy" : "copies"} (any titles) to unlock ${next.discountPercent}% off.`
                      : tiers.length
                        ? "Top tier reached — the highest bulk discount is applied."
                        : ""}
                  </p>
                </div>
              )}

              {/* Line items */}
              <ul className="divide-y divide-line">
                {cart.items.map((item) => {
                  const line = lineFor(item.bookId, item.format);
                  const na = isUnavailable(item.bookId, item.format);
                  return (
                    <li
                      key={`${item.bookId}-${item.format}`}
                      className="px-5 py-4"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <Link
                            href={`/books/${item.slug}`}
                            onClick={close}
                            className="text-[15px] font-semibold leading-snug text-ink hover:underline"
                          >
                            {item.title}
                          </Link>
                          <p className="mt-0.5 text-xs text-muted">
                            {item.format === "ebook"
                              ? "Ebook (PDF)"
                              : "Printed copy"}
                            {line &&
                              ` · ${formatMoney(line.unitPrice, cart.currency)} each`}
                          </p>
                          {na && (
                            <p className="mt-1 text-xs text-oxblood">
                              Not priced in {cart.currency}. Switch currency or
                              remove.
                            </p>
                          )}
                        </div>
                        <p className="flex-none text-right font-semibold text-ink">
                          {line
                            ? formatMoney(line.lineTotal, cart.currency)
                            : loading
                              ? "…"
                              : "—"}
                          {line && line.discountPercent > 0 && (
                            <span className="block text-xs font-normal text-muted line-through">
                              {formatMoney(line.gross, cart.currency)}
                            </span>
                          )}
                        </p>
                      </div>
                      <div className="mt-2.5 flex items-center justify-between">
                        {item.format === "print" ? (
                          <QuantityStepper
                            size="sm"
                            value={item.quantity}
                            onChange={(n) =>
                              cart.setQuantity(item.bookId, item.format, n)
                            }
                            label={`Copies of ${item.title}`}
                          />
                        ) : (
                          <span className="text-xs text-muted">1 licence</span>
                        )}
                        <button
                          type="button"
                          onClick={() => cart.remove(item.bookId, item.format)}
                          className="text-xs text-muted underline hover:text-oxblood"
                        >
                          Remove
                        </button>
                      </div>
                    </li>
                  );
                })}
              </ul>
            </div>

            {/* Footer: country, totals, actions */}
            <div className="flex-none border-t border-line bg-white px-5 py-4">
              {(!ebooksOnly || whatsapp) && (
                <>
                  <label htmlFor="bag-country" className="field-label">
                    {ebooksOnly ? "Your country" : "Delivery country"}
                  </label>
                  <select
                    id="bag-country"
                    value={cart.deliveryCountry}
                    onChange={(e) => {
                      cart.setDeliveryCountry(e.target.value);
                      setErrors((er) => ({ ...er, country: "" }));
                    }}
                    className={`field py-2.5 ${errors.country ? "border-oxblood" : ""}`}
                  >
                    <option value="">Select a country</option>
                    {DELIVERY_COUNTRIES.map((c) => (
                      <option key={c.name} value={c.name}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                  {errors.country && (
                    <p className="mt-1 text-xs text-oxblood">
                      {errors.country}
                    </p>
                  )}
                  {suggested && (
                    <button
                      type="button"
                      onClick={() => cart.setCurrency(suggested)}
                      className="mt-1.5 text-xs font-semibold text-ink underline underline-offset-2"
                    >
                      Show prices in {CURRENCIES[suggested].name} ({suggested})
                    </button>
                  )}
                </>
              )}

              <dl className={`${ebooksOnly ? "" : "mt-4"} space-y-1 text-sm`}>
                {q && q.discountTotal > 0 && (
                  <>
                    <div className="flex justify-between text-muted">
                      <dt>Subtotal</dt>
                      <dd>{formatMoney(q.subtotal, cart.currency)}</dd>
                    </div>
                    <div className="flex justify-between text-forest">
                      <dt>Bulk discount ({q.discountPercent}%)</dt>
                      <dd>−{formatMoney(q.discountTotal, cart.currency)}</dd>
                    </div>
                  </>
                )}
                <div className="flex justify-between pt-1 text-lg font-semibold text-ink">
                  <dt>Total</dt>
                  <dd>
                    {q && !loading ? formatMoney(q.total, cart.currency) : "…"}
                  </dd>
                </div>
              </dl>
              {q?.hasPrint && (
                <p className="mt-1 text-xs text-muted">
                  {deliveryNote ||
                    "Delivery cost and timing are confirmed with you before payment."}
                </p>
              )}

              {whatsapp ? (
                <>
                  <button
                    type="button"
                    className="btn-primary mt-4 w-full"
                    disabled={blocked}
                    onClick={() => {
                      if (!cart.deliveryCountry) {
                        setErrors({ country: ebooksOnly ? "Choose your country" : "Choose a delivery country" });
                        return;
                      }
                      setStep("details");
                    }}
                  >
                    Send Order via WhatsApp
                  </button>
                  <p className="mt-2 text-center text-xs text-muted">
                    No payment now. We confirm {ebooksOnly ? "" : "delivery and "}payment with you on WhatsApp
                    {q?.hasEbook ? ", and e-books are emailed once paid" : ""}.
                  </p>
                </>
              ) : ebooksOnly ? (
                <>
                  <Link
                    href="/cart"
                    onClick={close}
                    aria-disabled={blocked}
                    className={`btn-primary mt-4 w-full ${blocked ? "pointer-events-none opacity-60" : ""}`}
                  >
                    Checkout &amp; Download Instantly
                  </Link>
                  <p className="mt-2 text-center text-xs text-muted">
                    Pay online and your download link arrives straight away.
                  </p>
                </>
              ) : (
                <>
                  <button
                    type="button"
                    className="btn-primary mt-4 w-full"
                    disabled={blocked}
                    onClick={() => {
                      if (!cart.deliveryCountry) {
                        setErrors({ country: "Choose a delivery country" });
                        return;
                      }
                      setStep("details");
                    }}
                  >
                    Generate Pro-Forma / Submit Bulk Order
                  </button>
                  <Link
                    href="/cart"
                    onClick={close}
                    className="mt-2.5 block text-center text-xs font-semibold text-ink underline underline-offset-2"
                  >
                    Prefer to pay online now? Go to full checkout
                  </Link>
                </>
              )}
            </div>
          </>
        ) : (
          <form
            className="flex flex-1 flex-col overflow-hidden"
            onSubmit={(e) => {
              e.preventDefault();
              submit(e.currentTarget);
            }}
            noValidate
          >
            <div className="relative flex-1 space-y-4 overflow-y-auto px-5 py-5">
              <button
                type="button"
                onClick={() => setStep("bag")}
                className="text-xs font-semibold text-ink underline underline-offset-2"
              >
                ← Back to order bag
              </button>
              <div className="rounded-lg border border-dashed border-ink/25 bg-white p-4 text-sm">
                <p className="flex justify-between font-semibold text-ink">
                  <span>
                    {copies
                      ? `${copies} copies`
                      : `${ebookCount} e-book${ebookCount === 1 ? "" : "s"}`}{" "}
                    → {cart.deliveryCountry}
                  </span>
                  <span>{q ? formatMoney(q.total, cart.currency) : "…"}</span>
                </p>
                {q && q.discountTotal > 0 && (
                  <p className="mt-1 text-xs text-forest">
                    Includes {q.discountPercent}% bulk discount (saving{" "}
                    {formatMoney(q.discountTotal, cart.currency)})
                  </p>
                )}
              </div>
              {/* Honeypot */}
              <div
                aria-hidden
                className="absolute -left-[9999px] h-0 w-0 overflow-hidden"
              >
                <input
                  type="text"
                  name="website"
                  tabIndex={-1}
                  autoComplete="off"
                />
              </div>
              <BagField
                name="organisation"
                label="School / organisation"
                autoComplete="organization"
                placeholder="e.g., St. Augustine's Senior Secondary School"
                errors={errors}
              />
              <BagField
                name="name"
                label="Contact person"
                required
                autoComplete="name"
                errors={errors}
              />
              <BagField
                name="email"
                label="Email address"
                type="email"
                required
                autoComplete="email"
                errors={errors}
              />
              <BagField
                name="phone"
                label="WhatsApp / phone number"
                type="tel"
                required
                autoComplete="tel"
                errors={errors}
              />
              {copies > 0 && (
              <div>
                <label htmlFor="bag-address" className="field-label">
                  Delivery address{" "}
                  <span className="font-normal text-muted">
                    (can be confirmed later)
                  </span>
                </label>
                <textarea
                  id="bag-address"
                  name="address"
                  rows={2}
                  className="field"
                  autoComplete="street-address"
                />
              </div>
              )}
              <div>
                <label htmlFor="bag-notes" className="field-label">
                  Notes for the order
                </label>
                <textarea
                  id="bag-notes"
                  name="notes"
                  rows={2}
                  className="field"
                  placeholder="e.g., needed before mocks; invoice to the bursar"
                />
              </div>
              {message && <Notice tone="error">{message}</Notice>}
            </div>
            <div className="flex-none border-t border-line bg-white px-5 py-4">
              <button
                type="submit"
                className="btn-primary w-full"
                disabled={submitting || blocked}
              >
                {submitting
                  ? whatsapp
                    ? "Saving your order…"
                    : "Generating…"
                  : whatsapp
                    ? "Continue to WhatsApp"
                    : "Generate Pro-Forma & Submit Order"}
              </button>
              <p className="mt-2 text-center text-xs text-muted">
                {whatsapp
                  ? `No payment now. Next, send the order to us on WhatsApp in one tap${copies ? " (a printable pro-forma invoice is included)" : ""}.`
                  : "No payment now — you get a printable pro-forma invoice and bank details."}
              </p>
            </div>
          </form>
        )}
      </aside>
    </div>
  );
}

function BagField({
  name,
  label,
  required,
  errors,
  ...rest
}: {
  name: string;
  label: string;
  errors: Record<string, string>;
} & React.InputHTMLAttributes<HTMLInputElement>) {
  const id = `bag-${name}`;
  // Hide a field's error as soon as the visitor edits it.
  const [edited, setEdited] = useState(false);
  const [lastErrors, setLastErrors] = useState(errors);
  if (lastErrors !== errors) {
    setLastErrors(errors);
    setEdited(false);
  }
  const error = edited ? "" : errors[name];
  return (
    <div>
      <label htmlFor={id} className="field-label">
        {label}
        {required && <span className="text-oxblood"> *</span>}
      </label>
      <input
        id={id}
        name={name}
        className={`field ${error ? "border-oxblood" : ""}`}
        aria-invalid={Boolean(error) || undefined}
        onInput={() => setEdited(true)}
        {...rest}
      />
      {error && <p className="mt-1 text-xs text-oxblood">{error}</p>}
    </div>
  );
}
