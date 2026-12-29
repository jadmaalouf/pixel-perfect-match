import { useQuery } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import { CalendarPlus, ChefHat, Plus, Refrigerator, ShoppingBasket } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

import { AppShell } from "@/components/app/AppShell";
import { FoodImage } from "@/components/app/FoodImage";
import {
  Card,
  Chip,
  EmptyState,
  ErrorBlock,
  Field,
  InfoNote,
  LoadingBlock,
  PageHeader,
  PrimaryButton,
  Progress,
  Screen,
  SecondaryButton,
  inputClass,
} from "@/components/app/ui";
import { api } from "@/lib/api";
import { todayISO } from "@/lib/date";
import { errorMessage, useAppMutation, useRequireSession } from "@/lib/session";
import { MEAL_SLOTS, SLOT_LABELS, type CookMatch, type MealSlot } from "@/lib/types";

export const Route = createFileRoute("/kitchen/cook")({
  head: () => ({
    meta: [{ title: "What can I cook? — Caloryn" }],
  }),
  component: CookPage,
});

function MatchCard({ match }: { match: CookMatch }) {
  const [pickerOpen, setPickerOpen] = useState(false);
  const [date, setDate] = useState(todayISO());
  const [slot, setSlot] = useState<MealSlot>(match.dish.mealTypes[0] ?? "dinner");

  const addMissing = useAppMutation(
    (vars: { slug: string; servings: number }) => api.addFromDish(vars.slug, vars.servings),
    {
      invalidate: ["shopping"],
      onSuccess: (data) => {
        if (data.added.length === 0) {
          toast.success("You already have everything for this one");
          return;
        }
        toast.success(
          `${data.added.length} item${data.added.length === 1 ? "" : "s"} added to your shopping list`,
        );
      },
    },
  );

  const addToPlan = useAppMutation(
    (vars: { date: string; slot: MealSlot }) =>
      api.addMeal({
        date: vars.date,
        slot: vars.slot,
        dishId: match.dish.id,
        servings: match.dish.servings,
      }),
    {
      successMessage: "Added to your meal plan",
      invalidate: ["plan", "notifications"],
      onSuccess: () => setPickerOpen(false),
    },
  );

  return (
    <Card as="li" className="overflow-hidden">
      <div className="flex items-start gap-3 p-3">
        <FoodImage
          imageKey={match.dish.imageKey}
          alt={match.dish.name}
          className="size-20 shrink-0"
          rounded="lg"
        />
        <div className="min-w-0 flex-1">
          <p className="text-sm font-extrabold leading-snug text-ink">{match.dish.name}</p>
          <p className="mt-0.5 text-xs text-ink-soft">
            {match.dish.cuisine} · {match.dish.prepMinutes + match.dish.cookMinutes} min ·{" "}
            {match.dish.servings} servings
          </p>
          <div className="mt-2">
            <Progress value={match.matchPercent} label={`${match.matchPercent}% match`} />
          </div>
        </div>
      </div>

      <div className="space-y-3 px-3 pb-3">
        <p className="text-xs leading-relaxed text-ink-soft">{match.reason}</p>

        {match.have.length > 0 && (
          <div>
            <p className="mb-1.5 text-[11px] font-bold uppercase tracking-wide text-brand-700">
              You have ({match.have.length})
            </p>
            <div className="flex flex-wrap gap-1.5">
              {match.have.map((name) => (
                <Chip
                  key={name}
                  as="span"
                  className="border-brand-200 bg-brand-50 px-2.5 py-1 text-[11px] text-brand-800"
                >
                  {name}
                </Chip>
              ))}
            </div>
          </div>
        )}

        {match.missing.length > 0 ? (
          <div>
            <p className="mb-1.5 text-[11px] font-bold uppercase tracking-wide text-ink-soft">
              Still needed ({match.missing.length})
            </p>
            <ul className="space-y-1 rounded-xl bg-surface px-3 py-2">
              {match.missing.map((item) => (
                <li
                  key={item.name}
                  className="flex items-baseline justify-between gap-3 text-xs text-ink"
                >
                  <span className="truncate font-semibold">{item.name}</span>
                  <span className="shrink-0 text-ink-soft">
                    {item.quantity} {item.unit}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        ) : (
          <InfoNote tone="brand">You have everything this recipe needs.</InfoNote>
        )}

        <div className="flex flex-wrap gap-2">
          <Link
            to="/recipes/$slug"
            params={{ slug: match.dish.slug }}
            className="inline-flex min-h-11 flex-1 items-center justify-center gap-1.5 rounded-xl bg-brand-500 px-4 text-sm font-bold text-white transition-colors hover:bg-brand-600"
          >
            Open recipe
          </Link>
          <SecondaryButton
            onClick={() =>
              addMissing.mutate({ slug: match.dish.slug, servings: match.dish.servings })
            }
            disabled={addMissing.isPending}
            className="min-h-11 flex-1 px-3 text-xs"
          >
            <ShoppingBasket className="size-4" aria-hidden="true" />
            {addMissing.isPending ? "Adding…" : "Add missing to list"}
          </SecondaryButton>
          <SecondaryButton
            onClick={() => setPickerOpen((open) => !open)}
            className="min-h-11 flex-1 px-3 text-xs"
          >
            <CalendarPlus className="size-4" aria-hidden="true" />
            Add to meal plan
          </SecondaryButton>
        </div>

        {pickerOpen && (
          <div className="rounded-xl border border-border bg-surface/70 p-3">
            <div className="grid grid-cols-2 gap-2">
              <Field label="Day">
                <input
                  type="date"
                  value={date}
                  onChange={(event) => setDate(event.target.value)}
                  className={`${inputClass} min-h-11 text-xs`}
                />
              </Field>
              <Field label="Meal">
                <select
                  value={slot}
                  onChange={(event) => setSlot(event.target.value as MealSlot)}
                  className={`${inputClass} min-h-11 text-xs`}
                >
                  {MEAL_SLOTS.map((value) => (
                    <option key={value} value={value}>
                      {SLOT_LABELS[value]}
                    </option>
                  ))}
                </select>
              </Field>
            </div>
            <div className="mt-2.5 flex gap-2">
              <PrimaryButton
                full
                className="min-h-11 text-xs"
                loading={addToPlan.isPending}
                onClick={() => {
                  if (!date) {
                    toast.error("Pick a day for this meal");
                    return;
                  }
                  addToPlan.mutate({ date, slot });
                }}
              >
                Add to plan
              </PrimaryButton>
              <SecondaryButton
                full
                className="min-h-11 text-xs"
                onClick={() => setPickerOpen(false)}
              >
                Cancel
              </SecondaryButton>
            </div>
          </div>
        )}
      </div>
    </Card>
  );
}

function CookPage() {
  const { session, loading } = useRequireSession();

  const cookQuery = useQuery({ queryKey: ["cook"], queryFn: api.cook, enabled: Boolean(session) });
  const pantryQuery = useQuery({
    queryKey: ["pantry"],
    queryFn: api.pantry,
    enabled: Boolean(session),
  });

  if (loading || !session) {
    return (
      <AppShell>
        <Screen>
          <LoadingBlock label="Checking your kitchen" rows={4} />
        </Screen>
      </AppShell>
    );
  }

  const matches = cookQuery.data?.matches ?? [];
  const pantryCount = (pantryQuery.data?.items ?? []).filter(
    (item) => item.status !== "finished",
  ).length;
  const pantryEmpty = pantryQuery.isSuccess && pantryCount === 0;

  return (
    <AppShell>
      <Screen>
        <PageHeader
          title="What can I cook?"
          subtitle="Matches come from what is already in your kitchen — fridge, freezer and pantry — so nothing goes to waste."
          back="/kitchen"
        />

        {pantryQuery.isSuccess && pantryCount > 0 && (
          <InfoNote tone="brand">
            Using {pantryCount} ingredient{pantryCount === 1 ? "" : "s"} from your kitchen. Anything
            missing can be added to your shopping list in one tap.
          </InfoNote>
        )}

        <div className="mt-4 space-y-3">
          {pantryQuery.isError && (
            <ErrorBlock
              message={errorMessage(pantryQuery.error)}
              onRetry={() => void pantryQuery.refetch()}
            />
          )}
          {cookQuery.isLoading && <LoadingBlock label="Finding recipes for your pantry" rows={3} />}
          {cookQuery.isError && (
            <ErrorBlock
              message={errorMessage(cookQuery.error)}
              onRetry={() => void cookQuery.refetch()}
            />
          )}

          {pantryEmpty && (
            <EmptyState
              icon={<Refrigerator className="size-5" aria-hidden="true" />}
              title="Your kitchen is empty"
              body="Add a few ingredients you already have and Caloryn will show what you can cook right now."
              action={
                <Link
                  to="/kitchen/item/$id"
                  params={{ id: "new" }}
                  className="inline-flex min-h-12 items-center gap-2 rounded-xl bg-brand-500 px-5 text-sm font-bold text-white"
                >
                  <Plus className="size-4" aria-hidden="true" /> Add an ingredient
                </Link>
              }
            />
          )}

          {!pantryEmpty && cookQuery.isSuccess && matches.length === 0 && (
            <EmptyState
              icon={<ChefHat className="size-5" aria-hidden="true" />}
              title="No matches yet"
              body="Recipes need a few staples to line up. Add basics like rice, lentils, olive oil, onion or eggs and try again."
              action={
                <Link
                  to="/kitchen/item/$id"
                  params={{ id: "new" }}
                  className="inline-flex min-h-12 items-center gap-2 rounded-xl bg-brand-500 px-5 text-sm font-bold text-white"
                >
                  <Plus className="size-4" aria-hidden="true" /> Add a staple
                </Link>
              }
            />
          )}

          {!pantryEmpty && matches.length > 0 && (
            <>
              <div className="flex items-end justify-between gap-3">
                <p className="text-xs font-bold uppercase tracking-wide text-ink-soft">
                  {matches.length} idea{matches.length === 1 ? "" : "s"}, best match first
                </p>
                <Link to="/kitchen" className="text-xs font-bold text-brand-700">
                  My kitchen
                </Link>
              </div>
              <ul className="space-y-3">
                {matches.map((match) => (
                  <MatchCard key={match.dish.id} match={match} />
                ))}
              </ul>
            </>
          )}
        </div>

        <p className="mt-6 rounded-xl bg-surface px-3 py-2.5 text-xs leading-relaxed text-ink-soft">
          Percentages count the ingredients a recipe needs that are already in your kitchen. Check
          freshness before you cook, and follow the recipe for quantities.
        </p>
      </Screen>
    </AppShell>
  );
}
