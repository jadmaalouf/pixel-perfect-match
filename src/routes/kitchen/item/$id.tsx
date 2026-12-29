import { useQuery } from "@tanstack/react-query";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { PackagePlus, Search, Sparkles } from "lucide-react";
import { useEffect, useMemo, useState, type ReactNode } from "react";

import { AppShell } from "@/components/app/AppShell";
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
  Screen,
  SectionHeading,
  inputClass,
} from "@/components/app/ui";
import { IngredientPicker, type PickedIngredient } from "@/components/kitchen/IngredientPicker";
import {
  EMPTY_PANTRY_FORM,
  PANTRY_CATEGORIES,
  PANTRY_LOCATIONS,
  PANTRY_UNITS,
  pantryFormFromItem,
  type PantryFormState,
} from "@/components/kitchen/pantryForm";
import { api } from "@/lib/api";
import { errorMessage, useAppMutation, useRequireSession } from "@/lib/session";
import type { IngredientCategory } from "@/lib/types";

export const Route = createFileRoute("/kitchen/item/$id")({
  head: () => ({
    meta: [{ title: "Pantry item — Caloryn" }],
  }),
  component: PantryItemPage,
});

function PantryItemPage() {
  const { id } = Route.useParams();
  const isNew = id === "new";
  const { session, loading } = useRequireSession();
  const navigate = useNavigate();

  const [mode, setMode] = useState<"catalog" | "custom">("catalog");
  const [form, setForm] = useState<PantryFormState>(EMPTY_PANTRY_FORM);
  const [error, setError] = useState<string | null>(null);
  const [hydrated, setHydrated] = useState(isNew);

  const pantryQuery = useQuery({
    queryKey: ["pantry"],
    queryFn: api.pantry,
    enabled: Boolean(session),
  });
  const item = useMemo(
    () => pantryQuery.data?.items.find((entry) => entry.id === id) ?? null,
    [pantryQuery.data, id],
  );

  useEffect(() => {
    if (isNew || hydrated || !item) return;
    setForm(pantryFormFromItem(item));
    setMode(item.ingredientId ? "catalog" : "custom");
    setHydrated(true);
  }, [isNew, hydrated, item]);

  const payload = () => ({
    ingredientId: form.ingredientId,
    name: form.name.trim(),
    quantity: Number(form.quantity) || 0,
    unit: form.unit,
    location: form.location,
    category: form.category,
    imageKey: form.imageKey,
    purchaseDate: form.purchaseDate || null,
    expiryDate: form.expiryDate || null,
    notes: form.notes.trim() || null,
  });

  const save = useAppMutation(
    (values: ReturnType<typeof payload>) =>
      isNew ? api.addPantry(values) : api.updatePantry(id, values),
    {
      successMessage: isNew ? "Added to your kitchen" : "Item updated",
      invalidate: ["pantry", "cook", "notifications"],
      onSuccess: () => void navigate({ to: "/kitchen" }),
    },
  );

  if (loading || !session) {
    return (
      <AppShell>
        <Screen>
          <LoadingBlock label="Opening your kitchen" rows={4} />
        </Screen>
      </AppShell>
    );
  }

  const guard = (content: ReactNode) => (
    <AppShell>
      <Screen>
        <PageHeader title="Edit ingredient" back="/kitchen" />
        {content}
      </Screen>
    </AppShell>
  );

  if (!isNew && pantryQuery.isLoading)
    return guard(<LoadingBlock label="Loading that item" rows={3} />);

  if (!isNew && pantryQuery.isError) {
    return guard(
      <ErrorBlock
        message={errorMessage(pantryQuery.error)}
        onRetry={() => void pantryQuery.refetch()}
      />,
    );
  }

  if (!isNew && pantryQuery.isSuccess && !item) {
    return guard(
      <EmptyState
        title="That item is no longer in your kitchen"
        body="It may have been used up or removed. Add it again from the kitchen screen."
        action={
          <PrimaryButton onClick={() => void navigate({ to: "/kitchen" })}>
            Back to kitchen
          </PrimaryButton>
        }
      />,
    );
  }

  const pickIngredient = (ingredient: PickedIngredient) => {
    setForm((current) => ({
      ...current,
      ingredientId: ingredient.id,
      name: ingredient.name,
      category: ingredient.category,
      imageKey: ingredient.imageKey,
    }));
  };

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    if (!form.name.trim()) {
      setError("Add a name for this ingredient so you can find it later.");
      return;
    }
    setError(null);
    save.mutate(payload());
  };

  return (
    <AppShell>
      <Screen>
        <PageHeader
          title={isNew ? "Add ingredient" : "Edit ingredient"}
          subtitle={
            isNew
              ? "Search the catalogue for an exact match, or add your own entry."
              : "Update the amount, storage or dates for this item."
          }
          back="/kitchen"
        />

        <form onSubmit={submit} className="space-y-4">
          <Card className="p-4">
            <SectionHeading title="What is it?" />
            <div className="mb-3 flex flex-wrap gap-2">
              <Chip active={mode === "catalog"} onClick={() => setMode("catalog")}>
                <Search className="size-3.5" aria-hidden="true" /> Search catalogue
              </Chip>
              <Chip active={mode === "custom"} onClick={() => setMode("custom")}>
                <Sparkles className="size-3.5" aria-hidden="true" /> I can&apos;t find it
              </Chip>
            </div>

            {mode === "catalog" ? (
              <IngredientPicker
                selected={{
                  ingredientId: form.ingredientId,
                  name: form.name,
                  imageKey: form.imageKey,
                }}
                onPick={pickIngredient}
                onUnlink={() =>
                  setForm((current) => ({ ...current, ingredientId: null, imageKey: "produce" }))
                }
              />
            ) : (
              <div className="space-y-3">
                <Field label="Name" hint="For example “grandma's olive oil” or “leftover rice”.">
                  <input
                    value={form.name}
                    onChange={(event) =>
                      setForm((current) => ({ ...current, name: event.target.value }))
                    }
                    placeholder="Ingredient name"
                    className={inputClass}
                  />
                </Field>
                <InfoNote>
                  Custom entries still count in your pantry, but a catalogue match improves recipe
                  matching.
                </InfoNote>
              </div>
            )}
          </Card>

          <Card className="p-4">
            <SectionHeading title="How much and where?" />
            <div className="grid grid-cols-2 gap-3">
              <Field label="Quantity">
                <input
                  type="number"
                  inputMode="decimal"
                  min="0"
                  step="0.1"
                  value={form.quantity}
                  onChange={(event) =>
                    setForm((current) => ({ ...current, quantity: event.target.value }))
                  }
                  className={inputClass}
                />
              </Field>
              <Field label="Unit">
                <select
                  value={form.unit}
                  onChange={(event) =>
                    setForm((current) => ({ ...current, unit: event.target.value }))
                  }
                  className={inputClass}
                >
                  {PANTRY_UNITS.map((unit) => (
                    <option key={unit} value={unit}>
                      {unit}
                    </option>
                  ))}
                </select>
              </Field>
            </div>

            <div className="mt-3">
              <span className="mb-1.5 block text-xs font-bold uppercase tracking-wide text-ink-soft">
                Storage
              </span>
              <div className="flex flex-wrap gap-2">
                {PANTRY_LOCATIONS.map((location) => (
                  <Chip
                    key={location.value}
                    active={form.location === location.value}
                    onClick={() => setForm((current) => ({ ...current, location: location.value }))}
                  >
                    {location.label}
                  </Chip>
                ))}
              </div>
            </div>

            <div className="mt-3">
              <Field label="Category">
                <select
                  value={form.category}
                  onChange={(event) =>
                    setForm((current) => ({
                      ...current,
                      category: event.target.value as IngredientCategory,
                    }))
                  }
                  className={inputClass}
                >
                  {PANTRY_CATEGORIES.map(([value, label]) => (
                    <option key={value} value={value}>
                      {label}
                    </option>
                  ))}
                </select>
              </Field>
            </div>
          </Card>

          <Card className="p-4">
            <SectionHeading
              title="Dates and notes"
              hint="Optional, but they power the use-first reminders"
            />
            <div className="grid grid-cols-2 gap-3">
              <Field label="Bought on">
                <input
                  type="date"
                  value={form.purchaseDate}
                  onChange={(event) =>
                    setForm((current) => ({ ...current, purchaseDate: event.target.value }))
                  }
                  className={inputClass}
                />
              </Field>
              <Field label="Best before">
                <input
                  type="date"
                  value={form.expiryDate}
                  onChange={(event) =>
                    setForm((current) => ({ ...current, expiryDate: event.target.value }))
                  }
                  className={inputClass}
                />
              </Field>
            </div>
            <div className="mt-3">
              <Field label="Notes">
                <textarea
                  value={form.notes}
                  onChange={(event) =>
                    setForm((current) => ({ ...current, notes: event.target.value }))
                  }
                  rows={3}
                  placeholder="Opened on Sunday, half a bag left…"
                  className={`${inputClass} min-h-24 py-3`}
                />
              </Field>
            </div>
            <div className="mt-3">
              <InfoNote>
                An expiry date is a guide, not a guarantee. Check the smell, texture and packaging —
                and always follow the instructions on the pack.
              </InfoNote>
            </div>
          </Card>

          {error && (
            <p
              role="alert"
              className="rounded-xl bg-destructive/5 px-3 py-2.5 text-sm font-semibold text-destructive"
            >
              {error}
            </p>
          )}

          <div className="grid gap-2">
            <PrimaryButton type="submit" full loading={save.isPending}>
              <PackagePlus className="size-4" aria-hidden="true" />
              {isNew ? "Add to kitchen" : "Save changes"}
            </PrimaryButton>
            <Link
              to="/kitchen"
              className="inline-flex min-h-12 items-center justify-center rounded-xl border border-border bg-white px-5 text-sm font-bold text-ink hover:bg-surface"
            >
              Cancel
            </Link>
          </div>
        </form>
      </Screen>
    </AppShell>
  );
}
