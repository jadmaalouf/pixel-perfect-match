import { useQuery } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { BookOpen, CalendarDays, Camera, ChefHat, NotebookPen, Trash2 } from "lucide-react";
import { useMemo, useRef, useState } from "react";

import { AppShell } from "@/components/app/AppShell";
import { FoodImage } from "@/components/app/FoodImage";
import {
  Card,
  EmptyState,
  ErrorBlock,
  Field,
  LoadingBlock,
  PageHeader,
  PrimaryButton,
  Screen,
  SectionHeading,
  inputClass,
} from "@/components/app/ui";
import { api } from "@/lib/api";
import { formatDay, relativeDay, todayISO } from "@/lib/date";
import { errorMessage, useAppMutation, useRequireSession } from "@/lib/session";
import { MEAL_SLOTS, SLOT_LABELS, type JournalEntry, type MealSlot } from "@/lib/types";

export const Route = createFileRoute("/journal")({
  head: () => ({
    meta: [
      { title: "Food journal — Caloryn" },
      {
        name: "description",
        content: "A private record of what you cooked and ate, grouped by day.",
      },
    ],
  }),
  component: JournalPage,
});

const SOURCE_LABELS: Record<JournalEntry["source"], string> = {
  manual: "Added by you",
  scan: "From a scan",
  plan: "From your plan",
  recipe: "From a recipe",
};

const SOURCE_ICONS = {
  manual: NotebookPen,
  scan: Camera,
  plan: CalendarDays,
  recipe: ChefHat,
} as const;

function nutritionLine(entry: JournalEntry): string | null {
  const nutrition = entry.nutrition;
  if (!nutrition) return null;
  const parts = [`About ${nutrition.energyKcal} kcal`];
  if (typeof nutrition.proteinG === "number") parts.push(`${nutrition.proteinG} g protein`);
  if (typeof nutrition.carbsG === "number") parts.push(`${nutrition.carbsG} g carbs`);
  if (typeof nutrition.fatG === "number") parts.push(`${nutrition.fatG} g fat`);
  return `${parts.join(" · ")} — an estimate, not a measurement`;
}

