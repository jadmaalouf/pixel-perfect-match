import { createFileRoute, useNavigate, useRouter } from "@tanstack/react-router";
import { toast } from "sonner";

import { getMine, requestCancel } from "@/lib/api/shop";
import { errorMessage, useCart, useI18n, useStore } from "@/lib/store";

export const Route = createFileRoute("/orders/$id")({
  loader: () => getMine(),
  component: OrderPage,
});

function OrderPage() {
  const { id } = Route.useParams();
  const { orders } = Route.useLoaderData();
  const { t, tx, l, money } = useI18n();
  const { products } = useStore();
  const cart = useCart();
  const router = useRouter();
  const navigate = useNavigate();
  const order = orders.find((o) => o.id === Number(id));

  if (!order) return <h1>{t("notFound")}</h1>;

  function reorder() {
    for (const line of order!.lines) {
      const product = products.find((p) => p.id === line.productId);
      if (product) cart.add(product, line.qty);
      else toast.error(`${l(line.name)}: ${t("unavailable")}`);
    }
    navigate({ to: "/cart" });
  }

  async function cancel() {
    try {
      await requestCancel({ data: { orderId: order!.id } });
      await router.invalidate();
    } catch (error) {
      toast.error(errorMessage(error));
    }
  }

  return (
    <>
      <h1>
        {t("order")} {order.ref}
      </h1>
      <ol className="panel grid gap-2 p-5">
        {order.events.map((event) => (
          <li key={event.at + event.status} className="flex flex-wrap justify-between gap-2">
            <strong className="text-accent-text">
              ● {tx(event.status)}
              {event.note && <span className="ms-2 font-normal text-foreground">{event.note}</span>}
            </strong>
            <time className="text-sm text-muted-foreground">
              {new Date(event.at).toLocaleString()}
            </time>
          </li>
        ))}
      </ol>
      <div className="panel grid gap-2 p-5 text-sm">
        {order.lines.map((line) => (
          <p key={line.productId} className="flex justify-between gap-3">
            <span>
              {line.qty} {line.unit} · {l(line.name)} @ {money(line.unitCents)}
            </span>
            <span>{money(line.totalCents)}</span>
          </p>
        ))}
        <p className="flex justify-between border-t border-border pt-2">
          <span>
            {t("delivery")} · {order.zone}
          </span>
          <span>{money(order.deliveryCents)}</span>
        </p>
        <p className="flex justify-between text-lg font-bold">
          <span>
            {t("total")} · {t("cod")}
          </span>
          <span>{money(order.totalCents)}</span>
        </p>
        <p className="text-muted-foreground">
          {order.address.contact} · {order.address.phone} · {order.address.details}
        </p>
      </div>
      <div className="flex flex-wrap gap-2">
        <button className="btn btn-primary" onClick={reorder}>
          {t("reorder")}
        </button>
        {!["delivered", "cancelled"].includes(order.status) && (
          <button className="btn" disabled={order.cancelRequested} onClick={cancel}>
            {order.cancelRequested ? t("cancelSent") : t("cancelRequest")}
          </button>
        )}
      </div>
    </>
  );
}
