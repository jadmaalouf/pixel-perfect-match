import { useQuery } from "@tanstack/react-query";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { ArrowRight, ChefHat, Leaf, Package, Search as SearchIcon } from "lucide-react";
import { useEffect, useRef, useState } from "react";

import { AppShell } from "@/components/app/AppShell";
import { FoodImage } from "@/components/app/FoodImage";
import {
  AllergenChips,
  Card,
  Chip,
  EmptyState,
  ErrorBlock,
  LoadingBlock,
  PageHeader,
  Screen,
  SectionHeading,
} from "@/components/app/ui";
import { api } from "@/lib/api";
import { errorMessage, useRequireSession } from "@/lib/session";
import { CATEGORY_LABELS, type AllergenTag } from "@/lib/types";

export const Route = createFileRoute("/search")({
  head: () => ({
    meta: [
      { title: "Search — Caloryn" },
      {
        name: "description",
        content: "Search recipes, ingredients and packaged products in the Caloryn catalogue.",
      },
    ],
  }),
  validateSearch: (search: Record<string, unknown>): { q?: string } => {
    const value = search["q"];
    return typeof value === "string" ? { q: value } : {};
  },
  component: SearchPage,
});

const SUGGESTIONS = ["hummus", "lentils", "manoushe", "labneh"];

type TabKey = "dishes" | "ingredients" | "products";

const TABS: { key: TabKey; label: string; icon: typeof ChefHat }[] = [
  { key: "dishes", label: "Recipes", icon: ChefHat },
  { key: "ingredients", label: "Ingredients", icon: Leaf },
  { key: "products", label: "Products", icon: Package },
];

const countLabel = (count: number) => (count >= 30 ? "30+" : String(count));

/** One catalogue row, shared by recipe and ingredient results. */
function ResultCard({
  to,
  slug,
  imageKey,
  title,
  arabic,
  meta,
  allergens,
}: {
  to: "/recipes/$slug" | "/food/$slug";
  slug: string;
  imageKey: string;
  title: string;
  arabic: string;
  meta: string;
  allergens: AllergenTag[];
}) {
  return (
    <li>
      <Link
        to={to}
        params={{ slug }}
        className="flex items-center gap-3 rounded-2xl border border-border bg-white p-3 shadow-card"
      >
        <FoodImage imageKey={imageKey} alt={title} className="size-16 shrink-0" rounded="lg" />
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-extrabold text-ink">{title}</p>
          <p dir="rtl" lang="ar" className="truncate font-arabic text-xs text-ink-soft">
            {arabic}
          </p>
          <p className="mt-0.5 truncate text-[11px] text-ink-soft">{meta}</p>
          <div className="mt-1.5">
            <AllergenChips allergens={allergens} />
          </div>
        </div>
        <ArrowRight className="size-4 shrink-0 text-ink-soft" aria-hidden="true" />
      </Link>
    </li>
  );
}

function TabEmpty({ body }: { body: string }) {
  return (
    <p className="rounded-2xl border border-dashed border-border bg-surface/60 px-4 py-5 text-center text-sm leading-relaxed text-ink-soft">
      {body}
    </p>
  );
}

