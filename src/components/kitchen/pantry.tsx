import { Link } from "@tanstack/react-router";
import { CheckCircle2, Pencil, Trash2, Utensils } from "lucide-react";
import { useEffect, useState, type ReactNode } from "react";

import { FoodImage } from "@/components/app/FoodImage";
import { Card } from "@/components/app/ui";
import { daysUntil, formatDay } from "@/lib/date";
import { CATEGORY_LABELS, type PantryItem } from "@/lib/types";
import { cn } from "@/lib/utils";

/** Shared pantry presentation helpers — one expiry language across kitchen screens. */

export const LOCATION_LABELS: Record<PantryItem["location"], string> = {
  fridge: "Fridge",
  freezer: "Freezer",
  pantry: "Pantry",
  other: "Other",
};

export function useDebouncedValue<T>(value: T, delay = 250): T {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const timer = setTimeout(() => setDebounced(value), delay);
    return () => clearTimeout(timer);
  }, [value, delay]);
  return debounced;
}

export function formatQuantity(item: { quantity: number; unit: string }): string {
  return `${Number(item.quantity.toFixed(2))} ${item.unit}`;
}

export type ExpiryState = { label: string; tone: "soon" | "fine"; title: string };

/** Helpful, never alarming: a best-before date is a guide. */
export function expiryState(item: PantryItem): ExpiryState | null {
  if (!item.expiryDate) return null;
  const days = daysUntil(item.expiryDate);
  const title = `Best before ${formatDay(item.expiryDate)}`;
  if (days < 0) return { label: "Past best-before", tone: "soon", title };
  if (days === 0) return { label: "Use today", tone: "soon", title };
  if (days <= 3)
    return { label: `Use in ${days} day${days === 1 ? "" : "s"}`, tone: "soon", title };
  return { label: `${days} days left`, tone: "fine", title };
}

export function ExpiryTag({ item }: { item: PantryItem }) {
  const state = expiryState(item);
  if (!state) return null;
  return (
    <span
      title={state.title}
      className={cn(
        "shrink-0 rounded-md px-2 py-1 text-[10px] font-bold ring-1",
        state.tone === "soon"
          ? "bg-amber-50 text-amber-900 ring-amber-200"
          : "bg-brand-50 text-brand-700 ring-brand-100",
      )}
    >
      {state.label}
    </span>
  );
}

function ActionButton({
  children,
  icon,
  onClick,
  disabled,
  tone = "neutral",
}: {
  children: ReactNode;
  icon: ReactNode;
  onClick: () => void;
  disabled?: boolean;
  tone?: "neutral" | "brand";
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className={cn(
        "inline-flex min-h-11 items-center gap-1.5 rounded-lg border px-3 text-xs font-bold transition-colors disabled:opacity-60",
        tone === "brand"
          ? "border-brand-200 bg-brand-50 text-brand-800 hover:bg-brand-100"
          : "border-border bg-white text-ink hover:bg-surface",
      )}
    >
      {icon}
      {children}
    </button>
  );
}

export function PantryItemCard({
  item,
  busy,
  onConsume,
  onFinish,
  onDelete,
}: {
  item: PantryItem;
  busy: boolean;
  onConsume: (item: PantryItem) => void;
  onFinish: (id: string) => void;
  onDelete: (id: string) => void;
}) {
  const [confirming, setConfirming] = useState(false);
  const useLabel = item.quantity > 1 ? "Use 1" : "Use all";

  return (
    <Card as="li" className="p-3">
      <div className="flex items-start gap-3">
        <FoodImage
          imageKey={item.imageKey}
          alt={item.name}
          className="size-16 shrink-0"
          rounded="lg"
        />
        <div className="min-w-0 flex-1">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <p className="truncate text-sm font-extrabold text-ink">{item.name}</p>
              <p className="mt-0.5 text-xs text-ink-soft">
                {formatQuantity(item)} · {LOCATION_LABELS[item.location]} ·{" "}
                {CATEGORY_LABELS[item.category]}
              </p>
            </div>
            <ExpiryTag item={item} />
          </div>
          {item.notes && <p className="mt-1 line-clamp-2 text-xs text-ink-soft">{item.notes}</p>}

          {confirming ? (
            <div className="mt-2.5 flex flex-wrap items-center gap-2 rounded-xl bg-surface px-2.5 py-2">
              <p className="min-w-0 flex-1 text-xs font-semibold text-ink">Remove {item.name}?</p>
              <button
                type="button"
                onClick={() => {
                  onDelete(item.id);
                  setConfirming(false);
                }}
                disabled={busy}
                className="min-h-11 rounded-lg bg-destructive px-3 text-xs font-bold text-white disabled:opacity-60"
              >
                Delete
              </button>
              <button
                type="button"
                onClick={() => setConfirming(false)}
                className="min-h-11 rounded-lg border border-border bg-white px-3 text-xs font-bold text-ink"
              >
                Keep
              </button>
            </div>
          ) : (
            <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
              <ActionButton
                tone="brand"
                disabled={busy}
                onClick={() => onConsume(item)}
                icon={<Utensils className="size-3.5" aria-hidden="true" />}
              >
                {useLabel}
              </ActionButton>
              <ActionButton
                disabled={busy}
                onClick={() => onFinish(item.id)}
                icon={<CheckCircle2 className="size-3.5" aria-hidden="true" />}
              >
                Finished
              </ActionButton>
              <Link
                to="/kitchen/item/$id"
                params={{ id: item.id }}
                className="inline-flex min-h-11 items-center gap-1.5 rounded-lg border border-border bg-white px-3 text-xs font-bold text-ink transition-colors hover:bg-surface"
              >
                <Pencil className="size-3.5" aria-hidden="true" />
                Edit
              </Link>
              <ActionButton
                disabled={busy}
                onClick={() => setConfirming(true)}
                icon={<Trash2 className="size-3.5" aria-hidden="true" />}
              >
                Delete
              </ActionButton>
            </div>
          )}
        </div>
      </div>
    </Card>
  );
}
