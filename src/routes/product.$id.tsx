import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";

import { AddToProject } from "@/components/warche/AddToProject";
import {
  canBuy,
  CompareButton,
  FavoriteButton,
  ProductImage,
  StockLabel,
} from "@/components/warche/ProductCard";
import { QtyInput } from "@/components/warche/QtyInput";
import { lineTotalCents, nextTier, unitPriceCents } from "@/lib/pricing";
import { useCart, useI18n, useStore } from "@/lib/store";
import type { Product } from "@/lib/types";

export const Route = createFileRoute("/product/$id")({ component: ProductPage });

function ProductPage() {
  const { id } = Route.useParams();
  const { products } = useStore();
  const { t } = useI18n();
  const product = products.find((p) => p.id === Number(id));
  return product ? <Details key={product.id} product={product} /> : <h1>{t("notFound")}</h1>;
}

function Details({ product }: { product: Product }) {
  const { t, l, money } = useI18n();
  const cart = useCart();
  const navigate = useNavigate();
  const [qty, setQty] = useState(product.minQty);
  const [image, setImage] = useState(0);
  const unitCents = unitPriceCents(product.priceCents, product.tiers, qty);
  const upcoming = nextTier(product.tiers, qty);
  const tooMany = !product.toOrder && qty > product.stock;

  function add() {
    cart.add(product, qty);
    toast.success(t("added"));
  }

  return (
    <div className="grid gap-6 md:grid-cols-2">
      <div className="grid content-start gap-2">
        <ProductImage product={{ ...product, images: product.images.slice(image) }} />
        {product.images.length > 1 && (
          <div className="flex gap-2 overflow-x-auto">
            {product.images.map((src, i) => (
              <button
                key={src}
                onClick={() => setImage(i)}
                aria-pressed={image === i}
                className="size-16 shrink-0 overflow-hidden rounded-lg border-2 border-transparent aria-pressed:border-primary"
              >
                <img
                  src={src}
                  alt={`${l(product.name)} ${i + 1}`}
                  className="size-full object-cover"
                />
              </button>
            ))}
          </div>
        )}
      </div>

      <div className="grid content-start gap-4">
        <div className="grid gap-1">
          <p className="text-sm text-muted-foreground">
            {product.brand} · {product.sku}
          </p>
          <h1>{l(product.name)}</h1>
          <StockLabel product={product} />
          <p className="text-muted-foreground">{l(product.description)}</p>
        </div>

        <div className="panel grid gap-3 p-4">
          <p className="text-2xl font-bold text-accent-text">
            {money(unitCents)}{" "}
            <span className="text-sm font-normal text-muted-foreground">/ {product.unit}</span>
          </p>
          <QtyInput product={product} value={qty} onChange={setQty} />
          <p className="text-sm text-muted-foreground">
            {t("minimum")}: {product.minQty} {product.unit}
            {upcoming && ` · ${t("nextTier")} ${upcoming.minQty}: ${money(upcoming.priceCents)}`}
          </p>
          <p className="flex justify-between text-lg font-semibold">
            <span>{t("total")}</span>
            <span>{money(lineTotalCents(unitCents, qty))}</span>
          </p>
          {tooMany && canBuy(product) && (
            <p className="text-sm text-destructive">
              {t("inStock")}: {product.stock} {product.unit}
            </p>
          )}
          <div className="grid grid-cols-2 gap-2">
            <button
              className="btn btn-primary"
              disabled={!canBuy(product) || tooMany}
              onClick={add}
            >
              {t("add")}
            </button>
            <button
              className="btn"
              disabled={!canBuy(product) || tooMany}
              onClick={() => {
                add();
                navigate({ to: "/checkout" });
              }}
            >
              {t("buyNow")}
            </button>
          </div>
          <div className="flex flex-wrap gap-2">
            <FavoriteButton id={product.id} />
            <CompareButton id={product.id} />
            <AddToProject productId={product.id} qty={qty} />
          </div>
        </div>

        {product.tiers.length > 0 && (
          <Table
            title={t("tiers")}
            rows={[
              { minQty: product.minQty, priceCents: product.priceCents },
              ...product.tiers,
            ].map((tier) => [`${tier.minQty}+ ${product.unit}`, money(tier.priceCents)])}
          />
        )}
        {product.specs.length > 0 && (
          <Table title={t("specs")} rows={product.specs.map((s) => [s.label, s.value])} />
        )}
      </div>
    </div>
  );
}

function Table({ title, rows }: { title: string; rows: string[][] }) {
  return (
    <details open className="panel p-4">
      <summary className="cursor-pointer font-semibold">{title}</summary>
      <dl className="mt-2 divide-y divide-border text-sm">
        {rows.map(([label, value], i) => (
          <div key={i} className="flex justify-between gap-4 py-2">
            <dt className="text-muted-foreground">{label}</dt>
            <dd>{value}</dd>
          </div>
        ))}
      </dl>
    </details>
  );
}
