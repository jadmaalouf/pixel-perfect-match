import { useQuery } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { ChevronLeft, ChevronRight, Plus, ShoppingBasket, Sparkles } from "lucide-react";
import { useMemo, useState } from "react";
import { toast } from "sonner";

import { AppShell } from "@/components/app/AppShell";
import {
  Card,
  Chip,
  ErrorBlock,
  InfoNote,
  LoadingBlock,
  PageHeader,
  PrimaryButton,
  Screen,
  SecondaryButton,
  SectionHeading,
} from "@/components/app/ui";
import { MealCard } from "@/components/plan/MealCard";
import { MonthGrid } from "@/components/plan/MonthGrid";
import { SuggestionsPicker } from "@/components/plan/SuggestionsPicker";
import { api } from "@/lib/api";
import {
  addDays,
  dayNumber,
  formatDay,
  monthLabel,
  parseDate,
  relativeDay,
  startOfMonthGrid,
  todayISO,
  weekdayShort,
} from "@/lib/date";
import { errorMessage, useAppMutation, useRequireSession } from "@/lib/session";
import { MEAL_SLOTS, SLOT_LABELS, type MealSlot, type PlannedMeal } from "@/lib/types";

export const Route = createFileRoute("/plan/")({
  head: () => ({
    meta: [{ title: "Meal plan — Caloryn" }],
  }),
  component: PlanPage,
});

type PlanView = "day" | "week" | "month";

const VIEWS: { id: PlanView; label: string }[] = [
  { id: "day", label: "Day" },
  { id: "week", label: "Week" },
  { id: "month", label: "Month" },
];

function iso(date: Date): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

function startOfWeek(date: string): string {
  const index = (parseDate(date).getDay() + 6) % 7;
  return addDays(date, -index);
}

function shiftAnchor(anchor: string, view: PlanView, direction: number): string {
  if (view === "day") return addDays(anchor, direction);
  if (view === "week") return addDays(anchor, direction * 7);
  const date = parseDate(anchor);
  return iso(new Date(date.getFullYear(), date.getMonth() + direction, 1));
}

function rangeFor(anchor: string, view: PlanView): { from: string; to: string; days: string[] } {
  if (view === "day") return { from: anchor, to: anchor, days: [anchor] };
  if (view === "week") {
    const from = startOfWeek(anchor);
    return {
      from,
      to: addDays(from, 6),
      days: Array.from({ length: 7 }, (_, index) => addDays(from, index)),
    };
  }
  const date = parseDate(anchor);
  const grid = startOfMonthGrid(date.getFullYear(), date.getMonth());
  return { from: grid[0] ?? anchor, to: grid[grid.length - 1] ?? anchor, days: grid };
}

function firstFreeSlot(meals: PlannedMeal[]): MealSlot {
  const used = new Set(meals.map((meal) => meal.slot));
  return MEAL_SLOTS.find((slot) => !used.has(slot)) ?? "dinner";
}

