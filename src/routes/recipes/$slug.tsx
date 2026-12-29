import { useQuery } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import {
  CalendarDays,
  ChefHat,
  Clock,
  Heart,
  Minus,
  Plus,
  ShoppingBasket,
  Sparkles,
  Users,
} from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

import { FoodImage } from "@/components/app/FoodImage";
import { AppShell } from "@/components/app/AppShell";
import {
  AllergenChips,
  Card,
  Chip,
  EmptyState,
  ErrorBlock,
  InfoNote,
  LoadingBlock,
  NutritionGrid,
  PageHeader,
  PrimaryButton,
  SafetyBanner,
  Screen,
  SecondaryButton,
  SectionHeading,
} from "@/components/app/ui";
import { DateSlotPicker } from "@/components/plan/DateSlotPicker";
import { IngredientChecklist } from "@/components/recipes/IngredientChecklist";
import { ApiError, api } from "@/lib/api";
import { todayISO } from "@/lib/date";
import { errorMessage, useAppMutation, useRequireSession } from "@/lib/session";
import type { MealSlot } from "@/lib/types";

export const Route = createFileRoute("/recipes/$slug")({
  head: () => ({
    meta: [{ title: "Recipe — Caloryn" }],
  }),
  component: RecipeDetailPage,
});

export function RecipeDetailPage() {
  const { slug } = Route.useParams();
  const { session, loading } = useRequireSession();
  const [servingsOverride, setServingsOverride] = useState<number | null>(null);
  const [favoriteOverride, setFavoriteOverride] = useState<boolean | null>(null);
  const [planOpen, setPlanOpen] = useState(false);

  const query = useQuery({
    queryKey: ["recipe", slug],
    queryFn: () => api.dish(slug),
    enabled: Boolean(session),
    retry: false,
  });

  const saveFavorite = useAppMutation((dishId: string) => api.addFavorite("dish", dishId), {
    successMessage: "Saved to your recipes",
    invalidate: ["favorites"],
    onSuccess: () => setFavoriteOverride(true),
  });
  const dropFavorite = useAppMutation((dishId: string) => api.removeFavorite("dish", dishId), {
    successMessage: "Removed from saved recipes",
    invalidate: ["favorites"],
    onSuccess: () => setFavoriteOverride(false),
  });
  const addToPlan = useAppMutation(
    (value: { date: string; slot: MealSlot; dishId: string; servings: number }) =>
      api.addMeal(value),
    {
      successMessage: "Added to your meal plan",
      invalidate: ["plan"],
      onSuccess: () => setPlanOpen(false),
    },
  );
  const addToShopping = useAppMutation(
    (value: { dishId: string; servings: number }) => api.addFromDish(value.dishId, value.servings),
    {
      invalidate: ["shopping"],
      onSuccess: (data) => {
        if (data.added.length > 0)
          toast.success(`${data.added.length} ingredients added to your shopping list`);
        else toast.success("Nothing missing — your kitchen already has it all");
      },
    },
  );
  const markCooked = useAppMutation(
    (value: { title: string; dishId: string }) =>
      api.addJournal({ title: value.title, dishId: value.dishId, source: "recipe" }),
    { successMessage: "Logged as cooked in your journal", invalidate: ["journal"] },
  );

  if (loading || !session) {
    return (
      <AppShell>
        <Screen>
          <LoadingBlock label="Opening this recipe" rows={4} />
        </Screen>
      </AppShell>
    );
  }

  if (query.isLoading) {
    return (
      <AppShell>
        <Screen>
          <PageHeader title="Recipe" back="/recipes" />
          <LoadingBlock label="Loading this recipe" rows={4} />
        </Screen>
      </AppShell>
    );
  }

  const notFound = query.error instanceof ApiError && query.error.status === 404;

  if (notFound) {
    return (
      <AppShell>
        <Screen>
          <PageHeader title="Recipe" back="/recipes" />
          <EmptyState
            icon={<ChefHat className="size-5" aria-hidden="true" />}
            title="We could not find that recipe"
            body="It may have been renamed. The rest of the library is still here."
            action={
              <Link
                to="/recipes"
                className="inline-flex min-h-11 items-center rounded-xl bg-brand-500 px-4 text-sm font-bold text-white"
              >
                Browse recipes
              </Link>
            }
          />
        </Screen>
      </AppShell>
    );
  }

  if (query.isError || !query.data) {
    return (
      <AppShell>
        <Screen>
          <PageHeader title="Recipe" back="/recipes" />
          <ErrorBlock message={errorMessage(query.error)} onRetry={() => void query.refetch()} />
        </Screen>
      </AppShell>
    );
  }

  const { dish, have, missing, favorite } = query.data;
  const servings = servingsOverride ?? dish.servings;
  const isFavorite = favoriteOverride ?? favorite;
  const factor = servings / dish.servings;
  const totalMinutes = dish.prepMinutes + dish.cookMinutes;
  const defaultSlot: MealSlot = dish.mealTypes[0] ?? "lunch";

  return (
    <AppShell>
      <Screen>
        <PageHeader
          title={dish.name}
          subtitle={`${dish.cuisine}${dish.traditional ? " · traditional recipe" : ""} · ${dish.difficulty}`}
          back="/recipes"
          action={
            <button
              type="button"
              aria-label={isFavorite ? "Remove from saved recipes" : "Save this recipe"}
              aria-pressed={isFavorite}
              onClick={() =>
                isFavorite ? dropFavorite.mutate(dish.id) : saveFavorite.mutate(dish.id)
              }
              disabled={saveFavorite.isPending || dropFavorite.isPending}
              className="flex size-11 shrink-0 items-center justify-center rounded-full border border-border bg-white shadow-sm"
            >
              <Heart
                className={
                  isFavorite ? "size-5 fill-brand-500 text-brand-600" : "size-5 text-ink-soft"
                }
                aria-hidden="true"
              />
            </button>
          }
        />

        <FoodImage imageKey={dish.imageKey} alt={dish.name} className="h-52 w-full" />

        <p className="font-arabic mt-3 text-lg text-ink" dir="rtl" lang="ar">
          {dish.nameAr}
        </p>
        <p className="mt-2 text-sm leading-relaxed text-ink-soft">{dish.description}</p>

        <div className="mt-3 flex flex-wrap gap-1.5">
          <Chip as="span">
            <Clock className="size-3.5" aria-hidden="true" />
            {totalMinutes} min total
          </Chip>
          <Chip as="span">Prep {dish.prepMinutes} min</Chip>
          <Chip as="span">Cook {dish.cookMinutes} min</Chip>
          <Chip as="span">
            <Users className="size-3.5" aria-hidden="true" />
            {servings} servings
          </Chip>
        </div>

        <div className="mt-3">
          <SafetyBanner safe={dish.safety.safe} warnings={dish.safety.warnings} />
        </div>

        <section className="mt-5">
          <SectionHeading title="Actions" hint="Plan it, shop for it, or log it as cooked" />
          <div className="grid gap-2 sm:grid-cols-2">
            <PrimaryButton onClick={() => setPlanOpen((open) => !open)} className="min-h-12">
              <CalendarDays className="size-4" aria-hidden="true" />
              Add to meal plan
            </PrimaryButton>
            <SecondaryButton
              onClick={() => addToShopping.mutate({ dishId: dish.id, servings })}
              disabled={addToShopping.isPending}
            >
              <ShoppingBasket className="size-4" aria-hidden="true" />
              {addToShopping.isPending ? "Adding…" : "Add missing to shopping list"}
            </SecondaryButton>
            <SecondaryButton
              onClick={() => markCooked.mutate({ title: dish.name, dishId: dish.id })}
              disabled={markCooked.isPending}
            >
              <ChefHat className="size-4" aria-hidden="true" />
              {markCooked.isPending ? "Logging…" : "Mark as cooked"}
            </SecondaryButton>
            <SecondaryButton
              onClick={() =>
                isFavorite ? dropFavorite.mutate(dish.id) : saveFavorite.mutate(dish.id)
              }
              disabled={saveFavorite.isPending || dropFavorite.isPending}
            >
              <Heart
                className={isFavorite ? "size-4 fill-brand-500 text-brand-600" : "size-4"}
                aria-hidden="true"
              />
              {isFavorite ? "Saved recipe" : "Save recipe"}
            </SecondaryButton>
          </div>

          {planOpen && (
            <DateSlotPicker
              initialDate={todayISO()}
              initialSlot={defaultSlot}
              submitLabel="Add to plan"
              submitting={addToPlan.isPending}
              onSubmit={(value) => addToPlan.mutate({ ...value, dishId: dish.id, servings })}
              onCancel={() => setPlanOpen(false)}
            />
          )}
        </section>

        <section className="mt-6">
          <SectionHeading
            title="Ingredients"
            hint={`${have.length} in your kitchen · ${missing.length} missing`}
            action={
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  aria-label="Fewer servings"
                  onClick={() => setServingsOverride(Math.max(2, servings - 1))}
                  disabled={servings <= 2}
                  className="flex size-11 items-center justify-center rounded-xl border border-border bg-white text-ink disabled:opacity-50"
                >
                  <Minus className="size-4" aria-hidden="true" />
                </button>
                <span
                  className="min-w-8 text-center text-sm font-extrabold text-ink"
                  aria-live="polite"
                >
                  {servings}
                </span>
                <button
                  type="button"
                  aria-label="More servings"
                  onClick={() => setServingsOverride(Math.min(12, servings + 1))}
                  disabled={servings >= 12}
                  className="flex size-11 items-center justify-center rounded-xl border border-border bg-white text-ink disabled:opacity-50"
                >
                  <Plus className="size-4" aria-hidden="true" />
                </button>
              </div>
            }
          />
          <IngredientChecklist
            ingredients={dish.ingredients}
            have={have}
            missing={missing.map((item) => item.name)}
            factor={factor}
          />
          <p className="mt-1.5 text-[11px] text-ink-soft">
            Quantities are scaled for {servings} servings from the original {dish.servings}.
          </p>
        </section>

        <section className="mt-6">
          <SectionHeading title="Method" hint={`${dish.steps.length} steps`} />
          <ol className="space-y-2.5">
            {dish.steps.map((step) => (
              <li
                key={step.n}
                className="flex gap-3 rounded-2xl border border-border bg-white p-3 shadow-card"
              >
                <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-brand-500 text-xs font-extrabold text-white">
                  {step.n}
                </span>
                <p className="text-sm leading-relaxed text-ink">{step.text}</p>
              </li>
            ))}
          </ol>
        </section>

        <section className="mt-6">
          <SectionHeading title="Allergens" hint="Based on the recorded recipe ingredients" />
          <Card className="space-y-2.5 p-3.5">
            <AllergenChips allergens={dish.allergens} />
            <SafetyBanner safe={dish.safety.safe} warnings={dish.safety.warnings} />
          </Card>
        </section>

        <section className="mt-6">
          <SectionHeading title="Estimated nutrition" hint="Per serving" />
          <Card className="p-3.5">
            <NutritionGrid
              nutrition={dish.nutritionPerServing}
              note={`Per serving (recipe makes ${dish.servings}). Source: ${dish.nutritionSource || "estimated from seed ingredient data"}.`}
            />
          </Card>
        </section>

        <section className="mt-6">
          <SectionHeading title="Substitutions" hint="If you are missing something" />
          <Card>
            {dish.substitutions.length > 0 ? (
              <ul className="divide-y divide-border">
                {dish.substitutions.map((item) => (
                  <li key={item.ingredient} className="px-3.5 py-2.5">
                    <p className="text-sm font-bold text-ink">{item.ingredient}</p>
                    <p className="mt-0.5 text-xs text-ink-soft">
                      Try: {item.alternatives.join(", ")}
                    </p>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="px-3.5 py-3 text-xs leading-relaxed text-ink-soft">
                No substitutions recorded for this recipe yet — swap ingredients you already know
                work and keep the method the same.
              </p>
            )}
          </Card>
        </section>

        <div className="mt-6 space-y-2">
          <InfoNote>
            Nutrition and allergen values are estimated from seed ingredient data — a guide, not a
            measurement. Check packaging before relying on them.
          </InfoNote>
          <InfoNote tone="brand">
            <span className="inline-flex flex-wrap items-center gap-1">
              <Sparkles className="size-3" aria-hidden="true" />
              Recipe record: {dish.verification} data, {dish.servings} servings, {dish.cuisine}{" "}
              cuisine.
            </span>
          </InfoNote>
        </div>
      </Screen>
    </AppShell>
  );
}
