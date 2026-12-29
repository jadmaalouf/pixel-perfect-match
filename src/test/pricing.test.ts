import { describe, expect, it } from "vitest";

import {
  isValidQty,
  lineTotalCents,
  normalizeSearch,
  snapQty,
  unitPriceCents,
} from "@/lib/pricing";

describe("pricing", () => {
  const tiers = [
    { minQty: 200, priceCents: 590 },
    { minQty: 50, priceCents: 620 },
  ];

  it("applies each tier exactly from its boundary", () => {
    expect(unitPriceCents(650, tiers, 49)).toBe(650);
    expect(unitPriceCents(650, tiers, 50)).toBe(620);
    expect(unitPriceCents(650, tiers, 200)).toBe(590);
  });

  it("totals decimal quantities without drift", () => {
    expect(lineTotalCents(1000, 0.1 + 0.2)).toBe(300);
  });

  it("enforces minimum and increment", () => {
    expect(isValidQty(10, 10, 5)).toBe(true);
    expect(isValidQty(12, 10, 5)).toBe(false);
    expect(isValidQty(-1, 1, 1)).toBe(false);
    expect(snapQty(12, 10, 5)).toBe(15);
  });

  it("matches Arabic and French spelling variants", () => {
    expect(normalizeSearch("إسمنت")).toBe(normalizeSearch("اسمنت"));
    expect(normalizeSearch("Béton")).toBe("beton");
  });
});
