import { getRouteApi } from "@tanstack/react-router";
import { useCallback, useSyncExternalStore } from "react";

import { translate, type Key } from "./i18n";
import { formatMoney, snapQty } from "./pricing";
import type { CartLine, Lang, Localized, Product } from "./types";

// Guest-friendly device storage for preferences, cart, favorites and compare.
const listeners = new Set<() => void>();
const cache = new Map<string, unknown>();

function read<T>(key: string, fallback: T): T {
  if (!cache.has(key)) {
    let value: unknown = fallback;
    try {
      const raw = localStorage.getItem(`warche.${key}`);
      if (raw !== null) value = JSON.parse(raw);
    } catch {
      /* corrupted entry: keep the fallback */
    }
    cache.set(key, value);
  }
  return cache.get(key) as T;
}

function write<T>(key: string, value: T) {
  cache.set(key, value);
  localStorage.setItem(`warche.${key}`, JSON.stringify(value));
  listeners.forEach((l) => l());
}

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => void listeners.delete(listener);
};

function useStored<T>(key: string, fallback: T) {
  const value = useSyncExternalStore(
    subscribe,
    () => read(key, fallback),
    () => fallback,
  );
  const set = useCallback((next: T) => write(key, next), [key]);
  return [value, set] as const;
}

export type Theme = "dark" | "light" | "glass";

const EMPTY_LINES: CartLine[] = [];
const EMPTY_IDS: number[] = [];

export const useTheme = () => useStored<Theme>("theme", "dark");
export const useLang = () => useStored<Lang>("lang", "en");
export const useCurrency = () => useStored<"USD" | "LBP">("currency", "USD");
export const useFavorites = () => useStored<number[]>("favorites", EMPTY_IDS);
export const useCompare = () => useStored<number[]>("compare", EMPTY_IDS);

export function useCart() {
  const [lines, setLines] = useStored<CartLine[]>("cart", EMPTY_LINES);
  const add = (product: Product, qty: number) => {
    const current = read("cart", EMPTY_LINES);
    const existing = current.find((l) => l.productId === product.id);
    const next = snapQty((existing?.qty ?? 0) + qty, product.minQty, product.step);
    setLines([
      ...current.filter((l) => l.productId !== product.id),
      { productId: product.id, qty: next },
    ]);
  };
  const update = (productId: number, qty: number) =>
    setLines(lines.map((l) => (l.productId === productId ? { ...l, qty } : l)));
  const remove = (productId: number) => setLines(lines.filter((l) => l.productId !== productId));
  return { lines, add, update, remove, clear: () => setLines(EMPTY_LINES) };
}

const rootRoute = getRouteApi("__root__");
export const useStore = () => rootRoute.useLoaderData();

export function useI18n() {
  const [lang] = useLang();
  const [currency] = useCurrency();
  const { settings } = useStore();
  return {
    lang,
    t: (key: Key) => translate(lang, key),
    /** For keys that come from data, such as order statuses. */
    tx: (key: string) => translate(lang, key),
    l: (text: Localized) => text[lang] || text.en,
    money: (cents: number) => formatMoney(cents, currency, settings.lbpRate, lang),
  };
}

/** Message from a thrown server function error, including validation errors. */
export function errorMessage(error: unknown): string {
  const message = error instanceof Error ? error.message : String(error);
  try {
    const issues = JSON.parse(message) as { message: string; path: string[] }[];
    return issues.map((i) => `${i.path.join(".")}: ${i.message}`).join("\n");
  } catch {
    return message;
  }
}