function SearchPage() {
  const { session, loading } = useRequireSession();
  const navigate = useNavigate();
  const { q: qParam } = Route.useSearch();
  const q = qParam ?? "";

  const [term, setTerm] = useState(q);
  const [tab, setTab] = useState<TabKey>("dishes");
  const pushed = useRef(q);
  /* The URL is the source of truth; the input follows it unless the user is typing. */
  useEffect(() => {
    if (q !== pushed.current) {
      pushed.current = q;
      setTerm(q);
    }
  }, [q]);

  useEffect(() => {
    if (term === pushed.current) return;
    const timer = window.setTimeout(() => {
      pushed.current = term;
      void navigate({ to: "/search", search: { q: term }, replace: true });
    }, 300);
    return () => window.clearTimeout(timer);
  }, [navigate, term]);

  const query = q.trim();
  const enabled = Boolean(session) && query.length > 0;

  const dishesQuery = useQuery({
    queryKey: ["search", "dishes", query],
    queryFn: () => api.catalog({ q: query, type: "dishes" }),
    enabled,
  });
  const ingredientsQuery = useQuery({
    queryKey: ["search", "ingredients", query],
    queryFn: () => api.catalog({ q: query, type: "ingredients" }),
    enabled,
  });
  const productsQuery = useQuery({
    queryKey: ["search", "products", query],
    queryFn: () => api.catalog({ q: query, type: "products" }),
    enabled,
  });

  if (loading || !session) {
    return (
      <AppShell>
        <Screen>
          <LoadingBlock label="Opening search" rows={3} />
        </Screen>
      </AppShell>
    );
  }

  const dishes = dishesQuery.data?.dishes ?? [];
  const ingredients = ingredientsQuery.data?.ingredients ?? [];
  const products = productsQuery.data?.products ?? [];
  const counts: Record<TabKey, number> = {
    dishes: dishes.length,
    ingredients: ingredients.length,
    products: products.length,
  };
  const total = counts.dishes + counts.ingredients + counts.products;
  const capped = counts.dishes >= 30 || counts.ingredients >= 30 || counts.products >= 30;
  const isLoading =
    enabled && (dishesQuery.isLoading || ingredientsQuery.isLoading || productsQuery.isLoading);
  const firstError = dishesQuery.error ?? ingredientsQuery.error ?? productsQuery.error;
  const retry = () => {
    void dishesQuery.refetch();
    void ingredientsQuery.refetch();
    void productsQuery.refetch();
  };

  const applySuggestion = (value: string) => {
    pushed.current = value;
    setTerm(value);
    void navigate({ to: "/search", search: { q: value }, replace: true });
  };

  return (
    <AppShell>
      <Screen>
        <PageHeader
          title="Search"
          subtitle="Recipes, ingredients and packaged products from the Caloryn catalogue."
        />

        <form
          role="search"
          onSubmit={(event) => {
            event.preventDefault();
            applySuggestion(term.trim());
          }}
        >
          <div className="flex items-center gap-2 rounded-2xl border border-border bg-white px-3 py-2 shadow-card focus-within:border-brand-400">
            <SearchIcon className="size-4 shrink-0 text-ink-soft" aria-hidden="true" />
            <input
              value={term}
              onChange={(event) => setTerm(event.target.value)}
              placeholder="Try “hummus”, “lentils” or “labneh”"
              aria-label="Search recipes, ingredients and products"
              autoComplete="off"
              className="min-h-9 w-full bg-transparent text-sm text-ink outline-none placeholder:text-ink-soft/70"
            />
            {term.length > 0 && (
              <button
                type="button"
                onClick={() => applySuggestion("")}
                className="rounded-lg px-2 py-1 text-xs font-bold text-ink-soft hover:text-ink"
              >
                Clear
              </button>
            )}
          </div>
        </form>

        <div className="mt-3 -mx-1 flex gap-2 overflow-x-auto px-1 pb-1 no-scrollbar">
          {SUGGESTIONS.map((suggestion) => (
            <Chip key={suggestion} onClick={() => applySuggestion(suggestion)} className="shrink-0">
              {suggestion}
            </Chip>
          ))}
        </div>

        {!enabled && (
          <div className="mt-6">
            <EmptyState
              icon={<SearchIcon className="size-5" aria-hidden="true" />}
              title="What are you looking for?"
              body="Search by dish, Arabic name or ingredient — or start with one of the suggestions above. Everything stays inside the app catalogue."
            />
          </div>
        )}

        {enabled && (
          <>
            <div className="mt-5 flex items-baseline justify-between gap-3">
              <p className="text-sm font-bold text-ink">
                {isLoading
                  ? "Searching…"
                  : `${total}${capped ? "+" : ""} result${total === 1 && !capped ? "" : "s"} for “${query}”`}
              </p>
              <span className="text-[11px] font-semibold uppercase tracking-wide text-ink-soft">
                {countLabel(counts.dishes)} recipes · {countLabel(counts.ingredients)} ingredients ·{" "}
                {countLabel(counts.products)} products
              </span>
            </div>

            <div className="mt-3 flex flex-wrap gap-2" role="group" aria-label="Result type">
              {TABS.map((item) => {
                const Icon = item.icon;
                return (
                  <Chip
                    key={item.key}
                    active={tab === item.key}
                    onClick={() => setTab(item.key)}
                    className="min-h-11"
                  >
                    <Icon className="size-4" aria-hidden="true" />
                    {item.label}
                    <span className="rounded-full bg-white/70 px-1.5 py-0.5 text-[10px] font-extrabold text-ink-soft">
                      {countLabel(counts[item.key])}
                    </span>
                  </Chip>
                );
              })}
            </div>

            {isLoading && (
              <div className="mt-4">
                <LoadingBlock label="Searching the catalogue" rows={3} />
              </div>
            )}

            {!isLoading && firstError && (
              <div className="mt-4">
                <ErrorBlock message={errorMessage(firstError)} onRetry={retry} />
              </div>
            )}

            {!isLoading && !firstError && total === 0 && (
              <div className="mt-4">
                <EmptyState
                  icon={<SearchIcon className="size-5" aria-hidden="true" />}
                  title={`Nothing matches “${query}”`}
                  body="Try a shorter word or the Arabic name. The catalogue covers Lebanese home cooking first, then wider staples."
                />
              </div>
            )}

            {!isLoading && !firstError && total > 0 && (
              <div className="mt-4">
                {tab === "dishes" && (
                  <section aria-label="Recipe results">
                    <SectionHeading
                      title="Recipes"
                      hint="Tap a recipe for ingredients, steps and allergens"
                    />
                    {dishes.length === 0 ? (
                      <TabEmpty body="No recipes match this search. The ingredient and product tabs may still have something." />
                    ) : (
                      <ul className="space-y-2.5">
                        {dishes.map((dish) => (
                          <ResultCard
                            key={dish.id}
                            to="/recipes/$slug"
                            slug={dish.slug}
                            imageKey={dish.imageKey}
                            title={dish.name}
                            arabic={dish.nameAr}
                            meta={`${dish.cuisine} · ${dish.prepMinutes + dish.cookMinutes} min · ${dish.servings} servings`}
                            allergens={dish.allergens}
                          />
                        ))}
                      </ul>
                    )}
                  </section>
                )}

                {tab === "ingredients" && (
                  <section aria-label="Ingredient results">
                    <SectionHeading
                      title="Ingredients"
                      hint="Tap an ingredient for nutrition per 100 g and storage"
                    />
                    {ingredients.length === 0 ? (
                      <TabEmpty body="No ingredients match. Try the Arabic name or a shorter word — “lentil” rather than “red lentils”." />
                    ) : (
                      <ul className="space-y-2.5">
                        {ingredients.map((ingredient) => (
                          <ResultCard
                            key={ingredient.id}
                            to="/food/$slug"
                            slug={ingredient.slug}
                            imageKey={ingredient.imageKey}
                            title={ingredient.name}
                            arabic={ingredient.nameAr}
                            meta={CATEGORY_LABELS[ingredient.category]}
                            allergens={ingredient.allergens}
                          />
                        ))}
                      </ul>
                    )}
                  </section>
                )}

                {tab === "products" && (
                  <section aria-label="Product results">
                    <SectionHeading
                      title="Products"
                      hint="Catalogue samples — not a live barcode database"
                    />
                    {products.length === 0 ? (
                      <TabEmpty body="No products match. Product records here are a small sample set — check the package label itself for the details you rely on." />
                    ) : (
                      <ul className="space-y-2.5">
                        {products.map((product) => (
                          <li key={product.id}>
                            <Card className="flex items-center gap-3 p-3">
                              <FoodImage
                                imageKey={product.imageKey}
                                alt={product.name}
                                className="size-16 shrink-0"
                                rounded="lg"
                              />
                              <div className="min-w-0 flex-1">
                                <p className="text-[11px] font-bold uppercase tracking-wide text-ink-soft">
                                  {product.brand}
                                </p>
                                <p className="truncate text-sm font-extrabold text-ink">
                                  {product.name}
                                </p>
                                <p className="mt-0.5 truncate text-[11px] text-ink-soft">
                                  {product.packageSize} · {product.servingSize}
                                </p>
                                <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                                  <span className="inline-flex items-center gap-1 rounded-md bg-surface px-2 py-1 text-[10px] font-bold text-ink-soft ring-1 ring-border">
                                    <Package className="size-3" aria-hidden="true" />
                                    Sample data
                                  </span>
                                  <AllergenChips allergens={product.allergens} />
                                </div>
                              </div>
                            </Card>
                          </li>
                        ))}
                      </ul>
                    )}
                  </section>
                )}
              </div>
            )}
          </>
        )}
      </Screen>
    </AppShell>
  );
}
