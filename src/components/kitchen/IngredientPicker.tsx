import { useQuery } from "@tanstack/react-query";
import { Search, X } from "lucide-react";
import { useState } from "react";

import { FoodImage } from "@/components/app/FoodImage";
import { ErrorBlock, Field, InfoNote, LoadingBlock } from "@/components/app/ui";
import { api } from "@/lib/api";
import { errorMessage } from "@/lib/session";
import { CATEGORY_LABELS, type Ingredient, type IngredientCategory } from "@/lib/types";

import { useDebouncedValue } from "./pantry";

export interface PickedIngredient {
  id: string;
  name: string;
  category: IngredientCategory;
  imageKey: string;
}

/**
 * Catalogue search for pantry items. Picking a canonical ingredient gives the
 * item a stable id, category and artwork so recipe matching stays accurate.
 */
export function IngredientPicker({
  selected,
  onPick,
  onUnlink,
}: {
  selected: { ingredientId: string | null; name: string; imageKey: string };
  onPick: (ingredient: PickedIngredient) => void;
  onUnlink: () => void;
}) {
  const [search, setSearch] = useState("");
  const debounced = useDebouncedValue(search);
  const query = debounced.trim();

  const catalogQuery = useQuery({
    queryKey: ["catalog", "ingredients", query],
    queryFn: () => api.catalog({ q: query, type: "ingredients" }),
    enabled: query.length >= 2,
    staleTime: 60_000,
  });

  const suggestions: Ingredient[] = catalogQuery.data?.ingredients ?? [];

  return (
    <div className="space-y-3">
      <Field label="Ingredient" hint="Start typing — for example “tomato” or “lentils”.">
        <div className="flex items-center gap-2 rounded-xl border border-input bg-white px-3 focus-within:border-brand-400 focus-within:ring-2 focus-within:ring-brand-200">
          <Search className="size-4 shrink-0 text-ink-soft" aria-hidden="true" />
          <input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search ingredients"
            className="min-h-12 w-full bg-transparent text-sm text-ink outline-none placeholder:text-ink-soft/70"
          />
          {search && (
            <button
              type="button"
              onClick={() => setSearch("")}
              aria-label="Clear search"
              className="flex size-11 items-center justify-center text-ink-soft"
            >
              <X className="size-4" aria-hidden="true" />
            </button>
          )}
        </div>
      </Field>

      {query.length >= 2 && catalogQuery.isLoading && (
        <LoadingBlock label="Searching the catalogue" rows={2} />
      )}
      {query.length >= 2 && catalogQuery.isError && (
        <ErrorBlock
          message={errorMessage(catalogQuery.error)}
          onRetry={() => void catalogQuery.refetch()}
        />
      )}
      {query.length >= 2 && catalogQuery.isSuccess && suggestions.length === 0 && (
        <InfoNote>
          No catalogue match for “{query.trim()}”. Switch to “I can&apos;t find it” to add it as a
          custom entry.
        </InfoNote>
      )}

      {suggestions.length > 0 && (
        <ul className="max-h-64 space-y-1.5 overflow-y-auto">
          {suggestions.map((ingredient) => {
            const active = selected.ingredientId === ingredient.id;
            return (
              <li key={ingredient.id}>
                <button
                  type="button"
                  onClick={() => {
                    onPick({
                      id: ingredient.id,
                      name: ingredient.name,
                      category: ingredient.category,
                      imageKey: ingredient.imageKey,
                    });
                    setSearch("");
                  }}
                  aria-pressed={active}
                  className={
                    active
                      ? "flex min-h-12 w-full items-center gap-3 rounded-xl border border-brand-300 bg-brand-50 p-2 text-left"
                      : "flex min-h-12 w-full items-center gap-3 rounded-xl border border-border bg-white p-2 text-left hover:bg-surface"
                  }
                >
                  <FoodImage
                    imageKey={ingredient.imageKey}
                    alt={ingredient.name}
                    className="size-10 shrink-0"
                    rounded="lg"
                  />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-bold text-ink">
                      {ingredient.name}
                    </span>
                    <span className="block truncate text-xs text-ink-soft">
                      {CATEGORY_LABELS[ingredient.category]}
                    </span>
                  </span>
                  {active && (
                    <span className="shrink-0 text-xs font-bold text-brand-700">Selected</span>
                  )}
                </button>
              </li>
            );
          })}
        </ul>
      )}

      {selected.ingredientId && (
        <div className="flex items-center gap-3 rounded-xl bg-surface p-2.5">
          <FoodImage
            imageKey={selected.imageKey}
            alt={selected.name}
            className="size-12 shrink-0"
            rounded="lg"
          />
          <div className="min-w-0 flex-1">
            <p className="text-[11px] font-bold uppercase tracking-wide text-brand-700">
              Linked to catalogue
            </p>
            <p className="truncate text-sm font-bold text-ink">{selected.name}</p>
          </div>
          <button
            type="button"
            onClick={onUnlink}
            className="min-h-11 shrink-0 rounded-lg border border-border bg-white px-3 text-xs font-bold text-ink"
          >
            Unlink
          </button>
        </div>
      )}
    </div>
  );
}
