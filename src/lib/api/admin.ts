import { randomUUID } from "node:crypto";
import { writeFileSync } from "node:fs";
import { join } from "node:path";

import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

import { UNITS } from "@/lib/types";
import {
  checkAdminPassword,
  endSession,
  isAdmin,
  limitAttempts,
  requireAdmin,
  startSession,
} from "@/server/auth.server";
import { all, audit, get, now, run, UPLOAD_DIR } from "@/server/db.server";
import {
  categories,
  settings,
  toAdminProduct,
  toOrder,
  toQuote,
  zones,
} from "@/server/mappers.server";
import { changeOrderStatus } from "@/server/orders.server";

const id = z.number().int().positive();
const cents = z.number().int().nonnegative().max(1_000_000_000);
const qty = z.number().positive().max(1_000_000);
const localized = z.object({
  en: z.string().trim().max(4000),
  ar: z.string().trim().max(4000),
  fr: z.string().trim().max(4000),
});
const named = localized.refine((n) => n.en.length > 0, "An English name is required.");

export const adminLogin = createServerFn({ method: "POST" })
  .validator(z.object({ username: z.string(), password: z.string().max(200) }))
  .handler(({ data }) => {
    limitAttempts("admin");
    if (data.username !== "admin" || !checkAdminPassword(data.password)) {
      throw new Error("Wrong username or password.");
    }
    startSession(null, true);
    audit("admin.login", "Administrator signed in");
  });

export const adminLogout = createServerFn({ method: "POST" }).handler(() => endSession(true));

export const getAdmin = createServerFn({ method: "GET" }).handler(() => {
  // Signed-out visitors receive no admin data at all.
  if (!isAdmin()) return null;
  return {
    products: all("SELECT * FROM products ORDER BY id DESC").map(toAdminProduct),
    categories: categories(),
    zones: zones(),
    settings: settings(),
    orders: all(
      "SELECT orders.*, users.email FROM orders JOIN users ON users.id = user_id ORDER BY orders.id DESC",
    ).map(toOrder),
    quotes: all(
      "SELECT quotes.*, users.email FROM quotes JOIN users ON users.id = user_id ORDER BY quotes.id DESC",
    ).map(toQuote),
    customers: all(
      "SELECT users.id, name, email, users.created_at AS joined, COUNT(orders.id) AS orders FROM users LEFT JOIN orders ON orders.user_id = users.id GROUP BY users.id ORDER BY users.id DESC",
    ) as { id: number; name: string; email: string; joined: string; orders: number }[],
    audit: all("SELECT * FROM audit ORDER BY id DESC LIMIT 30") as {
      id: number;
      action: string;
      detail: string;
      at: string;
    }[],
  };
});

export const saveProduct = createServerFn({ method: "POST" })
  .validator(
    z.object({
      id: id.nullable(),
      sku: z.string().trim().min(1).max(60),
      brand: z.string().trim().max(100),
      categoryId: id,
      name: named,
      description: localized,
      unit: z.enum(UNITS),
      priceCents: cents.positive(),
      costCents: cents.nullable(),
      minQty: qty,
      step: qty,
      stock: z.number().nonnegative().max(10_000_000),
      toOrder: z.boolean(),
      tiers: z.array(z.object({ minQty: qty, priceCents: cents.positive() })).max(10),
      specs: z
        .array(
          z.object({
            label: z.string().trim().min(1).max(100),
            value: z.string().trim().min(1).max(300),
          }),
        )
        .max(40),
      images: z.array(z.string().regex(/^\/media\/[\w-]+\.(jpg|png|webp)$/)).max(10),
      status: z.enum(["draft", "published", "archived"]),
    }),
  )
  .handler(({ data: p }) => {
    requireAdmin();
    if (get("SELECT 1 FROM products WHERE sku = ? AND id IS NOT ?", p.sku, p.id)) {
      throw new Error("Another product already uses this SKU.");
    }
    if (!get("SELECT 1 FROM categories WHERE id = ?", p.categoryId))
      throw new Error("Choose a category.");
    const values = [
      p.sku,
      p.categoryId,
      p.brand,
      JSON.stringify(p.name),
      JSON.stringify(p.description),
      p.unit,
      p.priceCents,
      p.costCents,
      p.minQty,
      p.step,
      p.stock,
      p.toOrder ? 1 : 0,
      JSON.stringify(p.tiers),
      JSON.stringify(p.specs),
      JSON.stringify(p.images),
      p.status,
    ];
    const columns =
      "sku, category_id, brand, name, description, unit, price_cents, cost_cents, min_qty, step, stock, to_order, tiers, specs, images, status";
    if (p.id) {
      const assignments = columns
        .split(", ")
        .map((c) => `${c} = ?`)
        .join(", ");
      run(`UPDATE products SET ${assignments} WHERE id = ?`, ...values, p.id);
    } else {
      run(
        `INSERT INTO products (${columns}, created_at) VALUES (${"?, ".repeat(values.length)}?)`,
        ...values,
        now(),
      );
    }
    audit(
      "product.save",
      `${p.sku} · ${p.status} · $${(p.priceCents / 100).toFixed(2)} · stock ${p.stock}`,
    );
  });

