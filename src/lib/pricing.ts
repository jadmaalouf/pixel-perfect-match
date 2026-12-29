import type { Lang, Tier } from "./types";

// Money is integer cents; quantities are compared in thousandths to avoid float drift.
const milli = (n: number) => Math.round(n * 1000);

export function unitPriceCents(baseCents: number, tiers: Tier[], qty: number): number {
  let price = baseCents;
  for (const tier of [...tiers].sort((a, b) => a.minQty - b.minQty)) {
    if (milli(qty) >= milli(tier.minQty)) price = tier.priceCents;
  }
  return price;
}

export function lineTotalCents(unitCents: number, qty: number): number {
  return Math.round((unitCents * milli(qty)) / 1000);
}

export function nextTier(tiers: Tier[], qty: number): Tier | undefined {
  return [...tiers].sort((a, b) => a.minQty - b.minQty).find((t) => milli(t.minQty) > milli(qty));
}

export function isValidQty(qty: number, minQty: number, step: number): boolean {
  if (!Number.isFinite(qty) || qty <= 0) return false;
  const over = milli(qty) - milli(minQty);
  return over >= 0 && over % milli(step) === 0;
}

/** Rounds up to the nearest orderable quantity. */
export function snapQty(qty: number, minQty: number, step: number): number {
  if (!Number.isFinite(qty) || qty <= minQty) return minQty;
  const steps = Math.ceil((milli(qty) - milli(minQty)) / milli(step));
  return (milli(minQty) + steps * milli(step)) / 1000;
}

export function formatMoney(
  cents: number,
  currency: "USD" | "LBP",
  lbpRate: number | null,
  lang: Lang = "en",
): string {
  const locale = lang === "fr" ? "fr-FR" : "en-US";
  // Arabic keeps Latin digits, isolated left-to-right so amounts and units do not reorder.
  const isolate = (text: string) => (lang === "ar" ? `\u2066${text}\u2069` : text);
  if (currency === "LBP" && lbpRate) {
    return isolate(
      `${new Intl.NumberFormat(locale).format(Math.round((cents / 100) * lbpRate))} LBP`,
    );
  }
  return isolate(
    new Intl.NumberFormat(locale, { style: "currency", currency: "USD" }).format(cents / 100),
  );
}

/** Folds case, Latin accents, Arabic diacritics and common Arabic spelling variants. */
export function normalizeSearch(text: string): string {
  return text
    .normalize("NFD")
    .replace(/[\u0300-\u036f\u064b-\u065f\u0670\u0640]/g, "")
    .replace(/[أإآٱ]/g, "ا")
    .replace(/ة/g, "ه")
    .replace(/ى/g, "ي")
    .toLowerCase();
}
