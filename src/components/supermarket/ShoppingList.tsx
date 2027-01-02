import { useMemo, useState } from "react";
import { CATEGORIES } from "@/data/supermarket/catalog";
import { PRODUCTS, getProduct } from "@/game/products";
import { LIST_PRESETS, listProgress, type CartLine, type ListLine } from "@/game/session";
import { Button, Chip, Money, Sheet } from "./ui";

export function ListViewer({
  list,
  cart,
  onClose,
  onEdit,
  onRemove,
}: {
  list: ListLine[];
  cart: CartLine[];
  onClose: () => void;
  onEdit: () => void;
  onRemove: () => void;
}) {
  const progress = listProgress(list, cart);
  const done = progress.filter((line) => line.done).length;

  return (
    <Sheet
      title="Practice shopping list"
      subtitle={`${done} of ${progress.length} lines complete · practice only, no goals`}
      onClose={onClose}
      footer={
        <div className="flex flex-wrap items-center gap-2">
          <Button variant="secondary" size="sm" onClick={onEdit}>
            Edit list
          </Button>
          <Button variant="ghost" size="sm" onClick={onRemove}>
            Remove list
          </Button>
          <Button variant="primary" size="sm" className="ml-auto" onClick={onClose}>
            Back to shopping
          </Button>
        </div>
      }
    >
      <ul className="divide-y divide-[#14150f]/8">
        {progress.map((line) => (
          <li key={line.productId} className="flex items-center gap-3 py-2.5">
            <span
              aria-hidden="true"
              className={`grid h-5 w-5 shrink-0 place-items-center rounded border text-[11px] font-bold ${
                line.done
                  ? "border-[#4f7d31] bg-[#4f7d31] text-white"
                  : "border-[#14150f]/25 bg-white text-transparent"
              }`}
            >
              ✓
            </span>
            <div className="min-w-0 flex-1">
              <p
                className={`truncate text-[13.5px] ${line.done ? "text-[#14150f]/45 line-through" : "text-[#14150f]"}`}
              >
                {line.product.name}
              </p>
              <p className="text-[11.5px] text-[#14150f]/45">
                {line.product.id} · <Money cents={line.product.demoPriceCents} /> ·{" "}
                {line.product.category}
              </p>
            </div>
            <span className="shrink-0 text-[12px] font-medium tabular-nums text-[#14150f]/70">
              {line.have}/{line.want}
            </span>
          </li>
        ))}
      </ul>
      <p className="mt-3 text-[11.5px] leading-relaxed text-[#14150f]/45">
        Checkmarks follow your cart. Adding items that are not on the list is fine.
      </p>
    </Sheet>
  );
}

