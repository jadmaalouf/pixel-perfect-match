import { describe, expect, it } from "vitest";
import { getProduct } from "@/game/products";
import {
  buildReceipt,
  cartSubtotal,
  cartUnits,
  emptySession,
  listProgress,
  sanitizeSession,
  sessionReducer,
  type SessionState,
} from "@/game/session";

function add(state: SessionState, productId: string, times = 1): SessionState {
  let next = state;
  for (let i = 0; i < times; i += 1) next = sessionReducer(next, { type: "add", productId });
  return next;
}

describe("supermarket cart", () => {
  it("never exceeds the demo shelf stock for a SKU", () => {
    const product = getProduct("P001");
    expect(product).toBeDefined();
    const state = add(emptySession, "P001", (product?.shelfStock ?? 0) + 4);
    expect(state.cart).toEqual([{ productId: "P001", qty: product?.shelfStock }]);
  });

  it("keeps totals in integer minor units", () => {
    const dairy = getProduct("P006");
    const juice = getProduct("P049");
    expect(dairy).toBeDefined();
    expect(juice).toBeDefined();

    const state = sessionReducer(add(emptySession, "P006"), { type: "add", productId: "P049" });
    const withQty = sessionReducer(state, { type: "setQty", productId: "P049", qty: 3 });

    const expected = (dairy?.demoPriceCents ?? 0) + (juice?.demoPriceCents ?? 0) * 3;
    expect(cartUnits(withQty.cart)).toBe(4);
    expect(cartSubtotal(withQty.cart)).toBe(expected);

    const receipt = buildReceipt(withQty.cart);
    expect(receipt.totalCents).toBe(expected);
    expect(receipt.units).toBe(4);
    expect(receipt.lines.reduce((total, line) => total + line.lineCents, 0)).toBe(expected);
    expect(Number.isInteger(receipt.totalCents)).toBe(true);
  });

  it("drops a line when its quantity reaches zero", () => {
    const state = add(emptySession, "P020", 2);
    const cleared = sessionReducer(state, { type: "setQty", productId: "P020", qty: 0 });
    expect(cleared.cart).toHaveLength(0);
  });

  it("clears the cart when a checkout completes and keeps the receipt", () => {
    const state = add(emptySession, "P036", 2);
    const receipt = buildReceipt(state.cart);
    const completed = sessionReducer(state, { type: "complete", receipt });
    expect(completed.cart).toHaveLength(0);
    expect(completed.receipt?.totalCents).toBe(receipt.totalCents);
  });
});

describe("practice shopping list", () => {
  it("marks a line done only when the cart reaches the requested quantity", () => {
    const list = [
      { productId: "P044", qty: 2 },
      { productId: "P050", qty: 1 },
    ];
    const one = add(emptySession, "P044", 1);
    const progress = listProgress(list, one.cart);
    expect(progress[0]?.done).toBe(false);
    expect(progress[1]?.done).toBe(false);

    const both = add(one, "P044", 1);
    const after = listProgress(list, both.cart);
    expect(after[0]?.done).toBe(true);
    expect(after[1]?.done).toBe(false);
  });

  it("unchecks a line when quantity drops again", () => {
    const list = [{ productId: "P044", qty: 2 }];
    const full = add(emptySession, "P044", 2);
    expect(listProgress(list, full.cart)[0]?.done).toBe(true);
    const reduced = sessionReducer(full, { type: "setQty", productId: "P044", qty: 1 });
    expect(listProgress(list, reduced.cart)[0]?.done).toBe(false);
  });
});

describe("restored sessions", () => {
  it("drops unknown SKUs and malformed lines from storage", () => {
    const restored = sanitizeSession({
      cart: [
        { productId: "P001", qty: 2 },
        { productId: "P999", qty: 1 },
        { productId: "P002", qty: 0 },
      ],
      list: null,
      receipt: null,
    });
    expect(restored?.cart).toEqual([{ productId: "P001", qty: 2 }]);
  });

  it("returns null for values that are not sessions", () => {
    expect(sanitizeSession("nope")).toBeNull();
  });
});
