import { Check, Plus, Trash2 } from "lucide-react";
import { useEffect, useState } from "react";

import { Card, Field, PrimaryButton, SectionHeading, inputClass } from "@/components/app/ui";
import type { ShoppingItem } from "@/lib/types";
import { cn } from "@/lib/utils";

export const SHOPPING_UNITS = ["g", "kg", "ml", "l", "piece", "tbsp", "tsp", "cup", "bunch"];

export function formatQuantity(item: { quantity: number; unit: string }): string {
  return `${Number(item.quantity.toFixed(2))} ${item.unit}`;
}

export function groupByCategory(items: ShoppingItem[]): [string, ShoppingItem[]][] {
  const groups = new Map<string, ShoppingItem[]>();
  for (const item of items) {
    const key = item.category?.trim() || "Other";
    const bucket = groups.get(key);
    if (bucket) bucket.push(item);
    else groups.set(key, [item]);
  }
  return [...groups.entries()].sort((a, b) => a[0].localeCompare(b[0]));
}

export function ShoppingRow({
  item,
  onToggle,
  onDelete,
  busy,
}: {
  item: ShoppingItem;
  onToggle: (item: ShoppingItem) => void;
  onDelete: (id: string) => void;
  busy: boolean;
}) {
  return (
    <li className="flex items-center gap-2 rounded-xl border border-border bg-white p-1.5">
      <button
        type="button"
        role="checkbox"
        aria-checked={item.checked}
        aria-label={`${item.checked ? "Unpick" : "Pick up"} ${item.name}`}
        onClick={() => onToggle(item)}
        disabled={busy}
        className="flex size-11 shrink-0 items-center justify-center rounded-lg disabled:opacity-60"
      >
        <span
          className={cn(
            "flex size-6 items-center justify-center rounded-md border-2 transition-colors",
            item.checked ? "border-brand-500 bg-brand-500 text-white" : "border-input bg-white",
          )}
        >
          {item.checked && <Check className="size-4" aria-hidden="true" />}
        </span>
      </button>
      <div className="min-w-0 flex-1">
        <p
          className={cn(
            "truncate text-sm font-bold",
            item.checked ? "text-ink-soft line-through" : "text-ink",
          )}
        >
          {item.name}
        </p>
        <p className="mt-0.5 text-xs text-ink-soft">
          {formatQuantity(item)}
          {item.note ? ` · ${item.note}` : ""}
        </p>
      </div>
      <button
        type="button"
        onClick={() => onDelete(item.id)}
        disabled={busy}
        aria-label={`Remove ${item.name}`}
        className="flex size-11 shrink-0 items-center justify-center rounded-lg text-ink-soft hover:bg-surface hover:text-destructive disabled:opacity-60"
      >
        <Trash2 className="size-4" aria-hidden="true" />
      </button>
    </li>
  );
}

export function AddShoppingItemForm({
  onAdd,
  pending,
  resetSignal,
}: {
  onAdd: (item: { name: string; quantity: number; unit: string }) => void;
  pending: boolean;
  resetSignal: number;
}) {
  const [draft, setDraft] = useState({ name: "", quantity: "1", unit: "g" });
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setDraft({ name: "", quantity: "1", unit: "g" });
    setError(null);
  }, [resetSignal]);

  return (
    <Card className="mt-3 p-3">
      <SectionHeading title="Add an item" />
      <form
        onSubmit={(event) => {
          event.preventDefault();
          if (!draft.name.trim()) {
            setError("Add a name for this item.");
            return;
          }
          setError(null);
          onAdd({
            name: draft.name.trim(),
            quantity: Number(draft.quantity) || 1,
            unit: draft.unit,
          });
        }}
        className="grid grid-cols-[1fr_auto] items-end gap-2"
      >
        <div className="col-span-2">
          <Field label="Item">
            <input
              value={draft.name}
              onChange={(event) =>
                setDraft((current) => ({ ...current, name: event.target.value }))
              }
              placeholder="What do you need?"
              className={inputClass}
            />
          </Field>
        </div>
        <div className="flex gap-2">
          <div className="w-20">
            <Field label="Qty">
              <input
                type="number"
                inputMode="decimal"
                min="0"
                step="0.1"
                value={draft.quantity}
                onChange={(event) =>
                  setDraft((current) => ({ ...current, quantity: event.target.value }))
                }
                className={inputClass}
              />
            </Field>
          </div>
          <div className="w-24">
            <Field label="Unit">
              <select
                value={draft.unit}
                onChange={(event) =>
                  setDraft((current) => ({ ...current, unit: event.target.value }))
                }
                className={inputClass}
              >
                {SHOPPING_UNITS.map((unit) => (
                  <option key={unit} value={unit}>
                    {unit}
                  </option>
                ))}
              </select>
            </Field>
          </div>
        </div>
        <PrimaryButton type="submit" loading={pending} className="px-4">
          <Plus className="size-4" aria-hidden="true" /> Add
        </PrimaryButton>
      </form>
      {error && (
        <p role="alert" className="mt-2 text-xs font-semibold text-destructive">
          {error}
        </p>
      )}
    </Card>
  );
}
