import type {
  AdminProduct,
  Category,
  Order,
  Product,
  Project,
  Quote,
  Settings,
  Zone,
} from "@/lib/types";

import { all, get, type Row } from "./db.server";

const json = <T>(value: unknown) => JSON.parse(String(value)) as T;

export function toProduct(r: Row): Product {
  return {
    id: Number(r["id"]),
    sku: String(r["sku"]),
    brand: String(r["brand"]),
    categoryId: Number(r["category_id"]),
    name: json(r["name"]),
    description: json(r["description"]),
    unit: String(r["unit"]),
    priceCents: Number(r["price_cents"]),
    minQty: Number(r["min_qty"]),
    step: Number(r["step"]),
    stock: Number(r["stock"]),
    toOrder: Boolean(r["to_order"]),
    tiers: json(r["tiers"]),
    specs: json(r["specs"]),
    images: json(r["images"]),
    demo: Boolean(r["demo"]),
    createdAt: String(r["created_at"]),
  };
}

export const toAdminProduct = (r: Row): AdminProduct => ({
  ...toProduct(r),
  costCents: r["cost_cents"] === null ? null : Number(r["cost_cents"]),
  status: r["status"] as AdminProduct["status"],
});

export const categories = (): Category[] =>
  all("SELECT * FROM categories ORDER BY id").map((r) => ({
    id: Number(r["id"]),
    name: json(r["name"]),
    archived: Boolean(r["archived"]),
  }));

export const zones = (): Zone[] =>
  all("SELECT * FROM zones ORDER BY id").map((r) => ({
    id: Number(r["id"]),
    name: String(r["name"]),
    feeCents: Number(r["fee_cents"]),
    active: Boolean(r["active"]),
    demo: Boolean(r["demo"]),
  }));

export function settings(): Settings {
  const stored = get("SELECT value FROM settings WHERE key = 'app'");
  return {
    lbpRate: null,
    lbpRateDate: null,
    reviewThresholdCents: null,
    contact: "",
    ...(stored ? json<Partial<Settings>>(stored["value"]) : {}),
  };
}

export const orderRef = (id: number) => `WR-${String(id).padStart(6, "0")}`;

export function toOrder(r: Row): Order {
  return {
    id: Number(r["id"]),
    ref: orderRef(Number(r["id"])),
    status: String(r["status"]),
    createdAt: String(r["created_at"]),
    lines: json(r["lines"]),
    address: json(r["address"]),
    zone: String(r["zone"]),
    deliveryCents: Number(r["delivery_cents"]),
    totalCents: Number(r["total_cents"]),
    cancelRequested: Boolean(r["cancel_requested"]),
    events: all(
      "SELECT status, note, at FROM order_events WHERE order_id = ? ORDER BY id",
      Number(r["id"]),
    ) as Order["events"],
    ...(r["email"] ? { customer: String(r["email"]) } : {}),
  };
}

export const toProject = (r: Row): Project => ({
  id: Number(r["id"]),
  name: String(r["name"]),
  location: String(r["location"]),
  budgetCents: r["budget_cents"] === null ? null : Number(r["budget_cents"]),
  items: json(r["items"]),
  createdAt: String(r["created_at"]),
});

export const toQuote = (r: Row): Quote => ({
  id: Number(r["id"]),
  ref: `QT-${String(r["id"]).padStart(6, "0")}`,
  status: r["status"] as Quote["status"],
  request: String(r["request"]),
  location: String(r["location"]),
  offerCents: r["offer_cents"] === null ? null : Number(r["offer_cents"]),
  reply: String(r["reply"]),
  validUntil: r["valid_until"] === null ? null : String(r["valid_until"]),
  createdAt: String(r["created_at"]),
  ...(r["email"] ? { customer: String(r["email"]) } : {}),
});