export function ListPicker({
  list,
  onClose,
  onApply,
}: {
  list: ListLine[] | null;
  onClose: () => void;
  onApply: (list: ListLine[] | null) => void;
}) {
  const [draft, setDraft] = useState<ListLine[]>(list ?? []);
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState<string>("All");

  const qtyOf = (productId: string) => draft.find((line) => line.productId === productId)?.qty ?? 0;

  const setQty = (productId: string, qty: number) => {
    const product = getProduct(productId);
    const limit = Math.min(product?.shelfStock ?? 0, 9);
    const next = Math.max(0, Math.min(qty, limit));
    setDraft((current) => {
      const without = current.filter((line) => line.productId !== productId);
      return next === 0 ? without : [...without, { productId, qty: next }];
    });
  };

  const filtered = useMemo(() => {
    const term = query.trim().toLowerCase();
    return PRODUCTS.filter((product) => {
      if (category !== "All" && product.category !== category) return false;
      if (!term) return true;
      return (
        product.name.toLowerCase().includes(term) ||
        product.id.toLowerCase().includes(term) ||
        product.category.toLowerCase().includes(term)
      );
    });
  }, [query, category]);

  return (
    <Sheet
      title="Shopping list"
      subtitle="Optional practice checklist — pick a ready-made example or your own items"
      onClose={onClose}
      wide
      footer={
        <div className="flex flex-wrap items-center gap-2">
          <Button variant="ghost" size="sm" onClick={() => setDraft([])}>
            Clear draft
          </Button>
          <span className="text-[11.5px] text-[#14150f]/50">
            {draft.reduce((total, line) => total + line.qty, 0)} item
            {draft.reduce((total, line) => total + line.qty, 0) === 1 ? "" : "s"} selected
          </span>
          <div className="ml-auto flex items-center gap-2">
            <Button variant="secondary" size="sm" onClick={() => onApply(null)}>
              No list
            </Button>
            <Button
              variant="primary"
              size="sm"
              onClick={() => onApply(draft.length ? draft : null)}
            >
              Use this list
            </Button>
          </div>
        </div>
      }
    >
      <div className="mb-4">
        <p className="mb-2 text-[11px] font-semibold uppercase tracking-[0.1em] text-[#14150f]/45">
          Example lists
        </p>
        <div className="flex flex-wrap gap-2">
          {LIST_PRESETS.map((preset) => (
            <button
              key={preset.id}
              type="button"
              onClick={() => setDraft(preset.items.map((item) => ({ ...item })))}
              className="rounded-xl border border-[#14150f]/15 bg-white px-3 py-2 text-left transition-colors hover:border-[#14150f]/40"
            >
              <span className="block text-[12.5px] font-medium text-[#14150f]">{preset.label}</span>
              <span className="mt-0.5 block text-[11px] text-[#14150f]/50">{preset.note}</span>
            </button>
          ))}
        </div>
      </div>

      <div className="mb-3 flex flex-wrap items-center gap-2">
        <input
          type="search"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Search 50 products"
          aria-label="Search products"
          className="min-w-0 flex-1 rounded-lg border border-[#14150f]/15 bg-white px-3 py-2 text-[13px] outline-none placeholder:text-[#14150f]/35 focus:border-[#14150f]/45"
        />
      </div>

      <div className="mb-3 flex flex-wrap gap-1.5">
        <Chip active={category === "All"} onClick={() => setCategory("All")}>
          All
        </Chip>
        {CATEGORIES.map((item) => (
          <Chip key={item} active={category === item} onClick={() => setCategory(item)}>
            {item}
          </Chip>
        ))}
      </div>

      <ul className="divide-y divide-[#14150f]/8">
        {filtered.map((product) => {
          const qty = qtyOf(product.id);
          return (
            <li key={product.id} className="flex items-center gap-3 py-2">
              <div className="min-w-0 flex-1">
                <p className="truncate text-[13px] text-[#14150f]">{product.name}</p>
                <p className="text-[11px] text-[#14150f]/45">
                  {product.id} · {product.category}
                </p>
              </div>
              <div className="flex items-center rounded-lg border border-[#14150f]/15 bg-white">
                <button
                  type="button"
                  aria-label={`Remove ${product.name} from list`}
                  className="px-2 py-1 text-[14px] leading-none text-[#14150f]/70 disabled:opacity-30"
                  onClick={() => setQty(product.id, qty - 1)}
                  disabled={qty === 0}
                >
                  −
                </button>
                <span className="min-w-6 text-center text-[12.5px] font-medium tabular-nums">
                  {qty}
                </span>
                <button
                  type="button"
                  aria-label={`Add ${product.name} to list`}
                  className="px-2 py-1 text-[14px] leading-none text-[#14150f]/70 disabled:opacity-30"
                  onClick={() => setQty(product.id, qty + 1)}
                  disabled={qty >= Math.min(product.shelfStock, 9)}
                >
                  +
                </button>
              </div>
            </li>
          );
        })}
      </ul>
      {filtered.length === 0 ? (
        <p className="py-6 text-center text-[13px] text-[#14150f]/50">
          No products match that search.
        </p>
      ) : null}
    </Sheet>
  );
}
