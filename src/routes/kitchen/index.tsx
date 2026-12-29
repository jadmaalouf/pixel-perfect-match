import { useQuery } from "@tanstack/react-query";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { ChefHat, Clock, Plus, Refrigerator, Search } from "lucide-react";
import { useMemo, useState } from "react";

import { AppShell } from "@/components/app/AppShell";
import { FoodImage } from "@/components/app/FoodImage";
import {
  Card,
  Chip,
  EmptyState,
  ErrorBlock,
  LoadingBlock,
  PageHeader,
  PrimaryButton,
  Screen,
  SecondaryButton,
  SectionHeading,
} from "@/components/app/ui";
import {
  ExpiryTag,
  LOCATION_LABELS,
  PantryItemCard,
  formatQuantity,
  useDebouncedValue,
} from "@/components/kitchen/pantry";
import { api } from "@/lib/api";
import { daysUntil, formatDay } from "@/lib/date";
import { errorMessage, useAppMutation, useRequireSession } from "@/lib/session";
import { CATEGORY_LABELS, type PantryItem } from "@/lib/types";

export const Route = createFileRoute("/kitchen/")({
  head: () => ({
    meta: [{ title: "Kitchen — Caloryn" }],
  }),
  component: KitchenPage,
});

const STORAGE: PantryItem["location"][] = ["fridge", "freezer", "pantry"];

