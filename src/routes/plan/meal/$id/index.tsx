import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import {
  AlertTriangle,
  ArrowLeftRight,
  CalendarDays,
  Check,
  ChefHat,
  Clock,
  ShoppingBasket,
  Trash2,
  Users,
} from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

import { FoodImage } from "@/components/app/FoodImage";
import { AppShell } from "@/components/app/AppShell";
import {
  Card,
  Chip,
  EmptyState,
  ErrorBlock,
  InfoNote,
  LoadingBlock,
  PageHeader,
  PrimaryButton,
  SafetyBanner,
  Screen,
  SecondaryButton,
  SectionHeading,
} from "@/components/app/ui";
import { DateSlotPicker } from "@/components/plan/DateSlotPicker";
import { usePlannedMeal } from "@/components/plan/usePlannedMeal";
import { api } from "@/lib/api";
import { formatDay, relativeDay } from "@/lib/date";
import { errorMessage, useAppMutation, useRequireSession } from "@/lib/session";
import { SLOT_LABELS, type MealSlot } from "@/lib/types";

export const Route = createFileRoute("/plan/meal/$id/")({
  head: () => ({
    meta: [{ title: "Planned meal — Caloryn" }],
  }),
  component: PlannedMealPage,
});

function formatQuantity(value: number): string {
  const rounded = Math.round(value * 10) / 10;
  return Number.isInteger(rounded) ? String(rounded) : rounded.toFixed(1);
}

