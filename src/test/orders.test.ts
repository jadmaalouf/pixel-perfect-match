// @vitest-environment node
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { afterAll, describe, expect, it, vi } from "vitest";

const dir = mkdtempSync(join(tmpdir(), "warche-"));
vi.stubEnv("WARCHE_DATA_DIR", dir);

const { get } = await import("@/server/db.server");
const { changeOrderStatus, placeOrder } = await import("@/server/orders.server");

afterAll(() => rmSync(dir, { recursive: true, force: true }));

const stock = () => get("SELECT stock FROM products WHERE sku = 'DEMO-CEM-50'")?.["stock"];
const order = (idemKey: string, qty: number, expectedTotalCents: number) => ({
  lines: [{ productId: 1, qty }],
  zoneId: 1,
  idemKey,
  expectedTotalCents,
  address: { contact: "Test", phone: "000000", details: "Test site", notes: "" },
});

describe("orders", () => {
  it("prices on the server, takes stock once and restores it on cancel", () => {
    // 50 bags at the 620 tier plus the 1500 delivery fee.
    const id = placeOrder(1, order("key-00001", 50, 32500));
    expect(placeOrder(1, order("key-00001", 50, 32500))).toBe(id);
    expect(stock()).toBe(1150);

    changeOrderStatus(id, "cancelled", "");
    expect(stock()).toBe(1200);
    expect(() => changeOrderStatus(id, "confirmed", "")).toThrow(/not allowed/);
  });

  it("rejects forged totals and overselling without touching stock", () => {
    expect(() => placeOrder(1, order("key-00002", 50, 1))).toThrow(/Prices changed/);
    expect(() => placeOrder(1, order("key-00003", 5000, 1))).toThrow(/in stock/);
    expect(stock()).toBe(1200);
  });
});
