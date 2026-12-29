import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { AlertTriangle, ArrowRight, ChefHat } from "lucide-react";
import { useState } from "react";

import { FoodImage } from "@/components/app/FoodImage";
import { Chip, EmptyState, ErrorBlock, LoadingBlock, PrimaryButton } from "@/components/app/ui";
import { api } from "@/lib/api";
import { formatDay } from "@/lib/date";
import { errorMessage, useAppMutation } from "@/lib/session";
import { MEAL_SLOTS, SLOT_LABELS, type MealSlot } from "@/lib/types";

/**
 * Inline picker: lists allergy-safe suggestions for one date + slot and adds
 * the chosen dish straight into the plan.
 */
export function SuggestionsPicker({
  date,
  slot: initialSlot,
  onClose,
}: {
  date: string;
  slot: MealSlot;
  onClose: () => void;
}) {
  const [slot, setSlot] = useState<MealSlot>(initialSlot);
  const [addingId, setAddingId] = useState<string | null>(null);

  const query = useQuery({
    queryKey: ["plan-suggestions", slot, date],
    queryFn: () => api.suggestions(slot, date),
  });

  const add = useAppMutation(api.addMeal, {
    successMessage: "Added to your meal plan",
    invalidate: ["plan"],
    onSuccess: () => onClose(),
  });

  const suggestions = query.data?.suggestions ?? [];

  return (
    <div className="mt-2 rounded-2xl border border-brand-200 bg-brand-50/40 p-3">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="text-xs font-extrabold uppercase tracking-wide text-brand-800">
            Add a meal
          </p>
          <p className="mt-0.5 truncate text-[11px] text-ink-soft">
            {formatDay(date)} · suggestions respect your allergies
          </p>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="min-h-11 shrink-0 rounded-lg px-2.5 text-xs font-bold text-ink-soft hover:text-ink"
        >
          Close
        </button>
      </div>

      <div className="mt-2 flex flex-wrap gap-1.5">
        {MEAL_SLOTS.map((option) => (
          <Chip key={option} active={slot === option} onClick={() => setSlot(option)}>
            {SLOT_LABELS[option]}
          </Chip>
        ))}
      </div>

      {query.isLoading && (
        <div className="mt-2">
          <LoadingBlock label="Finding suggestions" rows={2} />
        </div>
      )}
      {query.isError && (
        <div className="mt-2">
          <ErrorBlock message={errorMessage(query.error)} onRetry={() => void query.refetch()} />
        </div>
      )}

      {query.isSuccess && suggestions.length === 0 && (
        <div className="mt-2">
          <EmptyState
            icon={<ChefHat className="size-5" aria-hidden="true" />}
            title="No safe suggestions for this slot"
            body="Nothing in the catalogue fits your saved restrictions right now. Browse the recipe library and pick something yourself."
            action={
              <Link
                to="/recipes"
                className="inline-flex min-h-11 items-center rounded-xl bg-brand-500 px-4 text-xs font-bold text-white"
              >
                Browse recipes
              </Link>
            }
          />
        </div>
      )}

      <ul className="mt-2 space-y-2">
        {suggestions.map(({ dish, reason, missing }) => (
          <li key={dish.id} className="rounded-xl border border-border bg-white p-2.5">
            <div className="flex items-center gap-2.5">
              <FoodImage
                imageKey={dish.imageKey}
                alt={dish.name}
                className="size-12 shrink-0"
                rounded="lg"
              />
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-bold text-ink">{dish.name}</p>
                <p className="truncate text-[11px] text-ink-soft">
                  {reason}
                  {missing.length > 0 ? ` · ${missing.length} missing` : " · nothing missing"}
                </p>
              </div>
              <PrimaryButton
                onClick={() => {
                  setAddingId(dish.id);
                  add.mutate({ date, slot, dishId: dish.id });
                }}
                loading={add.isPending && addingId === dish.id}
                className="min-h-11 shrink-0 px-3 text-xs"
              >
                Add
              </PrimaryButton>
            </div>
            {!dish.safety.safe && (
              <p className="mt-1.5 flex items-start gap-1.5 text-[11px] font-semibold text-destructive">
                <AlertTriangle className="mt-0.5 size-3 shrink-0" aria-hidden="true" />
                Conflicts with your saved allergies
              </p>
            )}
          </li>
        ))}
      </ul>

      <Link
        to="/recipes"
        className="mt-2 inline-flex min-h-11 items-center gap-1 text-xs font-bold text-brand-700"
      >
        Browse all recipes <ArrowRight className="size-3.5" aria-hidden="true" />
      </Link>
    </div>
  );
}
