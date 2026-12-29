import { AlertTriangle, Check } from "lucide-react";

import { Card } from "@/components/app/ui";
import type { DishIngredient } from "@/lib/types";

function formatQuantity(value: number): string {
  const rounded = Math.round(value * 10) / 10;
  return Number.isInteger(rounded) ? String(rounded) : rounded.toFixed(1);
}

/** Ingredient checklist with kitchen have/missing state and scaled quantities. */
export function IngredientChecklist({
  ingredients,
  have,
  missing,
  factor,
}: {
  ingredients: DishIngredient[];
  have: string[];
  missing: string[];
  factor: number;
}) {
  const haveSet = new Set(have);
  const missingSet = new Set(missing);

  return (
    <Card>
      <ul className="divide-y divide-border">
        {ingredients.map((ingredient) => {
          const isMissing = missingSet.has(ingredient.name);
          const inKitchen = haveSet.has(ingredient.name) && !isMissing;
          return (
            <li
              key={`${ingredient.ingredientId}-${ingredient.name}`}
              className="flex items-start gap-2.5 px-3.5 py-2.5"
            >
              <span
                className={
                  inKitchen
                    ? "mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full bg-brand-50 text-brand-700"
                    : "mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full bg-amber-50 text-amber-900"
                }
              >
                {inKitchen ? (
                  <Check className="size-3" aria-hidden="true" />
                ) : (
                  <AlertTriangle className="size-3" aria-hidden="true" />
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
                  inKitchen
                    ? "shrink-0 text-[11px] font-bold text-brand-700"
                    : "shrink-0 text-[11px] font-bold text-amber-900"
                }
              >
                {inKitchen ? "Have" : "Missing"}
              </span>
            </li>
          );
        })}
      </ul>
    </Card>
  );
}
