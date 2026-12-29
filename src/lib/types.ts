export type Lang = "en" | "ar" | "fr";
export type Localized = Record<Lang, string>;
export type Tier = { minQty: number; priceCents: number };
export type Spec = { label: string; value: string };

export const UNITS = [
  "piece",
  "set",
  "pack",
  "box",
  "bag",
  "roll",
  "m",
  "m²",
  "m³",
  "kg",
  "ton",
  "pallet",
] as const;

export type Category = { id: number; name: Localized; archived: boolean };

/** Public projection of a product. Never add cost or supplier fields here. */
export type Product = {
  id: number;
  sku: string;
  brand: string;
  categoryId: number;
  name: Localized;
  description: Localized;
  unit: string;
  priceCents: number;
  minQty: number;
  step: number;
  stock: number;
  toOrder: boolean;
  tiers: Tier[];
  specs: Spec[];
  images: string[];
  demo: boolean;
  createdAt: string;
};

export type AdminProduct = Product & {
  costCents: number | null;
  status: "draft" | "published" | "archived";
};

export type Settings = {
  lbpRate: number | null;
  lbpRateDate: string | null;
  reviewThresholdCents: number | null;
  contact: string;
};

export type Zone = { id: number; name: string; feeCents: number; active: boolean; demo: boolean };

export type User = { id: number; email: string; name: string };

export type CartLine = { productId: number; qty: number };

export const ORDER_FLOW: Record<string, string[]> = {
  pending_review: ["confirmed", "cancelled"],
  placed: ["confirmed", "cancelled"],
  confirmed: ["preparing", "cancelled"],
  preparing: ["out_for_delivery", "cancelled"],
  out_for_delivery: ["delivered", "cancelled"],
  delivered: [],
  cancelled: [],
};

export type OrderLine = {
  productId: number;
  sku: string;
  name: Localized;
  unit: string;
  qty: number;
  unitCents: number;
  totalCents: number;
};

export type Order = {
  id: number;
  ref: string;
  status: string;
  createdAt: string;
  lines: OrderLine[];
  address: { contact: string; phone: string; details: string; notes: string };
  zone: string;
  deliveryCents: number;
  totalCents: number;
  cancelRequested: boolean;
  events: { status: string; note: string; at: string }[];
  customer?: string;
};

export type Project = {
  id: number;
  name: string;
  location: string;
  budgetCents: number | null;
  items: CartLine[];
  createdAt: string;
};

export type Quote = {
  id: number;
  ref: string;
  status: "pending" | "offered" | "accepted" | "declined";
  request: string;
  location: string;
  offerCents: number | null;
  reply: string;
  validUntil: string | null;
  createdAt: string;
  customer?: string;
};
