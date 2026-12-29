import { createFileRoute, Link } from "@tanstack/react-router";
import { Trash2 } from "lucide-react";

import { StockLabel } from "@/components/warche/ProductCard";
import { QtyInput } from "@/components/warche/QtyInput";
import { priceLines } from "@/lib/cart";
import { nextTier } from "@/lib/pricing";
import { useCart, useI18n, useStore } from "@/lib/store";

export const Route = createFileRoute("/cart")({ component: Cart });

function Cart() {
  const { t, l, money } = useI18n();
  const { products } = useStore();
  const cart = useCart();
  const { priced, subtotalCents } = priceLines(cart.lines, products);

  if (!priced.length) {
    return (
      <div className="panel grid justify-items-center gap-3 p-10 text-center">
        <p>{t("emptyCart")}</p>
        <Link to="/market" className="btn btn-primary">
          {t("explore")}
        </Link>
      </div>
    );
  }

  return (
    <>
      <h1>{t("cart")}</h1>
      <ul className="grid gap-3">
        {priced.map(({ product, productId, qty, totalCents, unitCents, ok }) => {
          const upcoming = product && nextTier(product.tiers, qty);
          return (
            <li key={productId} className="panel flex flex-wrap items-center gap-3 p-4">
              <div className="min-w-48 flex-1">
                {product ? (
                  <>
                    <Link
                      to="/product/$id"
                      params={{ id: String(productId) }}
                      className="font-semibold"
                    >
                      {l(product.name)}
                    </Link>
                    <p className="text-sm text-muted-foreground">
                      {money(unitCents)} / {product.unit}
                      {upcoming &&
                        ` · ${t("nextTier")} ${upcoming.minQty}: ${money(upcoming.priceCents)}`}
                    </p>
                    {!ok && <StockLabel product={{ ...product, stock: 0 }} />}
                    {!ok && (
                      <span className="text-xs text-destructive">
                        {" "}
                        ({product.stock} {product.unit})
                      </span>
                    )}
                  </>
                ) : (
                  <p className="text-destructive">{t("unavailable")}</p>
                )}
              </div>
              {product && (
                <QtyInput
                  product={product}
                  value={qty}
                  onChange={(next) => cart.update(productId, next)}
                />
              )}
              <strong className="min-w-24 text-end">{money(totalCents)}</strong>
              <button
                className="btn !px-3"
                aria-label={t("remove")}
                onClick={() => cart.remove(productId)}
              >
                <Trash2 className="size-4" />
              </button>
            </li>
          );
        })}
      </ul>
      <div className="panel flex flex-wrap items-center justify-between gap-3 p-4">
        <p className="text-lg">
          {t("subtotal")}: <strong>{money(subtotalCents)}</strong>
        </p>
        {priced.every((line) => line.ok) && (
          <Link to="/checkout" className="btn btn-primary">
            {t("checkout")}
          </Link>
        )}
      </div>
    </>
  );
}
