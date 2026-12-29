import { isValidQty, lineTotalCents, unitPriceCents } from "@/lib/pricing";
import { ORDER_FLOW, type CartLine, type Order, type OrderLine } from "@/lib/types";

import { get, now, run, transaction } from "./db.server";
import { settings, toProduct } from "./mappers.server";

type NewOrder = {
  lines: CartLine[];
  zoneId: number;
  address: Order["address"];
  idemKey: string;
  expectedTotalCents: number;
};

const addEvent = (orderId: number, status: string, note = "") =>
  run(
    "INSERT INTO order_events (order_id, status, note, at) VALUES (?, ?, ?, ?)",
    orderId,
    status,
    note,
    now(),
  );

/** Prices, stock and fees always come from the database, never from the client. */
export function placeOrder(userId: number, input: NewOrder): number {
  return transaction(() => {
    const duplicate = get(
      "SELECT id FROM orders WHERE user_id = ? AND idem_key = ?",
      userId,
      input.idemKey,
    );
    if (duplicate) return Number(duplicate["id"]);

    const zone = get("SELECT * FROM zones WHERE id = ? AND active = 1", input.zoneId);
    if (!zone) throw new Error("That delivery area is not available.");

    const merged = new Map<number, number>();
    for (const line of input.lines)
      merged.set(line.productId, (merged.get(line.productId) ?? 0) + line.qty);

    const lines: OrderLine[] = [...merged].map(([productId, qty]) => {
      const row = get("SELECT * FROM products WHERE id = ? AND status = 'published'", productId);
      if (!row) throw new Error("A product in your cart is no longer available.");
      const p = toProduct(row);
      if (!isValidQty(qty, p.minQty, p.step)) throw new Error(`Invalid quantity for ${p.name.en}.`);
      if (!p.toOrder) {
        if (qty > p.stock) throw new Error(`Only ${p.stock} ${p.unit} of ${p.name.en} in stock.`);
        run("UPDATE products SET stock = ROUND(stock - ?, 3) WHERE id = ?", qty, productId);
      }
      const unitCents = unitPriceCents(p.priceCents, p.tiers, qty);
      return {
        productId,
        sku: p.sku,
        name: p.name,
        unit: p.unit,
        qty,
        unitCents,
        totalCents: lineTotalCents(unitCents, qty),
      };
    });

    const deliveryCents = Number(zone["fee_cents"]);
    const totalCents = lines.reduce((sum, l) => sum + l.totalCents, deliveryCents);
    if (totalCents !== input.expectedTotalCents) {
      throw new Error("Prices changed since you opened checkout. Please review the new total.");
    }

    const threshold = settings().reviewThresholdCents;
    const status = threshold !== null && totalCents >= threshold ? "pending_review" : "placed";
    // Records whether stock was taken, so a later cancellation restores exactly that.
    const stored = lines.map((l) => ({
      ...l,
      reserved: !get("SELECT to_order FROM products WHERE id = ?", l.productId)?.["to_order"],
    }));
    const result = run(
      `INSERT INTO orders (user_id, status, lines, address, zone, delivery_cents, total_cents, idem_key, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      userId,
      status,
      JSON.stringify(stored),
      JSON.stringify(input.address),
      String(zone["name"]),
      deliveryCents,
      totalCents,
      input.idemKey,
      now(),
    );
    const id = Number(result.lastInsertRowid);
    addEvent(id, status);
    return id;
  });
}

export function changeOrderStatus(orderId: number, status: string, note: string) {
  transaction(() => {
    const order = get("SELECT status, lines FROM orders WHERE id = ?", orderId);
    if (!order) throw new Error("Order not found.");
    if (!ORDER_FLOW[String(order["status"])]?.includes(status)) {
      throw new Error("That status change is not allowed.");
    }
    if (status === "cancelled") {
      const lines = JSON.parse(String(order["lines"])) as (OrderLine & { reserved: boolean })[];
      for (const l of lines) {
        if (l.reserved)
          run("UPDATE products SET stock = ROUND(stock + ?, 3) WHERE id = ?", l.qty, l.productId);
      }
    }
    run("UPDATE orders SET status = ?, cancel_requested = 0 WHERE id = ?", status, orderId);
    addEvent(orderId, status, note);
  });
}
