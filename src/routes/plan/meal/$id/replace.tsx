import { useQuery } from "@tanstack/react-query";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { AlertTriangle, ArrowLeftRight, ChefHat, Clock } from "lucide-react";
import { useState } from "react";

import { FoodImage } from "@/components/app/FoodImage";
import { AppShell } from "@/components/app/AppShell";
import {
  Chip,
  EmptyState,
  ErrorBlock,
  InfoNote,
  LoadingBlock,
  PageHeader,
  PrimaryButton,
  SafetyBanner,
  Screen,
  SectionHeading,
} from "@/components/app/ui";
import { usePlannedMeal } from "@/components/plan/usePlannedMeal";
import { ApiError, api } from "@/lib/api";
import { formatDay } from "@/lib/date";
import { errorMessage, useAppMutation, useRequireSession } from "@/lib/session";
import { SLOT_LABELS } from "@/lib/types";

export const Route = createFileRoute("/plan/meal/$id/replace")({
  head: () => ({
    meta: [{ title: "Replace a planned meal — Caloryn" }],
  }),
  component: ReplaceMealPage,
});

export function ReplaceMealPage() {
  const { id } = Route.useParams();
  const { session, loading } = useRequireSession();
  const navigate = useNavigate();
  const { meal, isLoading, error, notFound, refetch } = usePlannedMeal(id, Boolean(session));
  const [usingId, setUsingId] = useState<string | null>(null);

  const suggestions = useQuery({
    queryKey: ["plan-suggestions", meal?.slot ?? "lunch", meal?.date ?? "", id],
    queryFn: async () => {
      if (!meal) throw new ApiError("This planned meal is no longer in your plan.", 404);
      const result = await api.suggestions(meal.slot, meal.date);
      return result.suggestions.filter((item) => item.dish.id !== meal.dish.id);
    },
    enabled: Boolean(session && meal),
  });

  const useMeal = useAppMutation((dishId: string) => api.updateMeal(id, { dishId }), {
    successMessage: "Meal replaced",
    invalidate: ["plan", "plan-meal"],
    onSuccess: () => void navigate({ to: "/plan/meal/$id", params: { id } }),
  });

  if (loading || !session) {
    return (
      <AppShell>
        <Screen>
          <LoadingBlock label="Loading alternatives" rows={3} />
        </Screen>
      </AppShell>
    );
  }

  if (isLoading) {
    return (
      <AppShell>
        <Screen>
          <PageHeader title="Replace meal" back="/plan" />
          <LoadingBlock label="Loading alternatives" rows={3} />
        </Screen>
      </AppShell>
    );
  }

  if (notFound) {
    return (
      <AppShell>
        <Screen>
          <PageHeader title="Replace meal" back="/plan" />
          <EmptyState
            icon={<ChefHat className="size-5" aria-hidden="true" />}
            title="This meal is no longer in your plan"
            body="It may have been removed already. Add a new meal from the plan instead."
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
          <PageHeader title="Replace meal" back="/plan" />
          <ErrorBlock message={errorMessage(error)} onRetry={() => void refetch()} />
        </Screen>
      </AppShell>
    );
  }

  const options = suggestions.data ?? [];

  return (
    <AppShell>
      <Screen>
        <PageHeader
          title="Replace meal"
          subtitle={`Swap ${meal.dish.name} on ${formatDay(meal.date)} · ${SLOT_LABELS[meal.slot]}`}
          back="/plan"
        />

        <div className="mb-3">
          <InfoNote tone="brand">
            These suggestions respect your saved allergies, restrictions and cuisines, and avoid
            repeating meals you already have nearby.
          </InfoNote>
        </div>

        {suggestions.isLoading && <LoadingBlock label="Finding alternatives" rows={3} />}
        {suggestions.isError && (
          <ErrorBlock
            message={errorMessage(suggestions.error)}
            onRetry={() => void suggestions.refetch()}
          />
        )}

        {suggestions.isSuccess && options.length === 0 && (
          <EmptyState
            icon={<ChefHat className="size-5" aria-hidden="true" />}
            title="No other safe options for this slot"
            body="Nothing else in the catalogue fits this slot and your restrictions. You can browse the library and pick something yourself."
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

        {options.length > 0 && (
          <section>
            <SectionHeading
              title="Alternatives"
              hint={`${options.length} option${options.length === 1 ? "" : "s"} for ${SLOT_LABELS[meal.slot].toLowerCase()}`}
            />
            <ul className="space-y-2.5">
              {options.map(({ dish, reason, missing }) => (
                <li
                  key={dish.id}
                  className="rounded-2xl border border-border bg-white p-3 shadow-card"
                >
                  <div className="flex items-start gap-3">
                    <FoodImage
                      imageKey={dish.imageKey}
                      alt={dish.name}
                      className="size-16 shrink-0"
                      rounded="lg"
                    />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-extrabold text-ink">{dish.name}</p>
                      <p className="font-arabic truncate text-xs text-ink-soft" dir="rtl" lang="ar">
                        {dish.nameAr}
                      </p>
                      <p className="mt-1 text-[11px] leading-relaxed text-ink-soft">{reason}</p>
                      <div className="mt-1.5 flex flex-wrap gap-1.5">
                        <Chip as="span" className="px-2 py-1 text-[11px]">
                          <Clock className="size-3" aria-hidden="true" />
                          {dish.prepMinutes + dish.cookMinutes} min
                        </Chip>
                        <Chip as="span" className="px-2 py-1 text-[11px]">
                          {missing.length === 0 ? "Nothing missing" : `${missing.length} missing`}
                        </Chip>
                      </div>
                    </div>
                  </div>

                  <div className="mt-2">
                    <SafetyBanner safe={dish.safety.safe} warnings={dish.safety.warnings} compact />
                  </div>

                  {missing.length > 0 && (
                    <p className="mt-1.5 flex items-start gap-1.5 text-[11px] text-ink-soft">
                      <AlertTriangle className="mt-0.5 size-3 shrink-0" aria-hidden="true" />
                      <span>Missing: {missing.map((item) => item.name).join(", ")}</span>
                    </p>
                  )}

                  <div className="mt-2 flex items-center gap-2">
                    <PrimaryButton
                      onClick={() => {
                        setUsingId(dish.id);
                        useMeal.mutate(dish.id);
                      }}
                      loading={useMeal.isPending && usingId === dish.id}
                      className="min-h-11 flex-1 text-xs"
                    >
                      <ArrowLeftRight className="size-3.5" aria-hidden="true" />
                      Use this meal
                    </PrimaryButton>
                    <Link
                      to="/recipes/$slug"
                      params={{ slug: dish.slug }}
                      className="inline-flex min-h-11 items-center rounded-xl border border-border bg-white px-3 text-xs font-bold text-ink"
                    >
                      Recipe
                    </Link>
                  </div>
                </li>
              ))}
            </ul>
          </section>
        )}
      </Screen>
    </AppShell>
  );
}
