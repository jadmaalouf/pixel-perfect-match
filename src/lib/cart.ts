import { lineTotalCents, unitPriceCents } from "./pricing";
import type { CartLine, Product } from "./types";

/** Joins stored lines to current catalog prices. `product` is missing when it was withdrawn. */
export function priceLines(lines: CartLine[], products: Product[]) {
  const priced = lines.map((line) => {
    const product = products.find((p) => p.id === line.productId);
    const unitCents = product ? unitPriceCents(product.priceCents, product.tiers, line.qty) : 0;
    return {
      ...line,
      product,
      unitCents,
      totalCents: lineTotalCents(unitCents, line.qty),
      ok: !!product && (product.toOrder || line.qty <= product.stock),
    };
  });
  return { priced, subtotalCents: priced.reduce((sum, l) => sum + l.totalCents, 0) };
}
