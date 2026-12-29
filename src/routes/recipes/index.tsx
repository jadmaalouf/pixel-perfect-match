import { useQuery } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import { ChefHat, Search, X } from "lucide-react";
import { useEffect, useState } from "react";

import { AppShell } from "@/components/app/AppShell";
import {
  Chip,
  EmptyState,
  ErrorBlock,
  InfoNote,
  LoadingBlock,
  PageHeader,
  Screen,
} from "@/components/app/ui";
import { RecipeCard } from "@/components/recipes/RecipeCard";
import { api } from "@/lib/api";
import { errorMessage, useRequireSession } from "@/lib/session";
import { MEAL_SLOTS, SLOT_LABELS, type MealSlot } from "@/lib/types";

export const Route = createFileRoute("/recipes/")({
  head: () => ({
    meta: [{ title: "Recipe library — Caloryn" }],
  }),
  component: RecipesPage,
});

export function RecipesPage() {
  const { session, loading } = useRequireSession();
  const [search, setSearch] = useState("");
  const [debounced, setDebounced] = useState("");
  const [mealType, setMealType] = useState<MealSlot | "all">("all");
  const [cuisine, setCuisine] = useState<string | null>(null);
  const [cuisineOptions, setCuisineOptions] = useState<string[]>([]);

  useEffect(() => {
    const timer = setTimeout(() => setDebounced(search.trim()), 300);
    return () => clearTimeout(timer);
  }, [search]);

  const query = useQuery({
    queryKey: ["recipes", debounced, mealType, cuisine],
    queryFn: () => {
      const params: { q?: string; type?: string; mealType?: string; cuisine?: string } = {
        type: "dishes",
      };
      if (debounced) params.q = debounced;
      if (mealType !== "all") params.mealType = mealType;
      if (cuisine) params.cuisine = cuisine;
      return api.catalog(params);
    },
    enabled: Boolean(session),
  });

  const dishes = query.data?.dishes ?? [];

  useEffect(() => {
    if (!query.data) return;
    const found = query.data.dishes.map((dish) => dish.cuisine);
    setCuisineOptions((previous) => {
      const merged = new Set(previous);
      found.forEach((item) => merged.add(item));
      if (merged.size === previous.length) return previous;
      return [...merged].sort((a, b) => a.localeCompare(b));
    });
  }, [query.data]);

  if (loading || !session) {
    return (
      <AppShell>
        <Screen>
          <LoadingBlock label="Opening the recipe library" rows={4} />
        </Screen>
      </AppShell>
    );
  }

  const hasFilters = mealType !== "all" || cuisine !== null || debounced.length > 0;

  return (
    <AppShell>
      <Screen>
        <PageHeader
          title="Recipes"
          subtitle="Every dish is scored against your saved allergies and your kitchen."
        />

        <div className="flex items-center gap-2 rounded-2xl border border-border bg-white px-3 py-2 shadow-card focus-within:border-brand-400">
          <Search className="size-4 shrink-0 text-ink-soft" aria-hidden="true" />
          <input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search recipes, cuisines or ingredients"
            aria-label="Search recipes"
            className="min-h-9 w-full bg-transparent text-sm text-ink outline-none placeholder:text-ink-soft/70"
          />
          {search.length > 0 && (
            <button
              type="button"
              onClick={() => setSearch("")}
              aria-label="Clear search"
              className="flex size-8 shrink-0 items-center justify-center rounded-full text-ink-soft hover:bg-surface"
            >
              <X className="size-4" aria-hidden="true" />
            </button>
          )}
        </div>

        <div className="-mx-1 mt-3 flex gap-1.5 overflow-x-auto px-1 pb-1 no-scrollbar">
          <Chip active={mealType === "all"} onClick={() => setMealType("all")}>
            All meals
          </Chip>
          {MEAL_SLOTS.map((slot) => (
            <Chip key={slot} active={mealType === slot} onClick={() => setMealType(slot)}>
              {SLOT_LABELS[slot]}
            </Chip>
          ))}
        </div>

        {cuisineOptions.length > 0 && (
          <div className="-mx-1 mt-2 flex gap-1.5 overflow-x-auto px-1 pb-1 no-scrollbar">
            <Chip active={cuisine === null} onClick={() => setCuisine(null)}>
              Any cuisine
            </Chip>
            {cuisineOptions.map((option) => (
              <Chip key={option} active={cuisine === option} onClick={() => setCuisine(option)}>
                {option}
              </Chip>
            ))}
          </div>
        )}

        {hasFilters && (
          <button
            type="button"
            onClick={() => {
              setSearch("");
              setMealType("all");
              setCuisine(null);
            }}
            className="mt-2 min-h-11 text-xs font-bold text-brand-700 underline-offset-2 hover:underline"
          >
            Clear filters
          </button>
        )}

        {query.isLoading && (
          <div className="mt-4">
            <LoadingBlock label="Loading recipes" rows={4} />
          </div>
        )}

        {query.isError && (
          <div className="mt-4">
            <ErrorBlock message={errorMessage(query.error)} onRetry={() => void query.refetch()} />
          </div>
        )}

        {query.isSuccess && dishes.length === 0 && (
          <div className="mt-4">
            <EmptyState
              icon={<ChefHat className="size-5" aria-hidden="true" />}
              title="No recipes match that"
              body="Try a different word, or clear the filters to see the whole library."
              action={
                <button
                  type="button"
                  onClick={() => {
                    setSearch("");
                    setMealType("all");
                    setCuisine(null);
                  }}
                  className="inline-flex min-h-11 items-center rounded-xl bg-brand-500 px-4 text-sm font-bold text-white"
                >
                  Show all recipes
                </button>
              }
            />
          </div>
        )}

        {dishes.length > 0 && (
          <>
            <p className="mt-4 text-[11px] font-bold uppercase tracking-wide text-ink-soft">
              {dishes.length} recipe{dishes.length === 1 ? "" : "s"}
              {debounced ? ` for “${debounced}”` : ""}
            </p>
            <ul className="mt-2 space-y-2.5">
              {dishes.map((dish) => (
                <li key={dish.id}>
                  <RecipeCard dish={dish} />
                </li>
              ))}
            </ul>
            <div className="mt-4">
              <InfoNote>
                Allergen information is estimated from recipe ingredient data. Always check
                packaging before cooking.
              </InfoNote>
            </div>
          </>
        )}

        <div className="mt-6">
          <Link to="/favorites" className="text-xs font-bold text-brand-700">
            See your saved recipes
          </Link>
        </div>
      </Screen>
    </AppShell>
  );
}
