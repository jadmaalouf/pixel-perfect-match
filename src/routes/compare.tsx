import { createFileRoute, Link } from "@tanstack/react-router";

import { StockLabel } from "@/components/warche/ProductCard";
import { useCompare, useI18n, useStore } from "@/lib/store";

export const Route = createFileRoute("/compare")({ component: Compare });

function Compare() {
  const { t, l, money } = useI18n();
  const { products } = useStore();
  const [ids, setIds] = useCompare();
  const selected = products.filter((p) => ids.includes(p.id));
  const specLabels = [...new Set(selected.flatMap((p) => p.specs.map((s) => s.label)))];

  if (!selected.length) {
    return (
      <div className="panel grid justify-items-center gap-3 p-10 text-center">
        <p>{t("compareEmpty")}</p>
        <Link to="/market" className="btn btn-primary">
          {t("explore")}
        </Link>
      </div>
    );
  }

  const rows: [string, (p: (typeof selected)[number]) => React.ReactNode][] = [
    [t("price"), (p) => money(p.priceCents)],
    [t("unit"), (p) => p.unit],
    [t("minimum"), (p) => p.minQty],
    [t("brand"), (p) => p.brand],
    [t("stock"), (p) => <StockLabel product={p} />],
    ...specLabels.map((label): (typeof rows)[number] => [
      label,
      (p) => p.specs.find((s) => s.label === label)?.value ?? "—",
    ]),
  ];

  return (
    <>
      <h1>{t("compare")}</h1>
      <div className="panel overflow-x-auto">
        <table className="w-full min-w-max text-sm">
          <thead>
            <tr>
              <th />
              {selected.map((p) => (
                <th key={p.id} className="max-w-48 p-3 text-start align-top">
                  <Link to="/product/$id" params={{ id: String(p.id) }}>
                    {l(p.name)}
                  </Link>
                  <button
                    className="mt-1 block text-xs font-normal text-destructive"
                    onClick={() => setIds(ids.filter((i) => i !== p.id))}
                  >
                    {t("remove")}
                  </button>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map(([label, cell]) => (
              <tr key={label} className="border-t border-border">
                <th className="p-3 text-start font-normal text-muted-foreground">{label}</th>
                {selected.map((p) => (
                  <td key={p.id} className="p-3">
                    {cell(p)}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
