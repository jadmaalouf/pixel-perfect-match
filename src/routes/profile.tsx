import { useQuery } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import {
  Bell,
  BookHeart,
  ChevronRight,
  Heart,
  HelpCircle,
  LogOut,
  Plus,
  Settings,
  ShoppingBasket,
  Trash2,
  X,
} from "lucide-react";
import { useEffect, useState } from "react";

import { AppShell } from "@/components/app/AppShell";
import {
  Card,
  Chip,
  Field,
  InfoNote,
  inputClass,
  LoadingBlock,
  PageHeader,
  PrimaryButton,
  Screen,
  SecondaryButton,
  SectionHeading,
} from "@/components/app/ui";
import { api } from "@/lib/api";
import { useAppMutation, useRequireSession, useSession } from "@/lib/session";
import type { Profile } from "@/lib/types";

export const Route = createFileRoute("/profile")({
  head: () => ({ meta: [{ title: "Profile and preferences — Caloryn" }] }),
  component: ProfilePage,
});

const CUISINES = [
  "Lebanese",
  "Levantine",
  "Mediterranean",
  "Italian",
  "Indian",
  "Asian",
  "American",
  "International",
];
const EQUIPMENT = ["Stovetop", "Oven", "Grill", "Air fryer", "Microwave", "Pressure cooker"];
const GOALS = [
  "Discover more food variety",
  "Organize my meals",
  "Cook more at home",
  "Use ingredients already available",
  "Learn about food and nutrition",
  "Make grocery planning easier",
];

