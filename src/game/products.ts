import { CATALOG, type CatalogEntry, type Category } from "@/data/supermarket/catalog";

/**
 * Demo-only game dataset.
 *
 * The catalog module holds the supplied reference facts (identity, suggested
 * geometry, photo links). Prices, shelf stock and proxy tints below are
 * fictional game values and never claim to be real market prices.
 */

export type ProxyKind =
  | "cucumber"
  | "tomato"
  | "potato"
  | "apple"
  | "pepper"
  | "tub"
  | "cup"
  | "flatpack"
  | "eggCarton"
  | "wholeBird"
  | "tray"
  | "breadBag"
  | "sack"
  | "boxTall"
  | "can"
  | "jar"
  | "bottle"
  | "sachet"
  | "multipack"
  | "wrapper"
  | "bag"
  | "pyramid"
  | "carton";

const TEMPLATE_KIND: Record<string, ProxyKind> = {
  "organic cucumber": "cucumber",
  "organic tomato cluster": "tomato",
  "organic potato": "potato",
  "organic apple": "apple",
  "organic bell pepper": "pepper",
  "lidded tub": "tub",
  "lidded tub or bucket": "tub",
  "small drink cup or bottle": "cup",
  "cheese package": "flatpack",
  "egg carton": "eggCarton",
  "wrapped whole-poultry pack": "wholeBird",
  "sealed poultry tray": "tray",
  "flat bread bag": "breadBag",
  "large rice bag": "sack",
  "cereal box": "boxTall",
  "granola carton or pouch": "boxTall",
  "food can": "can",
  "tahini jar or tub": "jar",
  "sauce bottle": "bottle",
  "pickle jar": "jar",
  "jam jar": "jar",
  "olive oil bottle": "bottle",
  "paste jar": "jar",
  "spice pack": "sachet",
  "sweet multipack or unit": "multipack",
  "wafer wrapper": "wrapper",
  "chip bag": "bag",
  "nuts package": "bag",
  "pyramid drink carton": "pyramid",
  "large juice carton": "carton",
  "water bottle": "bottle",
};

const CATEGORY_TINT: Record<Category, string> = {
  "Fresh produce": "#6faa3c",
  "Dairy and eggs": "#7fb3d5",
  Poultry: "#cf8b68",
  "Bread grains and cereals": "#c79a4b",
  "Pantry and canned food": "#9a5b3f",
  Spices: "#b4462f",
  "Snacks and sweets": "#d9a32b",
  Drinks: "#3f8fa8",
};

const PRICE_BAND: Record<Category, [number, number]> = {
  "Fresh produce": [85, 265],
  "Dairy and eggs": [180, 690],
  Poultry: [450, 1290],
  "Bread grains and cereals": [120, 990],
  "Pantry and canned food": [110, 890],
  Spices: [90, 285],
  "Snacks and sweets": [70, 460],
  Drinks: [85, 265],
};

export type Product = Omit<CatalogEntry, "category"> & {
  category: Category;
  kind: ProxyKind;
  /** Fictional game price in integer minor units (demo cents). */
  demoPriceCents: number;
  /** Fictional shelf inventory for the game. */
  shelfStock: number;
  /** Pack size printed in the reference name, when it has one. */
  packNote: string | null;
  tint: string;
};

const PACK_NOTE = /(\d+(?:[.,]\d+)?\s?(?:kg|g|ml|l|L|eggs|pack))\b/;

function packNoteFor(name: string): string | null {
  const match = PACK_NOTE.exec(name);
  return match?.[1] ?? null;
}

function demoPriceFor(id: string, category: Category): number {
  const band = PRICE_BAND[category];
  const seed = Number.parseInt(id.slice(1), 10) || 1;
  const span = band[1] - band[0];
  const raw = band[0] + ((seed * 53) % span);
  return Math.round(raw / 5) * 5;
}

export const PRODUCTS: Product[] = CATALOG.map((entry) => {
  const category = entry.category as Category;
  return {
    ...entry,
    category,
    kind: TEMPLATE_KIND[entry.template] ?? "boxTall",
    demoPriceCents: demoPriceFor(entry.id, category),
    shelfStock: category === "Fresh produce" ? 8 : 6,
    packNote: packNoteFor(entry.name),
    tint: CATEGORY_TINT[category] ?? "#9a9a9a",
  };
});

export const PRODUCT_BY_ID: Record<string, Product> = Object.fromEntries(
  PRODUCTS.map((product) => [product.id, product]),
);

export function getProduct(id: string): Product | undefined {
  return PRODUCT_BY_ID[id];
}

export function productTint(product: Product): string {
  return CATEGORY_TINT[product.category] ?? "#9a9a9a";
}

/** Formats demo cents as `$12.45`. All amounts are fictional. */
export function formatMoney(cents: number): string {
  const sign = cents < 0 ? "-" : "";
  const abs = Math.abs(Math.round(cents));
  const whole = Math.floor(abs / 100);
  const fraction = String(abs % 100).padStart(2, "0");
  return `${sign}$${whole}.${fraction}`;
}

export const DEMO_CURRENCY_LABEL = "demo $";
