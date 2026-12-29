import { Link } from "@tanstack/react-router";
import { AlertTriangle, Clock } from "lucide-react";

import { FoodImage } from "@/components/app/FoodImage";
import { AllergenChips } from "@/components/app/ui";
import type { DishWithSafety } from "@/lib/types";

/** Recipe list card: image, names, cuisine, time, difficulty, allergens, safety. */
export function RecipeCard({ dish }: { dish: DishWithSafety }) {
  const totalMinutes = dish.prepMinutes + dish.cookMinutes;

  return (
    <Link
      to="/recipes/$slug"
      params={{ slug: dish.slug }}
      className="flex gap-3 rounded-2xl border border-border bg-white p-3 shadow-card transition-colors hover:border-brand-300"
    >
      <FoodImage
        imageKey={dish.imageKey}
        alt={dish.name}
        className="size-20 shrink-0"
        rounded="lg"
      />
      <div className="min-w-0 flex-1">
        <div className="flex items-start justify-between gap-2">
          <p className="min-w-0 truncate text-sm font-extrabold text-ink">{dish.name}</p>
          <span className="inline-flex shrink-0 items-center gap-1 text-[11px] font-bold text-brand-700">
            <Clock className="size-3" aria-hidden="true" />
            {totalMinutes} min
          </span>
        </div>
        <p className="font-arabic truncate text-xs text-ink-soft" dir="rtl" lang="ar">
          {dish.nameAr}
        </p>
        <p className="mt-0.5 truncate text-[11px] font-semibold capitalize text-ink-soft">
          {dish.cuisine} · {dish.difficulty} · {dish.servings} servings
        </p>
        <div className="mt-1.5">
          <AllergenChips allergens={dish.allergens} />
        </div>
        {!dish.safety.safe ? (
          <p className="mt-1.5 flex items-start gap-1.5 text-[11px] font-bold leading-snug text-destructive">
            <AlertTriangle className="mt-0.5 size-3 shrink-0" aria-hidden="true" />
            Conflicts with your saved allergies
          </p>
        ) : dish.safety.warnings.length > 0 ? (
          <p className="mt-1.5 flex items-start gap-1.5 text-[11px] font-semibold leading-snug text-amber-900">
            <AlertTriangle className="mt-0.5 size-3 shrink-0" aria-hidden="true" />
            {dish.safety.warnings[0]}
          </p>
        ) : (
          <p className="mt-1.5 text-[11px] font-semibold text-brand-700">
            No recorded conflict with your allergies
          </p>
        )}
      </div>
    </Link>
  );
}
