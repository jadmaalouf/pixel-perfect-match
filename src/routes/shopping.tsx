import { useQuery } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { ListPlus, Plus, ShoppingBasket, Trash2, X } from "lucide-react";
import { useMemo, useState } from "react";
import { toast } from "sonner";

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
  Progress,
  Screen,
  SecondaryButton,
  SectionHeading,
  inputClass,
} from "@/components/app/ui";
import { AddShoppingItemForm, ShoppingRow, groupByCategory } from "@/components/kitchen/shopping";
import { api } from "@/lib/api";
import { addDays, todayISO } from "@/lib/date";
import { errorMessage, useAppMutation, useRequireSession } from "@/lib/session";
import type { ShoppingList } from "@/lib/types";

export const Route = createFileRoute("/shopping")({
  head: () => ({
    meta: [{ title: "Shopping — Caloryn" }],
  }),
  component: ShoppingPage,
});

function ShoppingPage() {
  const { session, loading } = useRequireSession();

  const [activeId, setActiveId] = useState<string | null>(null);
  const [creatingList, setCreatingList] = useState(false);
  const [newListName, setNewListName] = useState("");
  const [confirmDeleteList, setConfirmDeleteList] = useState(false);
  const [addedNames, setAddedNames] = useState<string[] | null>(null);
  const [addedTick, setAddedTick] = useState(0);

  const shoppingQuery = useQuery({
    queryKey: ["shopping"],
    queryFn: api.shopping,
    enabled: Boolean(session),
  });

  const lists = shoppingQuery.data?.lists ?? [];
  const activeList: ShoppingList | null =
    lists.find((list) => list.id === activeId) ?? lists[0] ?? null;
  const newestList = lists[0] ?? null;

  const createList = useAppMutation((name: string) => api.createList(name), {
    successMessage: "List created",
    invalidate: ["shopping"],
    onSuccess: (data) => {
      setNewListName("");
      setCreatingList(false);
      const created = data.lists[0];
      if (created) setActiveId(created.id);
    },
  });

  const deleteList = useAppMutation((id: string) => api.deleteList(id), {
    successMessage: "List deleted",
    invalidate: ["shopping"],
    onSuccess: () => {
      setConfirmDeleteList(false);
      setActiveId(null);
    },
  });

  const toggleItem = useAppMutation(
    (vars: { id: string; checked: boolean }) =>
      api.updateShoppingItem(vars.id, { checked: vars.checked }),
    { invalidate: ["shopping"] },
  );

  const deleteItem = useAppMutation((id: string) => api.deleteShoppingItem(id), {
    invalidate: ["shopping"],
  });

  const addItem = useAppMutation(
    (vars: { name: string; quantity: number; unit: string; listId: string }) =>
      api.addShoppingItem(vars),
    {
      successMessage: "Added to your list",
      invalidate: ["shopping"],
      onSuccess: () => setAddedTick((tick) => tick + 1),
    },
  );

  const addFromPlan = useAppMutation(
    (range: { from: string; to: string }) => api.addFromPlan(range.from, range.to),
    {
      invalidate: ["shopping"],
      onSuccess: (data) => {
        setAddedNames(data.added);
        toast.success(
          data.added.length === 0
            ? "Your plan needs nothing extra this week"
            : `${data.added.length} item${data.added.length === 1 ? "" : "s"} added from your plan`,
        );
      },
    },
  );

  const planRange = () => ({ from: todayISO(), to: addDays(todayISO(), 6) });

  const items = useMemo(() => activeList?.items ?? [], [activeList]);
  const picked = items.filter((item) => item.checked).length;
  const groups = useMemo(() => groupByCategory(items), [items]);

  if (loading || !session) {
    return (
      <AppShell>
        <Screen>
          <LoadingBlock label="Opening your shopping lists" rows={4} />
        </Screen>
      </AppShell>
    );
  }

  const busy = toggleItem.isPending || deleteItem.isPending;

  return (
    <AppShell>
      <Screen>
        <PageHeader
          title="Shopping"
          subtitle="Lists that follow your meal plan and fill the gaps in your pantry."
          back="/"
        />

        {shoppingQuery.isLoading && <LoadingBlock label="Loading your lists" rows={4} />}
        {shoppingQuery.isError && (
          <ErrorBlock
            message={errorMessage(shoppingQuery.error)}
            onRetry={() => void shoppingQuery.refetch()}
          />
        )}

        {shoppingQuery.isSuccess && (
          <>
            <div className="grid gap-2">
              <PrimaryButton
                full
                loading={addFromPlan.isPending}
                onClick={() => addFromPlan.mutate(planRange())}
              >
                <ShoppingBasket className="size-4" aria-hidden="true" />
                Add missing from this week&apos;s plan
              </PrimaryButton>
              <SecondaryButton full onClick={() => setCreatingList((open) => !open)}>
                <ListPlus className="size-4" aria-hidden="true" />
                {creatingList ? "Close new list" : "New list"}
              </SecondaryButton>
            </div>

            <p className="mt-2 text-xs text-ink-soft">
              {newestList
                ? `Plan gaps land in your newest list, “${newestList.name}”.`
                : "Your first list is created automatically when you add something."}
            </p>

            {creatingList && (
              <Card className="mt-3 p-3">
                <form
                  onSubmit={(event) => {
                    event.preventDefault();
                    if (!newListName.trim()) {
                      toast.error("Give the list a name");
                      return;
                    }
                    createList.mutate(newListName.trim());
                  }}
                  className="flex flex-wrap items-end gap-2"
                >
                  <div className="min-w-0 flex-1">
                    <Field label="List name">
                      <input
                        value={newListName}
                        onChange={(event) => setNewListName(event.target.value)}
                        placeholder="Weekend shop"
                        className={inputClass}
                      />
                    </Field>
                  </div>
                  <PrimaryButton type="submit" loading={createList.isPending} className="min-h-12">
                    Create
                  </PrimaryButton>
                </form>
              </Card>
            )}

            {addedNames && (
              <Card className="mt-3 p-3">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-sm font-extrabold text-ink">
                      {addedNames.length === 0
                        ? "Nothing missing from this week's plan"
                        : `${addedNames.length} item${addedNames.length === 1 ? "" : "s"} added from your plan`}
                    </p>
                    {addedNames.length > 0 && (
                      <div className="mt-2 flex flex-wrap gap-1.5">
                        {addedNames.map((name) => (
                          <Chip key={name} as="span" className="px-2.5 py-1 text-[11px]">
                            {name}
                          </Chip>
                        ))}
                      </div>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => setAddedNames(null)}
                    aria-label="Dismiss"
                    className="flex size-11 shrink-0 items-center justify-center rounded-lg text-ink-soft hover:bg-surface"
                  >
                    <X className="size-4" aria-hidden="true" />
                  </button>
                </div>
              </Card>
            )}

            {lists.length === 0 ? (
              <div className="mt-5">
                <EmptyState
                  icon={<ShoppingBasket className="size-5" aria-hidden="true" />}
                  title="No shopping lists yet"
                  body="Create a list for your next shop, or pull in what your meal plan is missing this week."
                  action={
                    <SecondaryButton onClick={() => setCreatingList(true)}>
                      <Plus className="size-4" aria-hidden="true" /> Create a list
                    </SecondaryButton>
                  }
                />
              </div>
            ) : (
              <>
                <div className="-mx-1 mt-4 flex gap-2 overflow-x-auto px-1 pb-1 no-scrollbar">
                  {lists.map((list) => (
                    <Chip
                      key={list.id}
                      active={activeList?.id === list.id}
                      onClick={() => {
                        setActiveId(list.id);
                        setConfirmDeleteList(false);
                      }}
                    >
                      {list.name}
                      <span className="text-[11px] font-semibold text-ink-soft">
                        {list.items.filter((item) => !item.checked).length} left
                      </span>
                    </Chip>
                  ))}
                </div>

                {activeList && (
                  <>
                    <Card className="mt-4 p-4">
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <p className="truncate text-sm font-extrabold text-ink">
                            {activeList.name}
                          </p>
                          <p className="mt-0.5 text-xs text-ink-soft">
                            {picked} of {items.length} picked up
                          </p>
                        </div>
                        {confirmDeleteList ? (
                          <div className="flex shrink-0 gap-1.5">
                            <button
                              type="button"
                              onClick={() => deleteList.mutate(activeList.id)}
                              disabled={deleteList.isPending}
                              className="min-h-11 rounded-lg bg-destructive px-3 text-xs font-bold text-white disabled:opacity-60"
                            >
                              Delete
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteList(false)}
                              className="min-h-11 rounded-lg border border-border bg-white px-3 text-xs font-bold text-ink"
                            >
                              Keep
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteList(true)}
                            aria-label={`Delete ${activeList.name}`}
                            className="flex size-11 shrink-0 items-center justify-center rounded-lg border border-border text-ink-soft hover:bg-surface hover:text-destructive"
                          >
                            <Trash2 className="size-4" aria-hidden="true" />
                          </button>
                        )}
                      </div>
                      <div className="mt-3">
                        <Progress
                          value={items.length === 0 ? 0 : (picked / items.length) * 100}
                          label={
                            items.length === 0
                              ? "Nothing on this list yet"
                              : `${picked}/${items.length}`
                          }
                        />
                      </div>
                    </Card>

                    <AddShoppingItemForm
                      pending={addItem.isPending}
                      resetSignal={addedTick}
                      onAdd={(draft) =>
                        addItem.mutate({
                          name: draft.name,
                          quantity: draft.quantity,
                          unit: draft.unit,
                          listId: activeList.id,
                        })
                      }
                    />

                    {items.length === 0 ? (
                      <div className="mt-4">
                        <EmptyState
                          icon={<ShoppingBasket className="size-5" aria-hidden="true" />}
                          title="This list is empty"
                          body="Add an item above, or pull in what your meal plan is missing this week."
                          action={
                            <SecondaryButton
                              onClick={() => addFromPlan.mutate(planRange())}
                              disabled={addFromPlan.isPending}
                            >
                              Add from this week&apos;s plan
                            </SecondaryButton>
                          }
                        />
                      </div>
                    ) : (
                      <div className="mt-4 space-y-4">
                        {groups.map(([category, categoryItems]) => (
                          <section key={category}>
                            <SectionHeading
                              title={category}
                              hint={`${categoryItems.filter((item) => item.checked).length} of ${categoryItems.length} picked up`}
                            />
                            <ul className="space-y-1.5">
                              {categoryItems.map((item) => (
                                <ShoppingRow
                                  key={item.id}
                                  item={item}
                                  busy={busy}
                                  onToggle={(target) =>
                                    toggleItem.mutate({ id: target.id, checked: !target.checked })
                                  }
                                  onDelete={(id) => deleteItem.mutate(id)}
                                />
                              ))}
                            </ul>
                          </section>
                        ))}
                      </div>
                    )}
                  </>
                )}
              </>
            )}

            <div className="mt-6">
              <InfoNote>
                Ticking items here does not change your pantry — update the kitchen once the
                shopping is unpacked.
              </InfoNote>
            </div>
          </>
        )}
      </Screen>
    </AppShell>
  );
}
