import { Link } from "@tanstack/react-router";

import { usd, type AdminData } from "./shared";

export function Overview({ data }: { data: AdminData }) {
  const { orders, products, quotes, customers, audit } = data;
  const delivered = orders.filter((o) => o.status === "delivered");
  const open = orders.filter((o) => !["delivered", "cancelled"].includes(o.status));
  const sum = (list: typeof orders) => list.reduce((total, o) => total + o.totalCents, 0);
  const low = products.filter(
    (p) => p.status === "published" && !p.toOrder && p.stock <= p.minQty * 10,
  );

  const cards: [string, string | number, "orders" | "quotes" | "catalog" | "overview"][] = [
    ["Delivered sales (all time, incl. delivery)", usd(sum(delivered)), "orders"],
    ["Open order value", usd(sum(open)), "orders"],
    ["Open orders", open.length, "orders"],
    ["Awaiting review", orders.filter((o) => o.status === "pending_review").length, "orders"],
    ["Cancellation requests", orders.filter((o) => o.cancelRequested).length, "orders"],
    ["Quotes to answer", quotes.filter((q) => q.status === "pending").length, "quotes"],
    ["Published products", products.filter((p) => p.status === "published").length, "catalog"],
    ["Customers", customers.length, "overview"],
  ];

  return (
    <>
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {cards.map(([label, value, tab]) => (
          <Link key={label} to="/admin" search={{ tab }} className="panel lift p-4">
            <p className="text-sm text-muted-foreground">{label}</p>
            <p className="font-display text-2xl font-bold">{value}</p>
          </Link>
        ))}
      </div>
      <List
        title="Low stock"
        empty="No low-stock products."
        rows={low.map((p) => [p.name.en, `${p.stock} ${p.unit}`])}
      />
      <List
        title="Customers"
        empty="No customers yet."
        rows={customers.map((c) => [`${c.name} · ${c.email}`, `${c.orders} orders`])}
      />
      <List
        title="Recent activity"
        empty="No activity yet."
        rows={audit.map((a) => [`${a.action} — ${a.detail}`, new Date(a.at).toLocaleString()])}
      />
    </>
  );
}

function List({ title, empty, rows }: { title: string; empty: string; rows: string[][] }) {
  return (
    <section className="panel p-4">
      <h2>{title}</h2>
      {!rows.length && <p className="mt-2 text-sm text-muted-foreground">{empty}</p>}
      {rows.map(([left, right], i) => (
        <p key={i} className="mt-2 flex justify-between gap-3 border-t border-border pt-2 text-sm">
          <span className="min-w-0 break-words">{left}</span>
          <span className="shrink-0 text-muted-foreground">{right}</span>
        </p>
      ))}
    </section>
  );
}