function ProfilePage() {
  const { session, loading } = useRequireSession();
  const { signOut } = useSession();
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState<Partial<Profile>>({});
  const [restrictionLabel, setRestrictionLabel] = useState("");
  const [restrictionKind, setRestrictionKind] = useState<"allergy" | "intolerance" | "avoid">(
    "allergy",
  );

  useEffect(() => {
    if (session) setDraft(session.profile);
  }, [session]);

  const notifications = useQuery({
    queryKey: ["notifications"],
    queryFn: api.notifications,
    enabled: Boolean(session),
  });
  const unread = notifications.data?.notifications.filter((item) => !item.read).length ?? 0;

  const save = useAppMutation(api.updateProfile, {
    successMessage: "Preferences updated",
    invalidate: ["session"],
    onSuccess: () => setEditing(false),
  });
  const addRestriction = useAppMutation(api.addRestriction, {
    successMessage: "Added to your restrictions",
    invalidate: ["session"],
  });
  const removeRestriction = useAppMutation(api.removeRestriction, {
    successMessage: "Removed",
    invalidate: ["session"],
  });

  if (loading || !session) {
    return (
      <AppShell>
        <Screen>
          <LoadingBlock label="Loading your profile" rows={3} />
        </Screen>
      </AppShell>
    );
  }

  const toggleDraft = (key: "cuisines" | "equipment" | "goals", value: string) => {
    const current = (draft[key] ?? []) as string[];
    setDraft({
      ...draft,
      [key]: current.includes(value)
        ? current.filter((item) => item !== value)
        : [...current, value],
    });
  };

  const initials = (session.profile.displayName || session.user.name || "C")
    .slice(0, 1)
    .toUpperCase();

  return (
    <AppShell>
      <Screen>
        <PageHeader title="Your profile" back="/" />

        <Card className="flex items-center gap-3 p-4">
          <div className="flex size-14 items-center justify-center rounded-full bg-brand-50 text-xl font-extrabold text-brand-700">
            {initials}
          </div>
          <div className="min-w-0 flex-1">
            <p className="truncate text-base font-extrabold text-ink">
              {session.profile.displayName || session.user.name}
            </p>
            <p className="truncate text-xs text-ink-soft">{session.user.email}</p>
            {session.isDemo && (
              <span className="mt-1 inline-block rounded-md bg-surface px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-ink-soft">
                Demo kitchen · sample data
              </span>
            )}
          </div>
        </Card>

        <section className="mt-5">
          <SectionHeading
            title="Preferences"
            hint="Used for suggestions, plans and the assistant"
            action={
              <button
                type="button"
                onClick={() => setEditing((value) => !value)}
                className="text-xs font-bold text-brand-700"
              >
                {editing ? "Close" : "Edit"}
              </button>
            }
          />
          <Card className="divide-y divide-border">
            {[
              ["Country", session.profile.country || "Not set"],
              ["Language", session.profile.language === "ar" ? "العربية" : "English"],
              ["Household", session.profile.household],
              ["Cooking skill", session.profile.cookingSkill],
              ["Cooking time", `${session.profile.cookingTime} min`],
              ["Cuisines", session.profile.cuisines.join(", ") || "None"],
              ["Equipment", session.profile.equipment.join(", ") || "None"],
              ["Goals", session.profile.goals.join(", ") || "None"],
              [
                "Meal times",
                `${session.profile.mealRoutine["breakfast"] ?? "—"} · ${session.profile.mealRoutine["lunch"] ?? "—"} · ${session.profile.mealRoutine["dinner"] ?? "—"}`,
              ],
            ].map(([label, value]) => (
              <div key={label} className="flex items-start justify-between gap-4 px-4 py-2.5">
                <span className="text-xs font-bold uppercase tracking-wide text-ink-soft">
                  {label}
                </span>
                <span className="max-w-[62%] text-right text-sm font-semibold text-ink">
                  {value}
                </span>
              </div>
            ))}
          </Card>

          {editing && (
            <Card className="mt-3 space-y-4 p-4">
              <Field label="Display name">
                <input
                  className={inputClass}
                  value={draft.displayName ?? ""}
                  onChange={(event) => setDraft({ ...draft, displayName: event.target.value })}
                />
              </Field>
              <div className="grid grid-cols-2 gap-3">
                <Field label="Country">
                  <input
                    className={inputClass}
                    value={draft.country ?? ""}
                    onChange={(event) => setDraft({ ...draft, country: event.target.value })}
                    placeholder="Lebanon"
                  />
                </Field>
                <Field label="Cooking time (min)">
                  <select
                    className={inputClass}
                    value={draft.cookingTime ?? "30"}
                    onChange={(event) => setDraft({ ...draft, cookingTime: event.target.value })}
                  >
                    {["15", "30", "45", "60"].map((value) => (
                      <option key={value} value={value}>
                        {value}
                      </option>
                    ))}
                  </select>
                </Field>
              </div>
              <div>
                <p className="mb-1.5 text-xs font-bold uppercase tracking-wide text-ink-soft">
                  Cuisines
                </p>
                <div className="flex flex-wrap gap-2">
                  {CUISINES.map((cuisine) => (
                    <Chip
                      key={cuisine}
                      active={(draft.cuisines ?? []).includes(cuisine)}
                      onClick={() => toggleDraft("cuisines", cuisine)}
                    >
                      {cuisine}
                    </Chip>
                  ))}
                </div>
              </div>
              <div>
                <p className="mb-1.5 text-xs font-bold uppercase tracking-wide text-ink-soft">
                  Equipment
                </p>
                <div className="flex flex-wrap gap-2">
                  {EQUIPMENT.map((item) => (
                    <Chip
                      key={item}
                      active={(draft.equipment ?? []).includes(item)}
                      onClick={() => toggleDraft("equipment", item)}
                    >
                      {item}
                    </Chip>
                  ))}
                </div>
              </div>
              <div>
                <p className="mb-1.5 text-xs font-bold uppercase tracking-wide text-ink-soft">
                  Goals
                </p>
                <div className="flex flex-wrap gap-2">
                  {GOALS.map((goal) => (
                    <Chip
                      key={goal}
                      active={(draft.goals ?? []).includes(goal)}
                      onClick={() => toggleDraft("goals", goal)}
                    >
                      {goal}
                    </Chip>
                  ))}
                </div>
              </div>
              <div className="grid grid-cols-3 gap-2">
                {(["breakfast", "lunch", "dinner"] as const).map((slot) => (
                  <Field key={slot} label={slot}>
                    <input
                      type="time"
                      className={inputClass}
                      value={draft.mealRoutine?.[slot] ?? ""}
                      onChange={(event) =>
                        setDraft({
                          ...draft,
                          mealRoutine: { ...(draft.mealRoutine ?? {}), [slot]: event.target.value },
                        })
                      }
                    />
                  </Field>
                ))}
              </div>
              <div className="flex gap-2">
                <SecondaryButton full onClick={() => setEditing(false)}>
                  Cancel
                </SecondaryButton>
                <PrimaryButton full loading={save.isPending} onClick={() => save.mutate(draft)}>
                  Save
                </PrimaryButton>
              </div>
            </Card>
          )}
        </section>

        <section className="mt-6">
          <SectionHeading
            title="Allergies and intolerances"
            hint="Safety data — applied everywhere"
          />
          <div className="space-y-2">
            {session.restrictions.length === 0 && (
              <InfoNote tone="warn">
                No allergies saved yet. Unknown ingredient information is never treated as safe, but
                adding your allergies lets Caloryn filter suggestions properly.
              </InfoNote>
            )}
            {session.restrictions.map((restriction) => (
              <div
                key={restriction.id}
                className="flex items-center gap-2 rounded-xl border border-border bg-white px-3 py-2.5"
              >
                <span className="flex-1 text-sm font-semibold text-ink">{restriction.label}</span>
                <span className="rounded-md bg-surface px-2 py-1 text-[10px] font-bold uppercase tracking-wide text-ink-soft">
                  {restriction.kind}
                </span>
                <button
                  type="button"
                  onClick={() => removeRestriction.mutate(restriction.id)}
                  className="flex size-8 items-center justify-center rounded-lg text-ink-soft hover:bg-surface"
                  aria-label={`Remove ${restriction.label}`}
                >
                  <Trash2 className="size-4" aria-hidden="true" />
                </button>
              </div>
            ))}
          </div>

          <Card className="mt-3 p-3.5">
            <div className="flex gap-2">
              <input
                className={inputClass}
                value={restrictionLabel}
                onChange={(event) => setRestrictionLabel(event.target.value)}
                placeholder="Add an allergy or food to avoid"
                aria-label="Allergy or food to avoid"
              />
              <select
                className="min-h-12 rounded-xl border border-input bg-white px-2 text-xs font-semibold"
                value={restrictionKind}
                onChange={(event) =>
                  setRestrictionKind(event.target.value as typeof restrictionKind)
                }
                aria-label="Restriction type"
              >
                <option value="allergy">Allergy</option>
                <option value="intolerance">Intolerance</option>
                <option value="avoid">Avoid</option>
              </select>
            </div>
            <button
              type="button"
              onClick={() => {
                if (!restrictionLabel.trim()) return;
                addRestriction.mutate({ kind: restrictionKind, label: restrictionLabel.trim() });
                setRestrictionLabel("");
              }}
              className="mt-2 flex min-h-10 w-full items-center justify-center gap-1.5 rounded-xl bg-brand-500 text-xs font-bold text-white"
            >
              <Plus className="size-3.5" aria-hidden="true" /> Add restriction
            </button>
          </Card>
          <p className="mt-2 flex items-start gap-1.5 text-[11px] leading-relaxed text-ink-soft">
            <X className="mt-0.5 size-3 shrink-0" aria-hidden="true" />
            Restaurant and packaged-food information can be incomplete. For a serious allergy,
            always confirm with the provider.
          </p>
        </section>

        <section className="mt-6">
          <SectionHeading title="Your activity" />
          <div className="overflow-hidden rounded-2xl border border-border bg-white">
            {[
              { to: "/favorites", label: "Saved recipes", icon: Heart },
              { to: "/journal", label: "Food journal", icon: BookHeart },
              { to: "/shopping", label: "Shopping lists", icon: ShoppingBasket },
              { to: "/notifications", label: "Notifications", icon: Bell, badge: unread },
              { to: "/settings", label: "Settings and privacy", icon: Settings },
              { to: "/help", label: "Help and feedback", icon: HelpCircle },
            ].map((item, index) => (
              <Link
                key={item.to}
                to={item.to}
                className={`flex min-h-14 items-center gap-3 px-4 py-3 ${index > 0 ? "border-t border-border" : ""}`}
              >
                <item.icon className="size-4 text-brand-600" aria-hidden="true" />
                <span className="flex-1 text-sm font-semibold text-ink">{item.label}</span>
                {Boolean(item.badge) && (
                  <span className="rounded-full bg-brand-500 px-2 py-0.5 text-[10px] font-bold text-white">
                    {item.badge}
                  </span>
                )}
                <ChevronRight className="size-4 text-ink-soft" aria-hidden="true" />
              </Link>
            ))}
          </div>
        </section>

        <div className="mt-6">
          <SecondaryButton full onClick={() => void signOut()}>
            <LogOut className="size-4" aria-hidden="true" /> Sign out
          </SecondaryButton>
        </div>
      </Screen>
    </AppShell>
  );
}
