import { useQuery } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import { Clock, Heart, Trash2 } from "lucide-react";

import { FoodImage } from "@/components/app/FoodImage";
import { AppShell } from "@/components/app/AppShell";
import {
  AllergenChips,
  Card,
  EmptyState,
  ErrorBlock,
  InfoNote,
  LoadingBlock,
  PageHeader,
  Screen,
} from "@/components/app/ui";
import { api } from "@/lib/api";
import { errorMessage, useAppMutation, useRequireSession } from "@/lib/session";

export const Route = createFileRoute("/favorites")({
  head: () => ({
    meta: [{ title: "Saved recipes — Caloryn" }],
  }),
  component: FavoritesPage,
});

export function FavoritesPage() {
  const { session, loading } = useRequireSession();
  const query = useQuery({
    queryKey: ["favorites"],
    queryFn: api.favorites,
    enabled: Boolean(session),
  });

  const remove = useAppMutation((dishId: string) => api.removeFavorite("dish", dishId), {
    successMessage: "Removed from saved recipes",
    invalidate: ["favorites"],
  });

  if (loading || !session) {
    return (
      <AppShell>
        <Screen>
          <LoadingBlock label="Opening your saved recipes" rows={3} />
        </Screen>
      </AppShell>
    );
  }

  const dishes = query.data?.dishes ?? [];

  return (
    <AppShell>
      <Screen>
        <PageHeader
          title="Saved recipes"
          subtitle="The dishes you kept — ready to plan, shop for or cook."
          back="/"
        />

        {query.isLoading && <LoadingBlock label="Loading saved recipes" rows={3} />}

        {query.isError && (
          <ErrorBlock message={errorMessage(query.error)} onRetry={() => void query.refetch()} />
        )}

        {query.isSuccess && dishes.length === 0 && (
          <EmptyState
            icon={<Heart className="size-5" aria-hidden="true" />}
            title="No saved recipes yet"
            body="Tap the heart on any recipe to keep it here for later."
            action={
              <Link
                to="/recipes"
                className="inline-flex min-h-11 items-center rounded-xl bg-brand-500 px-4 text-sm font-bold text-white"
              >
                Browse recipes
              </Link>
            }
          />
        )}

        {dishes.length > 0 && (
          <>
            <p className="mb-2 text-[11px] font-bold uppercase tracking-wide text-ink-soft">
              {dishes.length} saved recipe{dishes.length === 1 ? "" : "s"}
            </p>
            <ul className="grid gap-2.5 sm:grid-cols-2">
              {dishes.map((dish) => (
                <li key={dish.id}>
                  <Card className="relative overflow-hidden">
                    <Link
                      to="/recipes/$slug"
                      params={{ slug: dish.slug }}
                      className="flex gap-3 p-3 pr-12"
                    >
                      <FoodImage
                        imageKey={dish.imageKey}
                        alt={dish.name}
                        className="size-16 shrink-0"
                        rounded="lg"
                      />
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-extrabold text-ink">{dish.name}</p>
                        <p
                          className="font-arabic truncate text-xs text-ink-soft"
                          dir="rtl"
                          lang="ar"
                        >
                          {dish.nameAr}
                        </p>
                        <p className="mt-0.5 inline-flex items-center gap-1 text-[11px] font-semibold text-ink-soft">
                          <Clock className="size-3" aria-hidden="true" />
                          {dish.prepMinutes + dish.cookMinutes} min
                        </p>
                        <div className="mt-1">
                          <AllergenChips allergens={dish.allergens} />
                        </div>
                      </div>
                    </Link>
                    <button
                      type="button"
                      onClick={() => remove.mutate(dish.id)}
                      disabled={remove.isPending}
                      aria-label={`Remove ${dish.name} from saved recipes`}
                      className="absolute right-1.5 top-1.5 flex size-11 items-center justify-center rounded-full text-ink-soft transition-colors hover:bg-surface hover:text-destructive disabled:opacity-60"
                    >
                      <Trash2 className="size-4" aria-hidden="true" />
                    </button>
                  </Card>
                </li>
              ))}
            </ul>
            <div className="mt-4">
              <InfoNote>Removing a saved recipe never touches your meal plan or journal.</InfoNote>
            </div>
          </>
        )}

        <div className="mt-6 flex flex-wrap gap-3">
          <Link to="/recipes" className="text-xs font-bold text-brand-700">
            Browse all recipes
          </Link>
          <Link to="/plan" className="text-xs font-bold text-brand-700">
            Open your meal plan
          </Link>
        </div>
      </Screen>
    </AppShell>
  );
}
