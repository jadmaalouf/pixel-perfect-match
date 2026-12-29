import { createFileRoute, Link, useNavigate, useRouter } from "@tanstack/react-router";
import { useState, type FormEvent } from "react";
import { toast } from "sonner";

import { AuthForm } from "@/components/warche/AuthForm";
import { createOrder } from "@/lib/api/shop";
import { priceLines } from "@/lib/cart";
import { errorMessage, useCart, useI18n, useStore } from "@/lib/store";

export const Route = createFileRoute("/checkout")({ component: Checkout });

function Checkout() {
  const { t, l, money } = useI18n();
  const { user, products, zones } = useStore();
  const cart = useCart();
  const router = useRouter();
  const navigate = useNavigate();
  const [zoneId, setZoneId] = useState(0);
  const [busy, setBusy] = useState(false);
  // One key per checkout visit, so a double tap or retry cannot create two orders.
  const [idemKey] = useState(() => `${Date.now()}-${Math.random().toString(36).slice(2)}`);
  const { priced, subtotalCents } = priceLines(cart.lines, products);
  const zone = zones.find((z) => z.id === zoneId) ?? zones[0];

  if (!priced.length || !priced.every((line) => line.ok)) {
    return (
      <Link to="/cart" className="btn">
        {t("cart")}
      </Link>
    );
  }
  if (!user) {
    return (
      <>
        <h1>{t("checkout")}</h1>
        <p>{t("signInNeeded")}</p>
        <AuthForm />
      </>
    );
  }
  if (!zone) return <p className="panel p-6">{t("noZones")}</p>;

  const totalCents = subtotalCents + zone.feeCents;

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const field = (name: string) => String(form.get(name) ?? "");
    setBusy(true);
    try {
      const orderId = await createOrder({
        data: {
          lines: cart.lines,
          zoneId: zone!.id,
          idemKey,
          expectedTotalCents: totalCents,
          address: {
            contact: field("contact"),
            phone: field("phone"),
            details: field("details"),
            notes: field("notes"),
          },
        },
      });
      await navigate({ to: "/orders/$id", params: { id: String(orderId) } });
      cart.clear();
      await router.invalidate();
    } catch (error) {
      toast.error(errorMessage(error));
      await router.invalidate();
      setBusy(false);
    }
  }

  return (
    <>
      <h1>{t("checkout")}</h1>
      <form onSubmit={submit} className="grid items-start gap-4 md:grid-cols-2">
        <div className="panel grid gap-3 p-5">
          <label className="field">
            {t("contactPerson")}
            <input className="input" name="contact" defaultValue={user.name} required />
          </label>
          <label className="field">
            {t("phone")}
            <input className="input" name="phone" type="tel" minLength={6} required />
          </label>
          <label className="field">
            {t("area")}
            <select
              className="input"
              value={zone.id}
              onChange={(e) => setZoneId(Number(e.target.value))}
            >
              {zones.map((z) => (
                <option key={z.id} value={z.id}>
                  {z.name} — {money(z.feeCents)}
                </option>
              ))}
            </select>
          </label>
          <label className="field">
            {t("address")}
            <textarea className="input" name="details" rows={3} minLength={5} required />
          </label>
          <label className="field">
            {t("notes")}
            <input className="input" name="notes" />
          </label>
        </div>
        <div className="panel grid gap-3 p-5 text-sm">
          {priced.map(({ product, productId, qty, totalCents: lineCents }) => (
            <p key={productId} className="flex justify-between gap-3">
              <span>
                {qty} {product!.unit} · {l(product!.name)}
              </span>
              <span>{money(lineCents)}</span>
            </p>
          ))}
          <p className="flex justify-between border-t border-border pt-3">
            <span>{t("delivery")}</span>
            <span>{money(zone.feeCents)}</span>
          </p>
          <p className="flex justify-between text-lg font-bold">
            <span>{t("total")}</span>
            <span>{money(totalCents)}</span>
          </p>
          <label className="flex items-center gap-2">
            <input type="radio" checked readOnly /> {t("cod")}
          </label>
          <p className="text-muted-foreground">{t("billedUsd")}</p>
          <button className="btn btn-primary" disabled={busy}>
            {t("placeOrder")}
          </button>
        </div>
      </form>
    </>
  );
}