function JournalPage() {
  const { session, loading } = useRequireSession();

  const [title, setTitle] = useState("");
  const [slot, setSlot] = useState<MealSlot>("lunch");
  const [date, setDate] = useState(todayISO());
  const [noteText, setNoteText] = useState("");
  const [confirmId, setConfirmId] = useState<string | null>(null);
  const titleRef = useRef<HTMLInputElement>(null);

  const journalQuery = useQuery({
    queryKey: ["journal"],
    queryFn: api.journal,
    enabled: Boolean(session),
  });

  const addEntry = useAppMutation(
    (payload: { title: string; slot: MealSlot; date: string; note?: string }) =>
      api.addJournal(payload),
    {
      successMessage: "Added to your journal",
      invalidate: ["journal"],
      onSuccess: () => {
        setTitle("");
        setNoteText("");
      },
    },
  );

  const deleteEntry = useAppMutation((id: string) => api.deleteJournal(id), {
    successMessage: "Entry removed",
    invalidate: ["journal"],
    onSuccess: () => setConfirmId(null),
  });

  const groups = useMemo(() => {
    const entries = journalQuery.data?.entries ?? [];
    const byDate = new Map<string, JournalEntry[]>();
    for (const entry of entries) {
      const list = byDate.get(entry.date) ?? [];
      list.push(entry);
      byDate.set(entry.date, list);
    }
    return Array.from(byDate.entries()).sort((a, b) => b[0].localeCompare(a[0]));
  }, [journalQuery.data]);

  if (loading || !session) {
    return (
      <AppShell>
        <Screen>
          <LoadingBlock label="Opening your journal" rows={3} />
        </Screen>
      </AppShell>
    );
  }

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    const cleanTitle = title.trim();
    if (!cleanTitle || addEntry.isPending) return;
    const cleanNote = noteText.trim();
    addEntry.mutate(
      cleanNote
        ? { title: cleanTitle, slot, date, note: cleanNote }
        : { title: cleanTitle, slot, date },
    );
  };

  const entryCount = journalQuery.data?.entries.length ?? 0;

  return (
    <AppShell>
      <Screen>
        <PageHeader
          title="Food journal"
          subtitle="A private record of what you cooked and ate. Nothing here is scored or judged."
        />

        {journalQuery.isLoading && <LoadingBlock label="Loading your journal" rows={3} />}

        {journalQuery.isError && (
          <ErrorBlock
            message={errorMessage(journalQuery.error)}
            onRetry={() => void journalQuery.refetch()}
          />
        )}

        {!journalQuery.isLoading && !journalQuery.isError && entryCount === 0 && (
          <EmptyState
            icon={<BookOpen className="size-5" aria-hidden="true" />}
            title="Your journal is empty"
            body="Add the first thing you ate today — a rough title is enough. This is a record for you, and you can delete any entry at any time."
            action={
              <PrimaryButton onClick={() => titleRef.current?.focus()}>
                <NotebookPen className="size-4" aria-hidden="true" /> Add your first entry
              </PrimaryButton>
            }
          />
        )}

        {entryCount > 0 && (
          <div className="space-y-6">
            {groups.map(([day, entries]) => (
              <section key={day} aria-label={relativeDay(day)}>
                <SectionHeading
                  title={relativeDay(day)}
                  hint={formatDay(day, { weekday: "long", day: "numeric", month: "long" })}
                />
                <ul className="space-y-2.5">
                  {entries.map((entry) => {
                    const SourceIcon = SOURCE_ICONS[entry.source];
                    const nutrition = nutritionLine(entry);
                    const confirming = confirmId === entry.id;
                    return (
                      <li key={entry.id}>
                        <Card className="p-3">
                          <div className="flex items-start gap-3">
                            <FoodImage
                              imageKey={entry.imageKey}
                              alt={entry.title}
                              className="size-16 shrink-0"
                              rounded="lg"
                            />
                            <div className="min-w-0 flex-1">
                              <p className="text-[11px] font-bold uppercase tracking-wide text-brand-700">
                                {SLOT_LABELS[entry.slot]}
                              </p>
                              <p className="text-sm font-extrabold leading-snug text-ink">
                                {entry.title}
                              </p>
                              <p className="mt-1 inline-flex items-center gap-1 rounded-md bg-surface px-2 py-0.5 text-[10px] font-bold text-ink-soft ring-1 ring-border">
                                <SourceIcon className="size-3" aria-hidden="true" />
                                {SOURCE_LABELS[entry.source]}
                              </p>
                              {nutrition && (
                                <p className="mt-1.5 text-[11px] leading-relaxed text-ink-soft">
                                  {nutrition}
                                </p>
                              )}
                              {entry.note && (
                                <p className="mt-1.5 rounded-lg bg-surface px-2.5 py-2 text-xs leading-relaxed text-ink-soft">
                                  {entry.note}
                                </p>
                              )}
                            </div>
                            <button
                              type="button"
                              onClick={() => setConfirmId(confirming ? null : entry.id)}
                              aria-label={`Remove ${entry.title}`}
                              aria-expanded={confirming}
                              className="flex size-11 shrink-0 items-center justify-center rounded-xl border border-border bg-white text-ink-soft transition-colors hover:border-destructive/40 hover:text-destructive"
                            >
                              <Trash2 className="size-4" aria-hidden="true" />
                            </button>
                          </div>
                          {confirming && (
                            <div className="mt-2.5 rounded-xl border border-destructive/20 bg-destructive/5 p-3">
                              <p className="text-xs font-semibold text-ink">
                                Remove “{entry.title}” from your journal?
                              </p>
                              <div className="mt-2 flex gap-2">
                                <button
                                  type="button"
                                  onClick={() => deleteEntry.mutate(entry.id)}
                                  disabled={deleteEntry.isPending}
                                  className="min-h-11 flex-1 rounded-xl bg-destructive px-3 text-xs font-bold text-white disabled:opacity-60"
                                >
                                  {deleteEntry.isPending ? "Removing…" : "Yes, remove it"}
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setConfirmId(null)}
                                  className="min-h-11 flex-1 rounded-xl border border-border bg-white px-3 text-xs font-bold text-ink"
                                >
                                  Keep it
                                </button>
                              </div>
                            </div>
                          )}
                        </Card>
                      </li>
                    );
                  })}
                </ul>
              </section>
            ))}
          </div>
        )}

        <section className="mt-7">
          <SectionHeading title="Add an entry" hint="For anything you cooked, bought or ate out" />
          <Card className="p-4">
            <form onSubmit={submit} className="space-y-3">
              <Field
                label="What did you have?"
                hint="A plain description is enough — “lentil soup with lemon”."
              >
                <input
                  ref={titleRef}
                  value={title}
                  onChange={(event) => setTitle(event.target.value)}
                  placeholder="e.g. Fattoush with grilled chicken"
                  className={inputClass}
                  required
                />
              </Field>
              <div className="grid grid-cols-2 gap-3">
                <Field label="Meal">
                  <select
                    value={slot}
                    onChange={(event) => setSlot(event.target.value as MealSlot)}
                    className={inputClass}
                  >
                    {MEAL_SLOTS.map((value) => (
                      <option key={value} value={value}>
                        {SLOT_LABELS[value]}
                      </option>
                    ))}
                  </select>
                </Field>
                <Field label="Day">
                  <input
                    type="date"
                    value={date}
                    onChange={(event) => setDate(event.target.value || todayISO())}
                    className={inputClass}
                  />
                </Field>
              </div>
              <Field
                label="Note (optional)"
                hint="Portion, how it went, what you would change next time."
              >
                <textarea
                  value={noteText}
                  onChange={(event) => setNoteText(event.target.value)}
                  rows={3}
                  placeholder="Optional note"
                  className={`${inputClass} py-3`}
                />
              </Field>
              <PrimaryButton
                type="submit"
                full
                loading={addEntry.isPending}
                disabled={!title.trim()}
              >
                <NotebookPen className="size-4" aria-hidden="true" /> Save entry
              </PrimaryButton>
            </form>
          </Card>
        </section>
      </Screen>
    </AppShell>
  );
}
