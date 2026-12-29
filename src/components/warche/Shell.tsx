import { Link } from "@tanstack/react-router";
import { FolderKanban, Home, ShoppingCart, Store, User } from "lucide-react";
import { useEffect, type ReactNode } from "react";

import { useCart, useI18n, useTheme } from "@/lib/store";

const NAV = [
  { to: "/", key: "home", icon: Home },
  { to: "/market", key: "market", icon: Store },
  { to: "/projects", key: "projects", icon: FolderKanban },
  { to: "/cart", key: "cart", icon: ShoppingCart },
  { to: "/account", key: "account", icon: User },
] as const;

/** The supplied logo file is used unchanged; the square frame only trims its empty margins. */
export function Logo({ className = "size-10" }: { className?: string }) {
  return (
    <span className={`inline-block shrink-0 overflow-hidden rounded-xl bg-[#0b0c0e] ${className}`}>
      <img src="/warche-logo.jpg" alt="Warche" className="size-full scale-110 object-cover" />
    </span>
  );
}

export function Shell({ children }: { children: ReactNode }) {
  const { t, lang } = useI18n();
  const [theme] = useTheme();
  const { lines } = useCart();

  useEffect(() => {
    const root = document.documentElement;
    root.dataset["theme"] = theme;
    root.lang = lang;
    root.dir = lang === "ar" ? "rtl" : "ltr";
  }, [theme, lang]);

  const links = (compact: boolean) =>
    NAV.map(({ to, key, icon: Icon }) => (
      <Link
        key={to}
        to={to}
        activeOptions={{ exact: to === "/", includeSearch: false }}
        activeProps={{ className: "text-accent-text bg-raised" }}
        className={
          compact
            ? "relative flex flex-1 flex-col items-center gap-0.5 rounded-xl py-2 text-[0.7rem]"
            : "relative flex items-center gap-2 rounded-xl px-3 py-2 text-sm font-medium hover:bg-raised"
        }
      >
        <Icon className="size-5" aria-hidden />
        {t(key)}
        {key === "cart" && lines.length > 0 && (
          <span className="absolute -top-1 end-1 grid size-5 place-items-center rounded-full bg-primary text-[0.65rem] font-bold text-primary-foreground">
            {lines.length}
          </span>
        )}
      </Link>
    ));

  return (
    <div className="min-h-screen pb-24 md:pb-10">
      <header className="bar sticky top-0 z-20 border-b">
        <div className="mx-auto flex h-16 max-w-6xl items-center gap-3 px-4">
          <Link to="/" className="flex items-center gap-2">
            <Logo />
            <span className="font-display text-xl font-bold tracking-tight">Warche</span>
          </Link>
          <nav className="ms-auto hidden gap-1 md:flex">{links(false)}</nav>
        </div>
      </header>
      <main className="mx-auto max-w-6xl space-y-6 px-4 py-6">{children}</main>
      <footer className="mx-auto flex max-w-6xl flex-wrap gap-4 px-4 py-4 text-sm text-muted-foreground">
        <Link to="/tools">{t("tools")}</Link>
        <Link to="/quotes">{t("quotes")}</Link>
        <Link to="/compare">{t("compare")}</Link>
        <Link to="/policies">{t("policies")}</Link>
        <Link to="/admin">Admin</Link>
      </footer>
      <nav className="bar fixed inset-x-3 bottom-3 z-20 flex gap-1 rounded-2xl border p-1 md:hidden">
        {links(true)}
      </nav>
    </div>
  );
}