export function PlannedMealPage() {
  const { id } = Route.useParams();
  const { session, loading } = useRequireSession();
  const navigate = useNavigate();
  const { meal, isLoading, error, notFound, refetch } = usePlannedMeal(id, Boolean(session));
  const [moveOpen, setMoveOpen] = useState(false);
  const [servingsOpen, setServingsOpen] = useState(false);
  const [servings, setServings] = useState(2);

  const setStatus = useAppMutation(
    (status: "planned" | "prepared") => api.updateMeal(id, { status }),
    { successMessage: "Plan updated", invalidate: ["plan", "plan-meal"] },
  );
  const move = useAppMutation(
    (value: { date: string; slot: MealSlot }) =>
      api.updateMeal(id, { date: value.date, slot: value.slot }),
    {
      successMessage: "Meal moved",
      invalidate: ["plan", "plan-meal"],
      onSuccess: () => setMoveOpen(false),
    },
  );
  const saveServings = useAppMutation((value: number) => api.updateMeal(id, { servings: value }), {
    successMessage: "Servings updated",
    invalidate: ["plan", "plan-meal"],
    onSuccess: () => setServingsOpen(false),
  });
  const remove = useAppMutation((mealId: string) => api.deleteMeal(mealId), {
    successMessage: "Removed from your plan",
    invalidate: ["plan", "plan-meal"],
    onSuccess: () => void navigate({ to: "/plan" }),
  });
  const shopping = useAppMutation(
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

  if (loading || !session) {
    return (
      <AppShell>
        <Screen>
          <LoadingBlock label="Opening this meal" rows={3} />
        </Screen>
      </AppShell>
    );
  }

  if (isLoading) {
    return (
      <AppShell>
        <Screen>
          <PageHeader title="Planned meal" back="/plan" />
          <LoadingBlock label="Loading this meal" rows={3} />
        </Screen>
      </AppShell>
    );
  }

  if (notFound) {
    return (
      <AppShell>
        <Screen>
          <PageHeader title="Planned meal" back="/plan" />
          <EmptyState
            icon={<ChefHat className="size-5" aria-hidden="true" />}
            title="This meal is no longer in your plan"
            body="It may have been removed or replaced. Your other meals are still where you left them."
            action={
              <Link
                to="/plan"
                className="inline-flex min-h-11 items-center rounded-xl bg-brand-500 px-4 text-sm font-bold text-white"
              >
                Back to the plan
              </Link>
            }
          />
        </Screen>
      </AppShell>
    );
  }

  if (error || !meal) {
    return (
      <AppShell>
        <Screen>
          <PageHeader title="Planned meal" back="/plan" />
          <ErrorBlock message={errorMessage(error)} onRetry={() => void refetch()} />
        </Screen>
      </AppShell>
    );
  }

  const dish = meal.dish;
  const totalMinutes = dish.prepMinutes + dish.cookMinutes;
  const factor = meal.servings / dish.servings;
  const missingNames = new Set(meal.missing.map((item) => item.name));
  const prepared = meal.status === "prepared";

  return (
    <AppShell>
      <Screen>
        <PageHeader
          title="Planned meal"
          subtitle={`${relativeDay(meal.date)} · ${formatDay(meal.date, { day: "numeric", month: "long" })} · ${SLOT_LABELS[meal.slot]}`}
          back="/plan"
        />

        <FoodImage imageKey={dish.imageKey} alt={dish.name} className="h-44 w-full" />

        <div className="mt-3">
          <h2 className="text-xl font-extrabold leading-tight text-ink">{dish.name}</h2>
          <p className="font-arabic mt-0.5 text-base text-ink-soft" dir="rtl" lang="ar">
            {dish.nameAr}
          </p>
          <p className="mt-2 text-sm leading-relaxed text-ink-soft">{dish.description}</p>
        </div>

        <div className="mt-3 flex flex-wrap gap-1.5">
          <Chip as="span">
            <CalendarDays className="size-3.5" aria-hidden="true" />
            {formatDay(meal.date)}
          </Chip>
          <Chip as="span">{SLOT_LABELS[meal.slot]}</Chip>
          <Chip as="span">
            <Users className="size-3.5" aria-hidden="true" />
            {meal.servings} {meal.servings === 1 ? "serving" : "servings"}
          </Chip>
          <Chip as="span">
            <Clock className="size-3.5" aria-hidden="true" />
            {totalMinutes} min
          </Chip>
          {prepared && (
            <Chip as="span" className="border-brand-200 bg-brand-50 text-brand-800">
              <Check className="size-3.5" aria-hidden="true" />
              Prepared
            </Chip>
          )}
        </div>

        <div className="mt-3">
          <SafetyBanner safe={dish.safety.safe} warnings={dish.safety.warnings} />
        </div>

        <section className="mt-5">
          <SectionHeading
            title="Ingredients"
            hint={
              meal.missing.length === 0
                ? `All ${dish.ingredients.length} ingredients are in your kitchen`
                : `${meal.haveCount} in your kitchen · ${meal.missing.length} to buy`
            }
          />
          <Card className="divide-y divide-border">
            <ul>
              {dish.ingredients.map((ingredient) => {
                const missing = missingNames.has(ingredient.name);
                return (
                  <li
                    key={`${ingredient.ingredientId}-${ingredient.name}`}
                    className="flex items-start gap-2.5 px-3.5 py-2.5"
                  >
                    <span
                      className={
                        missing
                          ? "mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full bg-amber-50 text-amber-900"
                          : "mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full bg-brand-50 text-brand-700"
                      }
                    >
                      {missing ? (
                        <AlertTriangle className="size-3" aria-hidden="true" />
                      ) : (
                        <Check className="size-3" aria-hidden="true" />
                      )}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-semibold text-ink">
                        {ingredient.name}
                        {ingredient.optional && (
                          <span className="text-xs font-normal text-ink-soft"> (optional)</span>
                        )}
                      </p>
                      <p className="text-[11px] text-ink-soft">
                        {formatQuantity(ingredient.quantity * factor)} {ingredient.unit}
                      </p>
                    </div>
                    <span
                      className={
                        missing
                          ? "shrink-0 text-[11px] font-bold text-amber-900"
                          : "shrink-0 text-[11px] font-bold text-brand-700"
                      }
                    >
                      {missing ? "Missing" : "Have"}
                    </span>
                  </li>
                );
              })}
            </ul>
          </Card>
        </section>

        <div className="mt-3">
          <InfoNote tone="brand">
            Why this meal: {meal.reason}. Preparation takes about {totalMinutes} minutes.
          </InfoNote>
        </div>

        <section className="mt-5">
          <SectionHeading title="Actions" hint="Everything here is optional" />
          <div className="grid gap-2 sm:grid-cols-2">
            <PrimaryButton
              onClick={() => setStatus.mutate(prepared ? "planned" : "prepared")}
              loading={setStatus.isPending}
            >
              <Check className="size-4" aria-hidden="true" />
              {prepared ? "Mark as not prepared" : "Mark prepared"}
            </PrimaryButton>
            <SecondaryButton onClick={() => setMoveOpen((open) => !open)}>
              <CalendarDays className="size-4" aria-hidden="true" />
              Move to another day
            </SecondaryButton>
            <SecondaryButton
              onClick={() => {
                setServings(meal.servings);
                setServingsOpen((open) => !open);
              }}
            >
              <Users className="size-4" aria-hidden="true" />
              Change servings
            </SecondaryButton>
            <Link
              to="/plan/meal/$id/replace"
              params={{ id: meal.id }}
              className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl border border-border bg-white px-5 text-sm font-bold text-ink transition-colors hover:border-brand-300 hover:bg-brand-50"
            >
              <ArrowLeftRight className="size-4" aria-hidden="true" />
              Replace meal
            </Link>
            <Link
              to="/recipes/$slug"
              params={{ slug: dish.slug }}
              className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl border border-border bg-white px-5 text-sm font-bold text-ink transition-colors hover:border-brand-300 hover:bg-brand-50"
            >
              <ChefHat className="size-4" aria-hidden="true" />
              Open recipe
            </Link>
            <SecondaryButton
              onClick={() => shopping.mutate({ dishId: dish.id, servings: meal.servings })}
              disabled={shopping.isPending}
            >
              <ShoppingBasket className="size-4" aria-hidden="true" />
              {shopping.isPending ? "Adding…" : "Add missing to shopping list"}
            </SecondaryButton>
          </div>

          {moveOpen && (
            <DateSlotPicker
              initialDate={meal.date}
              initialSlot={meal.slot}
              submitLabel="Move meal"
              submitting={move.isPending}
              onSubmit={(value) => move.mutate(value)}
              onCancel={() => setMoveOpen(false)}
            />
          )}

          {servingsOpen && (
            <div className="mt-3 rounded-2xl border border-brand-200 bg-brand-50/50 p-3">
              <p className="text-xs font-bold uppercase tracking-wide text-ink-soft">Servings</p>
              <div className="mt-2 flex items-center gap-3">
                <button
                  type="button"
                  aria-label="Fewer servings"
                  onClick={() => setServings((value) => Math.max(1, value - 1))}
                  className="flex size-11 items-center justify-center rounded-xl border border-border bg-white text-lg font-bold text-ink"
                >
                  −
                </button>
                <span
                  className="min-w-12 text-center text-lg font-extrabold text-ink"
                  aria-live="polite"
                >
                  {servings}
                </span>
                <button
                  type="button"
                  aria-label="More servings"
                  onClick={() => setServings((value) => Math.min(12, value + 1))}
                  className="flex size-11 items-center justify-center rounded-xl border border-border bg-white text-lg font-bold text-ink"
                >
                  +
                </button>
                <PrimaryButton
                  onClick={() => saveServings.mutate(servings)}
                  loading={saveServings.isPending}
                  className="ml-auto"
                >
                  Save
                </PrimaryButton>
              </div>
            </div>
          )}
        </section>

        <div className="mt-6">
          <button
            type="button"
            onClick={() => remove.mutate(meal.id)}
            disabled={remove.isPending}
            className="inline-flex min-h-11 items-center gap-2 rounded-xl px-2 text-sm font-bold text-destructive disabled:opacity-60"
          >
            <Trash2 className="size-4" aria-hidden="true" />
            {remove.isPending ? "Removing…" : "Remove from plan"}
          </button>
          <p className="mt-1 text-[11px] leading-relaxed text-ink-soft">
            Removing only clears this slot — the recipe stays in your library.
          </p>
        </div>
      </Screen>
    </AppShell>
  );
}
