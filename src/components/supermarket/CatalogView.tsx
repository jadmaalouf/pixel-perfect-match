import { useMemo, useState } from "react";
import { CATEGORIES } from "@/data/supermarket/catalog";
import { PRODUCTS, type Product } from "@/game/products";
import { cartSubtotal, cartUnits, qtyInCart, type CartLine } from "@/game/session";
import { ProductThumb } from "./ProductThumb";
import { Button, Chip, Money } from "./ui";

type Props = {
  cart: CartLine[];
  listLabel: string;
  onAdd: (productId: string) => void;
  onSetQty: (productId: string, qty: number) => void;
  onOpenCart: () => void;
  onEnterStore: () => void;
  onOpenList: () => void;
  onCheckout: () => void;
  onOpenSettings: () => void;
  onExit: () => void;
};

function ProductCard({
  product,
  qty,
  onAdd,
  onSetQty,
}: {
  product: Product;
  qty: number;
  onAdd: (productId: string) => void;
  onSetQty: (productId: string, qty: number) => void;
}) {
  return (
    <li className="flex flex-col rounded-xl border border-[#14150f]/10 bg-white p-3">
      <div className="flex gap-3">
        <ProductThumb product={product} className="h-16 w-16 shrink-0 border border-[#14150f]/5" />
        <div className="min-w-0 flex-1">
          <p className="text-[13px] font-medium leading-snug text-[#14150f]">{product.name}</p>
          <p className="mt-0.5 text-[11px] text-[#14150f]/45">
            {product.id}
            {product.packNote ? ` · ${product.packNote}` : ""}
          </p>
          <p className="mt-1 text-[13px] font-semibold text-[#14150f]">
            <Money cents={product.demoPriceCents} />
          </p>
        </div>
      </div>
      <div className="mt-2.5 flex items-center justify-between">
        <span className="text-[10.5px] uppercase tracking-[0.06em] text-[#14150f]/35">
          Proxy 3D model
        </span>
        {qty === 0 ? (
          <Button variant="secondary" size="sm" onClick={() => onAdd(product.id)}>
            Add
          </Button>
        ) : (
          <div className="flex items-center rounded-lg border border-[#14150f]/15">
            <button
              type="button"
              aria-label={`Decrease ${product.name}`}
              className="px-2 py-1 text-[14px] leading-none text-[#14150f]/70"
              onClick={() => onSetQty(product.id, qty - 1)}
            >
              −
            </button>
            <span className="min-w-6 text-center text-[12.5px] font-medium tabular-nums">
              {qty}
            </span>
            <button
              type="button"
              aria-label={`Increase ${product.name}`}
              className="px-2 py-1 text-[14px] leading-none text-[#14150f]/70 disabled:opacity-30"
              onClick={() => onSetQty(product.id, qty + 1)}
              disabled={qty >= product.shelfStock}
            >
              +
            </button>
          </div>
        )}
      </div>
    </li>
  );
}

