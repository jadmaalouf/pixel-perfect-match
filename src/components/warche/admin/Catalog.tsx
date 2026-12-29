import { useState } from "react";

import type { AdminProduct } from "@/lib/types";

import { ProductEditor } from "./ProductEditor";
import { usd, type AdminData } from "./shared";

export function Catalog({ data }: { data: AdminData }) {
  const [editing, setEditing] = useState<AdminProduct | "new" | null>(null);
  const [query, setQuery] = useState("");

  if (editing) {
    return (
      <ProductEditor
        product={editing === "new" ? null : editing}
        categories={data.categories}
        onClose={() => setEditing(null)}
      />
    );
  }

  const shown = data.products.filter((p) =>
    `${p.name.en} ${p.sku}`.toLowerCase().includes(query.toLowerCase()),
  );

  return (
    <>
      <div className="flex gap-2">
        <input
          className="input"
          placeholder="Search name or SKU"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
        <button className="btn btn-primary shrink-0" onClick={() => setEditing("new")}>
          Add product
        </button>
      </div>
      {!shown.length && <p className="panel p-6">No products.</p>}
      {shown.map((p) => (
        <button
          key={p.id}
          onClick={() => setEditing(p)}
          className="panel lift flex w-full flex-wrap justify-between gap-2 p-4 text-start text-sm"
        >
          <span>
            <strong>{p.name.en}</strong>
            <span className="block text-muted-foreground">
              {p.sku} · {p.status}
              {p.demo && " · demo"}
            </span>
          </span>
          <span className="text-end">
            {usd(p.priceCents)} / {p.unit}
            <span className="block text-muted-foreground">
              {p.toOrder ? "to order" : `${p.stock} in stock`}
              {p.costCents !== null && ` · margin ${usd(p.priceCents - p.costCents)}`}
            </span>
          </span>
        </button>
      ))}
    </>
  );
}