export const uploadImage = createServerFn({ method: "POST" })
  .validator(z.object({ base64: z.string().max(6_000_000, "Images must be under 4 MB.") }))
  .handler(({ data }) => {
    requireAdmin();
    const bytes = Buffer.from(data.base64, "base64");
    // Type is decided from the file's own signature, not from what the browser claims.
    const ext =
      bytes[0] === 0xff && bytes[1] === 0xd8
        ? "jpg"
        : bytes.subarray(1, 4).toString() === "PNG"
          ? "png"
          : bytes.subarray(8, 12).toString() === "WEBP"
            ? "webp"
            : null;
    if (!ext) throw new Error("Only JPG, PNG or WebP images are allowed.");
    const name = `${randomUUID()}.${ext}`;
    writeFileSync(join(UPLOAD_DIR, name), bytes);
    return `/media/${name}`;
  });

export const saveCategory = createServerFn({ method: "POST" })
  .validator(z.object({ id: id.nullable(), name: named, archived: z.boolean() }))
  .handler(({ data }) => {
    requireAdmin();
    const name = JSON.stringify(data.name);
    if (data.id)
      run(
        "UPDATE categories SET name = ?, archived = ? WHERE id = ?",
        name,
        data.archived ? 1 : 0,
        data.id,
      );
    else run("INSERT INTO categories (name, archived) VALUES (?, ?)", name, data.archived ? 1 : 0);
    audit("category.save", data.name.en);
  });

export const saveZone = createServerFn({ method: "POST" })
  .validator(
    z.object({
      id: id.nullable(),
      name: z.string().trim().min(1).max(100),
      feeCents: cents,
      active: z.boolean(),
    }),
  )
  .handler(({ data }) => {
    requireAdmin();
    if (data.id) {
      run(
        "UPDATE zones SET name = ?, fee_cents = ?, active = ?, demo = 0 WHERE id = ?",
        data.name,
        data.feeCents,
        data.active ? 1 : 0,
        data.id,
      );
    } else {
      run(
        "INSERT INTO zones (name, fee_cents, active) VALUES (?, ?, ?)",
        data.name,
        data.feeCents,
        data.active ? 1 : 0,
      );
    }
    audit("zone.save", `${data.name} · $${(data.feeCents / 100).toFixed(2)}`);
  });

export const saveSettings = createServerFn({ method: "POST" })
  .validator(
    z.object({
      lbpRate: z.number().positive().max(10_000_000).nullable(),
      reviewThresholdCents: cents.nullable(),
      contact: z.string().trim().max(300),
    }),
  )
  .handler(({ data }) => {
    requireAdmin();
    const previous = settings();
    const lbpRateDate =
      data.lbpRate === previous.lbpRate ? previous.lbpRateDate : now().slice(0, 10);
    run(
      "INSERT OR REPLACE INTO settings (key, value) VALUES ('app', ?)",
      JSON.stringify({ ...data, lbpRateDate }),
    );
    audit("settings.save", JSON.stringify(data));
  });

export const removeDemoData = createServerFn({ method: "POST" }).handler(() => {
  requireAdmin();
  run("DELETE FROM products WHERE demo = 1");
  run("DELETE FROM zones WHERE demo = 1");
  audit("demo.remove", "Demo products and delivery zones removed");
});

export const setOrderStatus = createServerFn({ method: "POST" })
  .validator(z.object({ orderId: id, status: z.string(), note: z.string().trim().max(500) }))
  .handler(({ data }) => {
    requireAdmin();
    changeOrderStatus(data.orderId, data.status, data.note);
    audit("order.status", `#${data.orderId} → ${data.status}`);
  });

export const offerQuote = createServerFn({ method: "POST" })
  .validator(
    z.object({
      quoteId: id,
      offerCents: cents.positive(),
      reply: z.string().trim().max(3000),
      validUntil: z.string().date(),
    }),
  )
  .handler(({ data }) => {
    requireAdmin();
    run(
      "UPDATE quotes SET status = 'offered', offer_cents = ?, reply = ?, valid_until = ? WHERE id = ? AND status IN ('pending','offered')",
      data.offerCents,
      data.reply,
      data.validUntil,
      data.quoteId,
    );
    audit("quote.offer", `#${data.quoteId}`);
  });