export function CatalogView({
  cart,
  listLabel,
  onAdd,
  onSetQty,
  onOpenCart,
  onEnterStore,
  onOpenList,
  onCheckout,
  onOpenSettings,
  onExit,
}: Props) {
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState<string>("All");

  const filtered = useMemo(() => {
    const term = query.trim().toLowerCase();
    return PRODUCTS.filter((product) => {
      if (category !== "All" && product.category !== category) return false;
      if (!term) return true;
      return (
        product.name.toLowerCase().includes(term) ||
        product.id.toLowerCase().includes(term) ||
        product.category.toLowerCase().includes(term) ||
        product.template.toLowerCase().includes(term)
      );
    });
  }, [query, category]);

  const grouped = useMemo(() => {
    const map = new Map<string, Product[]>();
    for (const product of filtered) {
      const bucket = map.get(product.category) ?? [];
      bucket.push(product);
      map.set(product.category, bucket);
    }
    return Array.from(map.entries());
  }, [filtered]);

  const units = cartUnits(cart);

  return (
    <div className="min-h-screen bg-[#f4f3ee] text-[#14150f]">
      <header className="sticky top-0 z-20 border-b border-[#14150f]/10 bg-[#f4f3ee]/95 backdrop-blur">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center gap-2 px-4 py-3">
          <button
            type="button"
            onClick={onExit}
            className="mr-1 flex items-center gap-2 text-[12.5px] font-semibold tracking-[-0.01em]"
          >
            <span className="grid h-7 w-7 place-items-center rounded-lg bg-[#14150f] text-[13px] font-bold text-[#c8f135]">
              L
            </span>
            Product catalog
          </button>
          <div className="ml-auto flex flex-wrap items-center gap-1.5">
            <Button variant="primary" size="sm" onClick={onEnterStore}>
              Enter 3D store
            </Button>
            <Button variant="secondary" size="sm" onClick={onOpenList}>
              {listLabel}
            </Button>
            <Button variant="secondary" size="sm" onClick={onOpenSettings}>
              Settings
            </Button>
            <button
              type="button"
              onClick={onOpenCart}
              className="inline-flex items-center gap-2 rounded-lg bg-[#14150f] px-3 py-1.5 text-[13px] font-medium text-[#f7f7f2]"
            >
              Cart
              <span className="rounded-full bg-[#c8f135] px-1.5 text-[11px] font-semibold text-[#14150f]">
                {units}
              </span>
            </button>
          </div>
        </div>
        <div className="mx-auto flex max-w-5xl flex-wrap items-center gap-2 px-4 pb-3">
          <input
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search products, categories or pack sizes"
            aria-label="Search products"
            className="min-w-0 flex-1 rounded-lg border border-[#14150f]/15 bg-white px-3 py-2 text-[13px] outline-none placeholder:text-[#14150f]/35 focus:border-[#14150f]/45"
          />
          <div className="flex flex-wrap gap-1.5">
            <Chip active={category === "All"} onClick={() => setCategory("All")}>
              All
            </Chip>
            {CATEGORIES.map((item) => (
              <Chip key={item} active={category === item} onClick={() => setCategory(item)}>
                {item}
              </Chip>
            ))}
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-4 py-5">
        <div className="mb-4 flex flex-wrap items-end justify-between gap-2">
          <div>
            <h1 className="text-[19px] font-semibold tracking-[-0.02em]">
              Same store, catalog view
            </h1>
            <p className="mt-0.5 max-w-[60ch] text-[12.5px] leading-relaxed text-[#14150f]/55">
              The same 50 products and the same cart as the 3D aisle — this view is the honest
              fallback when a device cannot render the store.
            </p>
          </div>
          <div className="text-right">
            <p className="text-[11px] uppercase tracking-[0.08em] text-[#14150f]/40">
              Cart subtotal
            </p>
            <p className="text-[15px] font-semibold">
              <Money cents={cartSubtotal(cart)} />
            </p>
            <Button
              variant="primary"
              size="sm"
              className="mt-1"
              onClick={onCheckout}
              disabled={units === 0}
            >
              Checkout
            </Button>
          </div>
        </div>

        {grouped.map(([group, products]) => (
          <section key={group} className="mb-6">
            <h2 className="mb-2 flex items-center gap-2 text-[12px] font-semibold uppercase tracking-[0.1em] text-[#14150f]/45">
              {group}
              <span className="rounded-full bg-[#14150f]/8 px-1.5 text-[10.5px] font-medium tracking-normal text-[#14150f]/50">
                {products.length}
              </span>
            </h2>
            <ul className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
              {products.map((product) => (
                <ProductCard
                  key={product.id}
                  product={product}
                  qty={qtyInCart(cart, product.id)}
                  onAdd={onAdd}
                  onSetQty={onSetQty}
                />
              ))}
            </ul>
          </section>
        ))}

        {grouped.length === 0 ? (
          <p className="py-12 text-center text-[13.5px] text-[#14150f]/50">
            No products match that search.
          </p>
        ) : null}

        <p className="mt-6 border-t border-[#14150f]/10 pt-4 text-[11.5px] leading-relaxed text-[#14150f]/45">
          Thumbnails are the supplied online photo references and may fail to load; the neutral
          swatch is the permanent fallback. Every product in the store is an original proxy mesh,
          not a branded replica, and demo prices are fictional.
        </p>
      </main>
    </div>
  );
}
