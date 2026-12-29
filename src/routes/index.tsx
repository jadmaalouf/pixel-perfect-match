import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight, Calculator, FileText, FolderKanban, Scale } from "lucide-react";

import { ProductGrid } from "@/components/warche/ProductCard";
import { Logo } from "@/components/warche/Shell";
import { useI18n, useStore } from "@/lib/store";

export const Route = createFileRoute("/")({ component: Home });

const SHORTCUTS = [
  { to: "/quotes", title: "requestQuote", hint: "quoteHint", icon: FileText },
  { to: "/tools", title: "tools", hint: "calcHint", icon: Calculator },
  { to: "/projects", title: "projects", hint: "projectHint", icon: FolderKanban },
  { to: "/compare", title: "compare", hint: "compareHint", icon: Scale },
] as const;

function Home() {
  const { t, l } = useI18n();
  const { categories, products } = useStore();

  return (
    <>
      <section className="panel animate-in fade-in slide-in-from-bottom-2 flex flex-col items-start gap-6 overflow-hidden p-6 duration-500 md:flex-row md:items-center md:p-10">
        <div className="grid flex-1 justify-items-start gap-4">
          <h1 className="!text-4xl md:!text-5xl">{t("heroTitle")}</h1>
          <p className="max-w-md text-muted-foreground">{t("heroText")}</p>
          <Link to="/market" className="btn btn-primary">
            {t("explore")} <ArrowRight className="size-4 rtl:rotate-180" />
          </Link>
        </div>
        <Logo className="zoom-in-90 animate-in size-44 self-center duration-700 md:size-64" />
      </section>

      <section className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {SHORTCUTS.map(({ to, title, hint, icon: Icon }) => (
          <Link key={to} to={to} className="panel lift grid content-start gap-2 p-4">
            <Icon className="size-6 text-accent-text" aria-hidden />
            <h2>{t(title)}</h2>
            <p className="text-sm text-muted-foreground">{t(hint)}</p>
          </Link>
        ))}
      </section>

      <section className="grid gap-3">
        <h2>{t("categories")}</h2>
        <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
          {categories.map((c) => (
            <Link
              key={c.id}
              to="/market"
              search={{ category: c.id }}
              className="panel lift p-4 font-semibold"
            >
              {l(c.name)}
            </Link>
          ))}
        </div>
      </section>

      {products.length > 0 && (
        <section className="grid gap-3">
          <h2>{t("newest")}</h2>
          <ProductGrid products={products.slice(0, 8)} />
        </section>
      )}
    </>
  );
}
