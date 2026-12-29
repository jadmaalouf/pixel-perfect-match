import { Link } from "@tanstack/react-router";
import { Heart, Package, Scale, ShoppingCart } from "lucide-react";
import { toast } from "sonner";

import { useCart, useCompare, useFavorites, useI18n } from "@/lib/store";
import type { Product } from "@/lib/types";

export function ProductImage({
  product,
  className = "",
}: {
  product: Product;
  className?: string;
}) {
  const { l, t } = useI18n();
  return (
    <div
      className={`relative grid aspect-[4/3] place-items-center overflow-hidden rounded-xl bg-raised ${className}`}
    >
      {product.images[0] ? (
        <img
          src={product.images[0]}
          alt={l(product.name)}
          loading="lazy"
          className="size-full object-cover"
        />
      ) : (
        <Package className="size-12 text-muted-foreground" aria-hidden />
      )}
      {product.demo && (
        <span className="absolute start-2 top-2 rounded-md bg-black/70 px-2 py-0.5 text-xs text-white">
          {t("demo")}
        </span>
      )}
    </div>
  );
}

export function StockLabel({ product }: { product: Product }) {
  const { t } = useI18n();
  if (product.toOrder) return <span className="text-xs text-accent-text">◷ {t("toOrder")}</span>;
  return product.stock >= product.minQty ? (
    <span className="text-xs text-success">● {t("inStock")}</span>
  ) : (
    <span className="text-xs text-destructive">○ {t("outOfStock")}</span>
  );
}

export const canBuy = (p: Product) => p.toOrder || p.stock >= p.minQty;

export function FavoriteButton({ id }: { id: number }) {
  const { t } = useI18n();
  const [favorites, setFavorites] = useFavorites();
  const saved = favorites.includes(id);
  return (
    <button
      type="button"
      className="btn !px-3"
      aria-pressed={saved}
      aria-label={t("save")}
      onClick={() => setFavorites(saved ? favorites.filter((f) => f !== id) : [...favorites, id])}
    >
      <Heart className={`size-4 ${saved ? "fill-primary text-primary" : ""}`} />
    </button>
  );
}

export function CompareButton({ id }: { id: number }) {
  const { t } = useI18n();
  const [ids, setIds] = useCompare();
  const selected = ids.includes(id);
  return (
    <button
      type="button"
      className="btn !px-3"
      aria-pressed={selected}
      aria-label={t("compare")}
      onClick={() => {
        if (selected) setIds(ids.filter((i) => i !== id));
        else if (ids.length >= 4) toast.error(t("compareLimit"));
        else setIds([...ids, id]);
      }}
    >
      <Scale className={`size-4 ${selected ? "text-primary" : ""}`} />
    </button>
  );
}

export function ProductCard({ product }: { product: Product }) {
  const { t, l, money } = useI18n();
  const cart = useCart();
  return (
    <article className="panel lift flex flex-col gap-2 p-3">
      <Link to="/product/$id" params={{ id: String(product.id) }} className="grid gap-2">
        <ProductImage product={product} />
        <h3 className="line-clamp-2 min-h-10 text-sm font-semibold">{l(product.name)}</h3>
      </Link>
      <StockLabel product={product} />
      <p className="text-lg font-bold text-accent-text">
        {money(product.priceCents)}{" "}
        <span className="text-xs font-normal text-muted-foreground">/ {product.unit}</span>
      </p>
      <p className="min-h-4 text-xs text-muted-foreground">
        {product.tiers[0] &&
          `${money(product.tiers[0].priceCents)} · ${product.tiers[0].minQty}+ ${product.unit}`}
      </p>
      <div className="mt-auto flex gap-1">
        <button
          type="button"
          className="btn btn-primary flex-1 !px-2"
          disabled={!canBuy(product)}
          aria-label={t("add")}
          onClick={() => {
            cart.add(product, product.minQty);
            toast.success(t("added"));
          }}
        >
          <ShoppingCart className="size-4" />
        </button>
        <FavoriteButton id={product.id} />
        <CompareButton id={product.id} />
      </div>
    </article>
  );
}

export function ProductGrid({ products }: { products: Product[] }) {
  return (
    <div className="grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-4">
      {products.map((p) => (
        <ProductCard key={p.id} product={p} />
      ))}
    </div>
  );
}
