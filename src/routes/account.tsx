import { createFileRoute, Link, useRouter } from "@tanstack/react-router";

import { AuthForm } from "@/components/warche/AuthForm";
import { Preferences } from "@/components/warche/Preferences";
import { logout } from "@/lib/api/account";
import { getMine } from "@/lib/api/shop";
import { useI18n, useStore } from "@/lib/store";

export const Route = createFileRoute("/account")({
  loader: () => getMine(),
  component: Account,
});

function Account() {
  const { t, tx, money } = useI18n();
  const { user, settings } = useStore();
  const { orders } = Route.useLoaderData();
  const router = useRouter();

  return (
    <>
      <h1>{t("account")}</h1>
      {user ? (
        <>
          <section className="panel flex flex-wrap items-center justify-between gap-3 p-5">
            <div>
              <h2>{user.name}</h2>
              <p className="text-sm text-muted-foreground">{user.email}</p>
            </div>
            <button
              className="btn"
              onClick={async () => {
                await logout();
                await router.invalidate();
              }}
            >
              {t("signOut")}
            </button>
          </section>
          <section className="panel grid gap-2 p-5">
            <h2>{t("orders")}</h2>
            {!orders.length && <p className="text-muted-foreground">{t("noOrders")}</p>}
            {orders.map((o) => (
              <Link
                key={o.id}
                to="/orders/$id"
                params={{ id: String(o.id) }}
                className="flex flex-wrap justify-between gap-2 border-t border-border py-2"
              >
                <strong>{o.ref}</strong>
                <span>{tx(o.status)}</span>
                <span>{money(o.totalCents)}</span>
              </Link>
            ))}
          </section>
        </>
      ) : (
        <AuthForm />
      )}
      <Preferences />
      <nav className="flex flex-wrap gap-2">
        <Link to="/quotes" className="btn">
          {t("quotes")}
        </Link>
        <Link to="/market" search={{ saved: true }} className="btn">
          {t("savedOnly")}
        </Link>
        <Link to="/tools" className="btn">
          {t("tools")}
        </Link>
        <Link to="/policies" className="btn">
          {t("policies")}
        </Link>
      </nav>
      {settings.contact && <p className="text-sm text-muted-foreground">{settings.contact}</p>}
    </>
  );
}