export function PlanPage() {
  const { session, loading } = useRequireSession();
  const [view, setView] = useState<PlanView>("week");
  const [anchor, setAnchor] = useState(todayISO());
  const [picker, setPicker] = useState<{ date: string; slot: MealSlot } | null>(null);
  const today = todayISO();

  const range = useMemo(() => rangeFor(anchor, view), [anchor, view]);

  const planQuery = useQuery({
    queryKey: ["plan", range.from, range.to],
    queryFn: () => api.plan(range.from, range.to),
    enabled: Boolean(session),
  });

  const shoppingWeek = useMemo(() => {
    const start = startOfWeek(
      view === "month" && !range.days.includes(today) ? range.from : anchor,
    );
    return { from: start, to: addDays(start, 6) };
  }, [anchor, range, view, today]);

  const generate = useAppMutation((days: number) => api.generatePlan(todayISO(), days), {
    invalidate: ["plan"],
    onSuccess: (data) => {
      if (data.created > 0) toast.success(`${data.created} meals added to your week`);
      else toast.success("Your week is already planned — nothing new to add");
    },
  });

  const shopping = useAppMutation(
    (week: { from: string; to: string }) => api.addFromPlan(week.from, week.to),
    {
      invalidate: ["shopping"],
      onSuccess: (data) => {
        if (data.added.length > 0)
          toast.success(`${data.added.length} ingredients added to your shopping list`);
        else toast.success("Nothing missing in this week — your kitchen has it all");
      },
    },
  );

  const byDate = useMemo(() => {
    const map = new Map<string, PlannedMeal[]>();
    for (const meal of planQuery.data?.meals ?? []) {
      const list = map.get(meal.date);
      if (list) list.push(meal);
      else map.set(meal.date, [meal]);
    }
    return map;
  }, [planQuery.data]);

  if (loading || !session) {
    return (
      <AppShell>
        <Screen>
          <LoadingBlock label="Opening your meal plan" rows={4} />
        </Screen>
      </AppShell>
    );
  }

  const mealsOn = (date: string) => byDate.get(date) ?? [];
  const totalMeals = planQuery.data?.meals.length ?? 0;

  const periodLabel =
    view === "day"
      ? formatDay(anchor, { weekday: "long", day: "numeric", month: "long" })
      : view === "week"
        ? `${formatDay(range.from, { day: "numeric", month: "short" })} – ${formatDay(range.to, { day: "numeric", month: "short" })}`
        : monthLabel(parseDate(anchor).getFullYear(), parseDate(anchor).getMonth());

  const monthOf = parseDate(anchor).getMonth();

  return (
    <AppShell>
      <Screen>
        <PageHeader
          title="Meal plan"
          subtitle="Flexible 30 days — move, swap or skip anything whenever life changes."
        />

        <div className="flex flex-wrap gap-1.5" role="group" aria-label="Plan view">
          {VIEWS.map((option) => (
            <Chip key={option.id} active={view === option.id} onClick={() => setView(option.id)}>
              {option.label}
            </Chip>
          ))}
        </div>

        <div className="mt-3 flex items-center justify-between gap-2 rounded-2xl border border-border bg-white p-1.5 shadow-card">
          <button
            type="button"
            aria-label="Previous period"
            onClick={() => setAnchor((current) => shiftAnchor(current, view, -1))}
            className="flex size-11 shrink-0 items-center justify-center rounded-xl text-ink transition-colors hover:bg-surface"
          >
            <ChevronLeft className="size-5" aria-hidden="true" />
          </button>
          <div className="min-w-0 text-center">
            <p className="truncate text-sm font-extrabold text-ink">{periodLabel}</p>
            <button
              type="button"
              onClick={() => setAnchor(today)}
              className="mt-0.5 text-[11px] font-bold text-brand-700 underline-offset-2 hover:underline"
            >
              Jump to today
            </button>
          </div>
          <button
            type="button"
            aria-label="Next period"
            onClick={() => setAnchor((current) => shiftAnchor(current, view, 1))}
            className="flex size-11 shrink-0 items-center justify-center rounded-xl text-ink transition-colors hover:bg-surface"
          >
            <ChevronRight className="size-5" aria-hidden="true" />
          </button>
        </div>

        <div className="mt-3 grid gap-2 sm:grid-cols-2">
          <PrimaryButton onClick={() => generate.mutate(7)} loading={generate.isPending}>
            <Sparkles className="size-4" aria-hidden="true" />
            Plan the week for me
          </PrimaryButton>
          <SecondaryButton
            onClick={() => shopping.mutate(shoppingWeek)}
            disabled={shopping.isPending}
          >
            <ShoppingBasket className="size-4" aria-hidden="true" />
            {shopping.isPending ? "Adding…" : "Add missing to shopping list"}
          </SecondaryButton>
        </div>

        <div className="mt-3">
          <InfoNote tone="brand">
            Your plan is a suggestion, not a rule. Every meal can be moved, replaced or skipped —
            nothing is locked.
          </InfoNote>
        </div>

        {planQuery.isLoading && (
          <div className="mt-4">
            <LoadingBlock label="Loading your plan" rows={4} />
          </div>
        )}
        {planQuery.isError && (
          <div className="mt-4">
            <ErrorBlock
              message={errorMessage(planQuery.error)}
              onRetry={() => void planQuery.refetch()}
            />
          </div>
        )}

        {planQuery.isSuccess && (
          <>
            <p className="mt-4 text-[11px] font-bold uppercase tracking-wide text-ink-soft">
              {totalMeals === 0
                ? "No meals in this range yet"
                : `${totalMeals} meal${totalMeals === 1 ? "" : "s"} in view`}
            </p>

            {view === "day" && (
              <div className="mt-3 space-y-4">
                {MEAL_SLOTS.map((slot) => {
                  const slotMeals = mealsOn(anchor).filter((meal) => meal.slot === slot);
                  const pickerOpen = picker?.date === anchor && picker.slot === slot;
                  return (
                    <section key={slot}>
                      <SectionHeading
                        title={SLOT_LABELS[slot]}
                        hint={
                          slotMeals.length > 0
                            ? `${slotMeals.length} planned`
                            : "Nothing planned yet"
                        }
                      />
                      <div className="space-y-2">
                        {slotMeals.map((meal) => (
                          <MealCard key={meal.id} meal={meal} showSlot={false} />
                        ))}
                        {slotMeals.length === 0 && !pickerOpen && (
                          <button
                            type="button"
                            onClick={() => setPicker({ date: anchor, slot })}
                            className="flex min-h-12 w-full items-center justify-center gap-1.5 rounded-2xl border border-dashed border-border bg-surface/50 px-3 text-xs font-bold text-brand-700 transition-colors hover:border-brand-300 hover:bg-brand-50"
                          >
                            <Plus className="size-4" aria-hidden="true" />
                            Add {SLOT_LABELS[slot].toLowerCase()}
                          </button>
                        )}
                        {pickerOpen && (
                          <SuggestionsPicker
                            date={anchor}
                            slot={slot}
                            onClose={() => setPicker(null)}
                          />
                        )}
                      </div>
                    </section>
                  );
                })}
              </div>
            )}

            {view === "week" && (
              <div className="mt-3 space-y-3">
                {range.days.map((date) => {
                  const dayMeals = mealsOn(date);
                  return (
                    <Card key={date} className="p-3">
                      <div className="flex items-center justify-between gap-2">
                        <div className="min-w-0">
                          <p className="text-sm font-extrabold text-ink">
                            {weekdayShort(date)}{" "}
                            <span className="font-semibold text-ink-soft">{dayNumber(date)}</span>
                          </p>
                          <p className="truncate text-[11px] text-ink-soft">
                            {relativeDay(date)} ·{" "}
                            {dayMeals.length === 0
                              ? "no meals"
                              : `${dayMeals.length} meal${dayMeals.length === 1 ? "" : "s"}`}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => setPicker({ date, slot: firstFreeSlot(dayMeals) })}
                          className="inline-flex min-h-11 shrink-0 items-center gap-1 rounded-xl border border-border bg-white px-3 text-xs font-bold text-brand-700 transition-colors hover:border-brand-300 hover:bg-brand-50"
                        >
                          <Plus className="size-3.5" aria-hidden="true" />
                          Add
                        </button>
                      </div>

                      {dayMeals.length > 0 ? (
                        <ul className="mt-2 space-y-2">
                          {dayMeals.map((meal) => (
                            <li key={meal.id}>
                              <MealCard meal={meal} />
                            </li>
                          ))}
                        </ul>
                      ) : (
                        <p className="mt-2 rounded-xl border border-dashed border-border bg-surface/50 px-3 py-3 text-xs leading-relaxed text-ink-soft">
                          Nothing planned — add a meal, or let Caloryn fill the week for you.
                        </p>
                      )}

                      {picker?.date === date && (
                        <SuggestionsPicker
                          date={date}
                          slot={picker.slot}
                          onClose={() => setPicker(null)}
                        />
                      )}
                    </Card>
                  );
                })}
              </div>
            )}

            {view === "month" && (
              <div className="mt-3">
                <MonthGrid
                  days={range.days}
                  monthIndex={monthOf}
                  today={today}
                  countFor={(date) => mealsOn(date).length}
                  onSelectDay={(date) => {
                    setAnchor(date);
                    setView("day");
                  }}
                />
              </div>
            )}
          </>
        )}
      </Screen>
    </AppShell>
  );
}
