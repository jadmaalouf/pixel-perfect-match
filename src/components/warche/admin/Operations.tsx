import { useState, type FormEvent } from "react";

import { offerQuote, setOrderStatus } from "@/lib/api/admin";
import { ORDER_FLOW } from "@/lib/types";

import { toCents, usd, useAction, type AdminData } from "./shared";

const label = (status: string) => status.replaceAll("_", " ");

export function Orders({ data }: { data: AdminData }) {
  const act = useAction();
  const [notes, setNotes] = useState<Record<number, string>>({});
  if (!data.orders.length) return <p className="panel p-6">No orders yet.</p>;
  return (
    <>
      {data.orders.map((o) => (
        <section key={o.id} className="panel grid gap-2 p-4 text-sm">
          <div className="flex flex-wrap justify-between gap-2">
            <h2>
              {o.ref} · <span className="capitalize text-accent-text">{label(o.status)}</span>
            </h2>
            <strong>{usd(o.totalCents)} · COD</strong>
          </div>
          {o.cancelRequested && <p className="text-destructive">⚠ Customer asked to cancel.</p>}
          <p className="text-muted-foreground">
            {o.customer} · {o.address.contact} · {o.address.phone}
            <br />
            {o.zone} — {o.address.details} {o.address.notes}
          </p>
          {o.lines.map((l) => (
            <p key={l.productId}>
              {l.qty} {l.unit} × {l.name.en} ({l.sku}) = {usd(l.totalCents)}
            </p>
          ))}
          <div className="flex flex-wrap gap-2">
            {!!ORDER_FLOW[o.status]?.length && (
              <input
                className="input !w-auto flex-1"
                placeholder="Note for the customer (optional)"
                aria-label={`Note for ${o.ref}`}
                value={notes[o.id] ?? ""}
                onChange={(e) => setNotes({ ...notes, [o.id]: e.target.value })}
              />
            )}
            {ORDER_FLOW[o.status]?.map((next) => (
              <button
                key={next}
                className={`btn capitalize ${next === "cancelled" ? "!text-destructive" : "btn-primary"}`}
                onClick={async () => {
                  const note = notes[o.id] ?? "";
                  if (
                    await act(() => setOrderStatus({ data: { orderId: o.id, status: next, note } }))
                  ) {
                    setNotes({ ...notes, [o.id]: "" });
                  }
                }}
              >
                {label(next)}
              </button>
            ))}
          </div>
        </section>
      ))}
    </>
  );
}

export function Quotes({ data }: { data: AdminData }) {
  const act = useAction();
  if (!data.quotes.length) return <p className="panel p-6">No quotation requests yet.</p>;

  function submit(quoteId: number) {
    return (event: FormEvent<HTMLFormElement>) => {
      event.preventDefault();
      const form = new FormData(event.currentTarget);
      void act(
        () =>
          offerQuote({
            data: {
              quoteId,
              offerCents: toCents(form.get("price")),
              reply: String(form.get("reply")),
              validUntil: String(form.get("until")),
            },
          }),
        "Offer sent",
      );
    };
  }

  return (
    <>
      {data.quotes.map((q) => (
        <section key={q.id} className="panel grid gap-2 p-4 text-sm">
          <h2>
            {q.ref} · <span className="capitalize text-accent-text">{q.status}</span>
          </h2>
          <p className="text-muted-foreground">
            {q.customer} · {q.location}
          </p>
          <p className="whitespace-pre-wrap">{q.request}</p>
          {(q.status === "pending" || q.status === "offered") && (
            <form
              onSubmit={submit(q.id)}
              className="grid gap-2 border-t border-border pt-3 sm:grid-cols-2"
            >
              <label className="field">
                Total price (USD)
                <input
                  className="input"
                  name="price"
                  type="number"
                  min="0.01"
                  step="0.01"
                  defaultValue={q.offerCents ? q.offerCents / 100 : ""}
                  required
                />
              </label>
              <label className="field">
                Valid until
                <input
                  className="input"
                  name="until"
                  type="date"
                  defaultValue={q.validUntil ?? ""}
                  required
                />
              </label>
              <label className="field sm:col-span-2">
                Items, delivery terms and assumptions
                <textarea className="input" name="reply" rows={3} defaultValue={q.reply} />
              </label>
              <button className="btn btn-primary">
                {q.status === "offered" ? "Revise offer" : "Send offer"}
              </button>
            </form>
          )}
        </section>
      ))}
    </>
  );
}
