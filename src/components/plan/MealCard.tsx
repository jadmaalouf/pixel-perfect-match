import { Link } from "@tanstack/react-router";
import { AlertTriangle, ArrowRight, Check, Clock } from "lucide-react";

import { FoodImage } from "@/components/app/FoodImage";
import { SLOT_LABELS, type PlannedMeal } from "@/lib/types";

/** Compact planned-meal card used in the day and week views. */
export function MealCard({ meal, showSlot = true }: { meal: PlannedMeal; showSlot?: boolean }) {
  const totalMinutes = meal.dish.prepMinutes + meal.dish.cookMinutes;
  const safety = meal.dish.safety;
  const warnings = safety.warnings.slice(0, 2);

  return (
    <Link
      to="/plan/meal/$id"
      params={{ id: meal.id }}
      className="block rounded-2xl border border-border bg-white p-3 shadow-card transition-colors hover:border-brand-300"
    >
      <div className="flex items-center gap-3">
        <FoodImage
          imageKey={meal.dish.imageKey}
          alt={meal.dish.name}
          className="size-16 shrink-0"
          rounded="lg"
        />
        <div className="min-w-0 flex-1">
          {showSlot && (
            <p className="text-[11px] font-bold uppercase tracking-wide text-brand-700">
              {SLOT_LABELS[meal.slot]}
            </p>
          )}
          <p className="truncate text-sm font-extrabold text-ink">{meal.dish.name}</p>
          <p className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] text-ink-soft">
            <span className="inline-flex items-center gap-1">
              <Clock className="size-3" aria-hidden="true" />
              {totalMinutes} min
            </span>
            <span aria-hidden="true">·</span>
            <span>
              {meal.servings} {meal.servings === 1 ? "serving" : "servings"}
            </span>
            <span aria-hidden="true">·</span>
            <span>
              {meal.missing.length === 0
                ? "All ingredients ready"
                : `${meal.missing.length} missing`}
            </span>
          </p>
        </div>
        {meal.status === "prepared" ? (
          <span className="inline-flex shrink-0 items-center gap-1 rounded-md bg-brand-50 px-2 py-1 text-[10px] font-bold text-brand-800">
            <Check className="size-3" aria-hidden="true" />
            Prepared
          </span>
        ) : (
          <ArrowRight className="size-4 shrink-0 text-ink-soft" aria-hidden="true" />
        )}
      </div>

      {!safety.safe && (
        <p className="mt-2 flex items-start gap-1.5 rounded-lg bg-destructive/5 px-2 py-1.5 text-[11px] font-semibold leading-snug text-destructive ring-1 ring-destructive/20">
          <AlertTriangle className="mt-0.5 size-3 shrink-0" aria-hidden="true" />
          <span>Conflicts with your saved allergies — check before cooking.</span>
        </p>
      )}
      {safety.safe && warnings.length > 0 && (
        <p className="mt-2 flex items-start gap-1.5 rounded-lg bg-amber-50 px-2 py-1.5 text-[11px] font-semibold leading-snug text-amber-900 ring-1 ring-amber-200">
          <AlertTriangle className="mt-0.5 size-3 shrink-0" aria-hidden="true" />
          <span>{warnings[0]}</span>
        </p>
      )}
      {meal.status === "skipped" && (
        <p className="mt-2 text-[11px] font-semibold text-ink-soft">Marked as skipped</p>
      )}
    </Link>
  );
}