function KitchenPage() {
  const { session, loading } = useRequireSession();
  const navigate = useNavigate();
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState<string>("all");
  const debouncedSearch = useDebouncedValue(search);

  const pantryQuery = useQuery({
    queryKey: ["pantry"],
    queryFn: api.pantry,
    enabled: Boolean(session),
  });

  const consume = useAppMutation(
    (vars: { id: string; quantity: number }) => api.consumePantry(vars.id, vars.quantity),
    { successMessage: "Pantry updated", invalidate: ["pantry", "cook", "notifications"] },
  );
  const finish = useAppMutation((id: string) => api.updatePantry(id, { status: "finished" }), {
    successMessage: "Marked as finished",
    invalidate: ["pantry", "cook", "notifications"],
  });
  const remove = useAppMutation((id: string) => api.deletePantry(id), {
    successMessage: "Item removed",
    invalidate: ["pantry", "cook", "notifications"],
  });

  const items = useMemo(() => pantryQuery.data?.items ?? [], [pantryQuery.data]);
  const active = useMemo(() => items.filter((item) => item.status !== "finished"), [items]);

  const counts = useMemo(() => {
    const totals: Record<string, number> = { fridge: 0, freezer: 0, pantry: 0 };
    for (const item of active) {
      if (item.location in totals) totals[item.location] = (totals[item.location] ?? 0) + 1;
    }
    return totals;
  }, [active]);

  const categories = useMemo(() => {
    const seen = new Map<string, string>();
    for (const item of active)
      seen.set(item.category, CATEGORY_LABELS[item.category] ?? item.category);
    return [...seen.entries()].sort((a, b) => a[1].localeCompare(b[1]));
  }, [active]);

  const filtered = useMemo(() => {
    const query = debouncedSearch.trim().toLowerCase();
    return active
      .filter((item) => (category === "all" ? true : item.category === category))
      .filter((item) => {
        if (!query) return true;
        return [
          item.name,
          item.notes ?? "",
          CATEGORY_LABELS[item.category],
          LOCATION_LABELS[item.location],
        ]
          .join(" ")
          .toLowerCase()
          .includes(query);
      })
      .sort((a, b) => a.name.localeCompare(b.name));
  }, [active, category, debouncedSearch]);

  const expiringSoon = useMemo(
    () =>
      active
        .filter((item) => item.expiryDate)
        .filter((item) => daysUntil(item.expiryDate as string) <= 4)
        .sort((a, b) => daysUntil(a.expiryDate as string) - daysUntil(b.expiryDate as string)),
    [active],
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

  const busy = consume.isPending || finish.isPending || remove.isPending;
  const hasItems = active.length > 0;
  const filtersActive = category !== "all" || debouncedSearch.trim().length > 0;

  return (
    <AppShell>
      <Screen>
        <PageHeader
          title="Kitchen"
          subtitle={
            hasItems
              ? `${active.length} ingredient${active.length === 1 ? "" : "s"} ready to use.`
              : "Your pantry, fridge and freezer in one place."
          }
        />

        <div className="grid gap-2">
          <PrimaryButton
            full
            onClick={() => void navigate({ to: "/kitchen/item/$id", params: { id: "new" } })}
          >
            <Plus className="size-4" aria-hidden="true" /> Add ingredient
          </PrimaryButton>
          <SecondaryButton full onClick={() => void navigate({ to: "/kitchen/cook" })}>
            <ChefHat className="size-4" aria-hidden="true" /> What can I cook?
          </SecondaryButton>
        </div>

        {pantryQuery.isLoading && (
          <div className="mt-5">
            <LoadingBlock label="Loading your pantry" rows={4} />
          </div>
        )}

        {pantryQuery.isError && (
          <div className="mt-5">
            <ErrorBlock
              message={errorMessage(pantryQuery.error)}
              onRetry={() => void pantryQuery.refetch()}
            />
          </div>
        )}

        {pantryQuery.isSuccess && !hasItems && (
          <div className="mt-5">
            <EmptyState
              icon={<Refrigerator className="size-5" aria-hidden="true" />}
              title="Your kitchen is empty"
              body="Add the ingredients you already have and Caloryn will suggest meals you can cook right now."
              action={
                <PrimaryButton
                  onClick={() => void navigate({ to: "/kitchen/item/$id", params: { id: "new" } })}
                >
                  <Plus className="size-4" aria-hidden="true" /> Add your first ingredient
                </PrimaryButton>
              }
            />
          </div>
        )}

        {pantryQuery.isSuccess && hasItems && (
          <>
            <section className="mt-5">
              <div className="grid grid-cols-3 gap-2">
                {STORAGE.map((location) => (
                  <Card key={location} className="px-2 py-3 text-center">
                    <p className="text-xl font-extrabold text-ink">{counts[location] ?? 0}</p>
                    <p className="mt-0.5 text-[11px] font-semibold text-ink-soft">
                      {LOCATION_LABELS[location]}
                    </p>
                  </Card>
                ))}
              </div>
            </section>

            <section className="mt-5">
              <div className="flex items-center gap-2 rounded-2xl border border-border bg-white px-3 py-1 shadow-card focus-within:border-brand-400">
                <Search className="size-4 shrink-0 text-ink-soft" aria-hidden="true" />
                <input
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder="Search your pantry"
                  aria-label="Search your pantry"
                  className="min-h-11 w-full bg-transparent text-sm text-ink outline-none placeholder:text-ink-soft/70"
                />
                {search && (
                  <button
                    type="button"
                    onClick={() => setSearch("")}
                    className="min-h-11 px-2 text-xs font-bold text-brand-700"
                  >
                    Clear
                  </button>
                )}
              </div>
            </section>

            {categories.length > 1 && (
              <div className="-mx-1 mt-3 flex gap-2 overflow-x-auto px-1 pb-1 no-scrollbar">
                <Chip active={category === "all"} onClick={() => setCategory("all")}>
                  All
                </Chip>
                {categories.map(([value, label]) => (
                  <Chip key={value} active={category === value} onClick={() => setCategory(value)}>
                    {label}
                  </Chip>
                ))}
              </div>
            )}

            {expiringSoon.length > 0 && (
              <section className="mt-6">
                <SectionHeading title="Use first" hint="These will be at their best soonest" />
                <ul className="space-y-2">
                  {expiringSoon.map((item) => (
                    <li key={item.id}>
                      <Link
                        to="/kitchen/item/$id"
                        params={{ id: item.id }}
                        className="flex items-center gap-3 rounded-2xl border border-border bg-white p-2.5 shadow-card"
                      >
                        <FoodImage
                          imageKey={item.imageKey}
                          alt={item.name}
                          className="size-12 shrink-0"
                          rounded="lg"
                        />
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm font-bold text-ink">{item.name}</p>
                          <p className="mt-0.5 text-xs text-ink-soft">
                            {formatQuantity(item)} ·{" "}
                            {item.expiryDate ? formatDay(item.expiryDate) : ""}
                          </p>
                        </div>
                        <ExpiryTag item={item} />
                      </Link>
                    </li>
                  ))}
                </ul>
              </section>
            )}

            <section className="mt-6">
              <SectionHeading
                title="In your kitchen"
                hint={
                  filtersActive
                    ? `${filtered.length} match${filtered.length === 1 ? "" : "es"}`
                    : undefined
                }
              />
              {filtered.length === 0 ? (
                <EmptyState
                  icon={<Clock className="size-5" aria-hidden="true" />}
                  title="Nothing matches that"
                  body="Try a different word, or clear the filters to see everything in your kitchen."
                  action={
                    <SecondaryButton
                      onClick={() => {
                        setSearch("");
                        setCategory("all");
                      }}
                    >
                      Clear filters
                    </SecondaryButton>
                  }
                />
              ) : (
                <ul className="space-y-2.5">
                  {filtered.map((item) => (
                    <PantryItemCard
                      key={item.id}
                      item={item}
                      busy={busy}
                      onConsume={(target) => {
                        const used = target.quantity > 1 ? 1 : target.quantity;
                        consume.mutate({ id: target.id, quantity: used });
                      }}
                      onFinish={(id) => finish.mutate(id)}
                      onDelete={(id) => remove.mutate(id)}
                    />
                  ))}
                </ul>
              )}
            </section>
          </>
        )}

        <p className="mt-6 rounded-xl bg-surface px-3 py-2.5 text-xs leading-relaxed text-ink-soft">
          Quantities are your own estimate. Caloryn uses them to match recipes — nothing is deducted
          automatically.
        </p>
      </Screen>
    </AppShell>
  );
}
