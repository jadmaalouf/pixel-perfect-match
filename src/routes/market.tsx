import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { z } from "zod";

import { ProductGrid } from "@/components/warche/ProductCard";
import { normalizeSearch } from "@/lib/pricing";
import { useFavorites, useI18n, useStore } from "@/lib/store";

// Filters live in the URL so they survive visiting a product and coming back.
const searchSchema = z.object({
  q: z.string().optional(),
  category: z.number().optional(),
  stock: z.boolean().optional(),
  saved: z.boolean().optional(),
  sort: z.enum(["low", "high"]).optional(),
});

export const Route = createFileRoute("/market")({
  validateSearch: (search) => searchSchema.parse(search),
  component: Market,
});

function Market() {
  const { t, l } = useI18n();
  const { categories, products } = useStore();
  const [favorites] = useFavorites();
  const search = Route.useSearch();
  const navigate = useNavigate({ from: "/market" });
  const set = (patch: Partial<Record<keyof z.infer<typeof searchSchema>, unknown>>) =>
    navigate({
      search: (prev) => {
        const next = Object.entries({ ...prev, ...patch }).filter(
          ([, v]) => v !== undefined && v !== "" && v !== false,
        );
        return Object.fromEntries(next) as z.infer<typeof searchSchema>;
      },
      replace: true,
    });

  const terms = normalizeSearch(search.q ?? "")
    .split(/\s+/)
    .filter(Boolean);
  const results = products.filter((p) => {
    if (search.category && p.categoryId !== search.category) return false;
    if (search.stock && (p.toOrder || p.stock < p.minQty)) return false;
    if (search.saved && !favorites.includes(p.id)) return false;
    const category = categories.find((c) => c.id === p.categoryId);
    const haystack = normalizeSearch(
      [
        p.sku,
        p.brand,
        ...Object.values(p.name),
        ...Object.values(category?.name ?? {}),
        ...p.specs.map((s) => s.value),
      ].join(" "),
    );
    return terms.every((term) => haystack.includes(term));
  });
  // Unit prices are only comparable within one unit, so price sorting groups by unit.
  if (search.sort) {
    const direction = search.sort === "low" ? 1 : -1;
    results.sort(
      (a, b) => a.unit.localeCompare(b.unit) || direction * (a.priceCents - b.priceCents),
    );
  }

  return (
    <>
      <h1>{t("market")}</h1>
      <input
        type="search"
        className="input"
        placeholder={t("search")}
        aria-label={t("search")}
        value={search.q ?? ""}
        onChange={(e) => set({ q: e.target.value })}
      />
      <div className="flex gap-2 overflow-x-auto py-1">
        <button
          className="chip"
          aria-pressed={!search.category}
          onClick={() => set({ category: undefined })}
        >
          {t("all")}
        </button>
        {categories.map((c) => (
          <button
            key={c.id}
            className="chip"
            aria-pressed={search.category === c.id}
            onClick={() => set({ category: c.id })}
          >
            {l(c.name)}
          </button>
        ))}
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <button
          className="chip"
          aria-pressed={!!search.stock}
          onClick={() => set({ stock: !search.stock })}
        >
          {t("inStockOnly")}
        </button>
        <button
          className="chip"
          aria-pressed={!!search.saved}
          onClick={() => set({ saved: !search.saved })}
        >
          {t("savedOnly")}
        </button>
        <select
          className="input !w-auto"
          aria-label="Sort"
          value={search.sort ?? ""}
          onChange={(e) => set({ sort: e.target.value })}
        >
          <option value="">{t("sortNewest")}</option>
          <option value="low">{t("sortLow")}</option>
          <option value="high">{t("sortHigh")}</option>
        </select>
        <span className="ms-auto text-sm text-muted-foreground" role="status">
          {results.length} {t("results")}
        </span>
      </div>
      {results.length ? (
        <ProductGrid products={results} />
      ) : (
        <div className="panel grid justify-items-center gap-3 p-10 text-center">
          <p>{t("noResults")}</p>
          <button className="btn" onClick={() => navigate({ search: {} })}>
            {t("reset")}
          </button>
        </div>
      )}
    </>
  );
}
