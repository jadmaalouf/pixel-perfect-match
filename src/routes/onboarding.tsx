import { useMutation } from "@tanstack/react-query";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { ArrowLeft, Check, Plus, X } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

import { BrandMark } from "@/components/app/AppShell";
import {
  Card,
  Chip,
  Field,
  InfoNote,
  inputClass,
  PrimaryButton,
  Progress,
  Screen,
  SecondaryButton,
} from "@/components/app/ui";
import { api } from "@/lib/api";
import { errorMessage, useRequireSession, useSession } from "@/lib/session";
import type { Profile, Restriction } from "@/lib/types";

export const Route = createFileRoute("/onboarding")({
  head: () => ({ meta: [{ title: "Set up Caloryn" }] }),
  component: OnboardingPage,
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
const COMMON_RESTRICTIONS = [
  { label: "Gluten", kind: "allergy" as const },
  { label: "Dairy", kind: "allergy" as const },
  { label: "Egg", kind: "allergy" as const },
  { label: "Tree nuts", kind: "allergy" as const },
  { label: "Peanut", kind: "allergy" as const },
  { label: "Sesame", kind: "allergy" as const },
  { label: "Fish", kind: "allergy" as const },
  { label: "Shellfish", kind: "allergy" as const },
  { label: "Soy", kind: "allergy" as const },
  { label: "Lactose", kind: "intolerance" as const },
  { label: "No pork", kind: "avoid" as const },
  { label: "Very spicy food", kind: "avoid" as const },
];
const COUNTRIES = [
  "Lebanon",
  "Syria",
  "Jordan",
  "Palestine",
  "Egypt",
  "United Arab Emirates",
  "Saudi Arabia",
  "France",
  "United Kingdom",
  "United States",
  "Other",
];

const TOTAL_STEPS = 5;

function OnboardingPage() {
  const { session, loading } = useRequireSession();
  const { applySession } = useSession();
  const navigate = useNavigate();
  const [step, setStep] = useState(1);
  const [error, setError] = useState<string | null>(null);

  const [profile, setProfile] = useState<Partial<Profile>>({
    displayName: session?.profile.displayName ?? "",
    country: "",
    language: "en",
    household: "individual",
    cookingSkill: "comfortable",
    cuisines: [],
    cookingTime: "30",
    equipment: ["Stovetop"],
    budget: "medium",
    eatOutFrequency: "sometimes",
    goals: [],
    mealRoutine: { breakfast: "08:00", lunch: "13:00", dinner: "20:00" },
  });
  const [restrictions, setRestrictions] = useState<Restriction[]>(session?.restrictions ?? []);
  const [customLabel, setCustomLabel] = useState("");
  const [customKind, setCustomKind] = useState<"allergy" | "intolerance" | "avoid">("allergy");

  const patch = (value: Partial<Profile>) => setProfile((current) => ({ ...current, ...value }));

  const toggle = (key: "cuisines" | "equipment" | "goals", value: string) => {
    const current = profile[key] ?? [];
    patch({
      [key]: current.includes(value)
        ? current.filter((item) => item !== value)
        : [...current, value],
    } as Partial<Profile>);
  };

  const addRestriction = (label: string, kind: "allergy" | "intolerance" | "avoid") => {
    const trimmed = label.trim();
    if (!trimmed) return;
    if (restrictions.some((item) => item.label.toLowerCase() === trimmed.toLowerCase())) return;
    setRestrictions((current) => [
      ...current,
      { id: `local-${trimmed}`, kind, label: trimmed, notes: null },
    ]);
    setCustomLabel("");
  };

  const finish = useMutation({
    mutationFn: async () => {
      const existing = new Set(
        (session?.restrictions ?? []).map((item) => item.label.toLowerCase()),
      );
      for (const restriction of restrictions) {
        if (restriction.id.startsWith("local-") && !existing.has(restriction.label.toLowerCase())) {
          await api.addRestriction({ kind: restriction.kind, label: restriction.label });
        }
      }
      return api.updateProfile({ ...profile, onboarded: true });
    },
    onSuccess: (result) => {
      if (session) {
        applySession({ ...session, profile: result.profile, restrictions: result.restrictions });
      }
      toast.success("Your preferences are saved.");
      void navigate({ to: "/" });
    },
    onError: (mutationError) => setError(errorMessage(mutationError)),
  });

  if (loading || !session) {
    return (
      <Screen>
        <div className="py-10 text-center text-sm text-ink-soft">Loading your setup…</div>
      </Screen>
    );
  }

  const canContinue =
    step === 1 || (step === 2 && (profile.cuisines?.length ?? 0) > 0) || step >= 3;

  return (
    <main className="min-h-dvh bg-white">
      <Screen className="pb-12">
        <header className="mb-5 flex items-center gap-3">
          {step > 1 ? (
            <button
              type="button"
              onClick={() => setStep((value) => Math.max(1, value - 1))}
              className="flex size-10 items-center justify-center rounded-full border border-border bg-white text-ink"
              aria-label="Previous step"
            >
              <ArrowLeft className="size-4" aria-hidden="true" />
            </button>
          ) : (
            <BrandMark className="h-9 w-auto" />
          )}
          <div className="flex-1">
            <Progress value={(step / TOTAL_STEPS) * 100} label={`Step ${step} of ${TOTAL_STEPS}`} />
          </div>
        </header>

        {step === 1 && (
          <section className="animate-fade-up">
            <h1 className="text-2xl font-extrabold text-ink">A little about you</h1>
            <p className="mt-1.5 text-sm text-ink-soft">
              Only what helps personalise food suggestions.
            </p>
            <div className="mt-5 space-y-4">
              <Field label="Display name (optional)">
                <input
                  className={inputClass}
                  value={profile.displayName ?? ""}
                  onChange={(event) => patch({ displayName: event.target.value })}
                  placeholder="What should we call you?"
                />
              </Field>
              <div>
                <p className="mb-1.5 text-xs font-bold uppercase tracking-wide text-ink-soft">
                  Country or region
                </p>
                <div className="flex flex-wrap gap-2">
                  {COUNTRIES.slice(0, 6).map((country) => (
                    <Chip
                      key={country}
                      active={profile.country === country}
                      onClick={() => patch({ country })}
                    >
                      {country}
                    </Chip>
                  ))}
                </div>
                <select
                  className={`${inputClass} mt-2`}
                  value={profile.country ?? ""}
                  onChange={(event) => patch({ country: event.target.value })}
                  aria-label="Country or region"
                >
                  <option value="">Choose another country</option>
                  {COUNTRIES.map((country) => (
                    <option key={country} value={country}>
                      {country}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <p className="mb-1.5 text-xs font-bold uppercase tracking-wide text-ink-soft">
                  Preferred language
                </p>
                <div className="flex gap-2">
                  <Chip
                    active={profile.language === "en"}
                    onClick={() => patch({ language: "en" })}
                  >
                    English
                  </Chip>
                  <Chip
                    active={profile.language === "ar"}
                    onClick={() => patch({ language: "ar" })}
                  >
                    العربية
                  </Chip>
                </div>
                <p className="mt-1.5 text-xs text-ink-soft">
                  Arabic interface support is being prepared; food names already include Arabic.
                </p>
              </div>
              <div>
                <p className="mb-1.5 text-xs font-bold uppercase tracking-wide text-ink-soft">
                  Who are you cooking for?
                </p>
                <div className="flex flex-wrap gap-2">
                  {(
                    [
                      ["individual", "Just me"],
                      ["couple", "Two of us"],
                      ["family", "Family"],
                      ["other", "Other"],
                    ] as const
                  ).map(([value, label]) => (
                    <Chip
                      key={value}
                      active={profile.household === value}
                      onClick={() => patch({ household: value })}
                    >
                      {label}
                    </Chip>
                  ))}
                </div>
              </div>
              <div>
                <p className="mb-1.5 text-xs font-bold uppercase tracking-wide text-ink-soft">
                  How comfortable are you in the kitchen?
                </p>
                <div className="flex flex-wrap gap-2">
                  {(
                    [
                      ["beginner", "Beginner"],
                      ["comfortable", "Comfortable"],
                      ["confident", "Confident"],
                    ] as const
                  ).map(([value, label]) => (
                    <Chip
                      key={value}
                      active={profile.cookingSkill === value}
                      onClick={() => patch({ cookingSkill: value })}
                    >
                      {label}
                    </Chip>
                  ))}
                </div>
              </div>
            </div>
          </section>
        )}

        {step === 2 && (
          <section className="animate-fade-up">
            <h1 className="text-2xl font-extrabold text-ink">What do you enjoy eating?</h1>
            <p className="mt-1.5 text-sm text-ink-soft">
              Pick a few cuisines and we will lean towards them. You can change this later.
            </p>
            <div className="mt-4 flex flex-wrap gap-2">
              {CUISINES.map((cuisine) => (
                <Chip
                  key={cuisine}
                  active={(profile.cuisines ?? []).includes(cuisine)}
                  onClick={() => toggle("cuisines", cuisine)}
                >
                  {cuisine}
                </Chip>
              ))}
            </div>
            <div className="mt-5">
              <p className="mb-1.5 text-xs font-bold uppercase tracking-wide text-ink-soft">
                How long do you like to cook?
              </p>
              <div className="flex flex-wrap gap-2">
                {(
                  [
                    ["15", "Under 20 min"],
                    ["30", "About 30 min"],
                    ["45", "45–60 min"],
                    ["60", "I like a long cook"],
                  ] as const
                ).map(([value, label]) => (
                  <Chip
                    key={value}
                    active={profile.cookingTime === value}
                    onClick={() => patch({ cookingTime: value })}
                  >
                    {label}
                  </Chip>
                ))}
              </div>
            </div>
            <div className="mt-5">
              <p className="mb-1.5 text-xs font-bold uppercase tracking-wide text-ink-soft">
                What equipment do you have?
              </p>
              <div className="flex flex-wrap gap-2">
                {EQUIPMENT.map((item) => (
                  <Chip
                    key={item}
                    active={(profile.equipment ?? []).includes(item)}
                    onClick={() => toggle("equipment", item)}
                  >
                    {item}
                  </Chip>
                ))}
              </div>
            </div>
            <div className="mt-5">
              <p className="mb-1.5 text-xs font-bold uppercase tracking-wide text-ink-soft">
                How often do you eat out?
              </p>
              <div className="flex flex-wrap gap-2">
                {(
                  [
                    ["rarely", "Rarely"],
                    ["sometimes", "Sometimes"],
                    ["often", "Often"],
                  ] as const
                ).map(([value, label]) => (
                  <Chip
                    key={value}
                    active={profile.eatOutFrequency === value}
                    onClick={() => patch({ eatOutFrequency: value })}
                  >
                    {label}
                  </Chip>
                ))}
              </div>
            </div>
          </section>
        )}

        {step === 3 && (
          <section className="animate-fade-up">
            <h1 className="text-2xl font-extrabold text-ink">Allergies and foods to avoid</h1>
            <p className="mt-1.5 text-sm text-ink-soft">
              This is safety information. Caloryn never shows a dish that conflicts with a saved
              allergy, and never treats unknown ingredient information as safe.
            </p>

            {restrictions.length > 0 && (
              <ul className="mt-4 space-y-2">
                {restrictions.map((restriction) => (
                  <li
                    key={restriction.id}
                    className="flex items-center gap-2 rounded-xl border border-border bg-white px-3 py-2.5"
                  >
                    <span className="flex-1 text-sm font-semibold text-ink">
                      {restriction.label}
                    </span>
                    <span className="rounded-md bg-surface px-2 py-1 text-[10px] font-bold uppercase tracking-wide text-ink-soft">
                      {restriction.kind}
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        setRestrictions((current) =>
                          current.filter((item) => item.id !== restriction.id),
                        )
                      }
                      className="flex size-8 items-center justify-center rounded-lg text-ink-soft hover:bg-surface"
                      aria-label={`Remove ${restriction.label}`}
                    >
                      <X className="size-4" aria-hidden="true" />
                    </button>
                  </li>
                ))}
              </ul>
            )}

            <div className="mt-4">
              <p className="mb-1.5 text-xs font-bold uppercase tracking-wide text-ink-soft">
                Common ones
              </p>
              <div className="flex flex-wrap gap-2">
                {COMMON_RESTRICTIONS.filter(
                  (item) =>
                    !restrictions.some(
                      (restriction) => restriction.label.toLowerCase() === item.label.toLowerCase(),
                    ),
                ).map((item) => (
                  <Chip key={item.label} onClick={() => addRestriction(item.label, item.kind)}>
                    <Plus className="size-3.5" aria-hidden="true" /> {item.label}
                  </Chip>
                ))}
              </div>
            </div>

            <Card className="mt-4 p-3.5">
              <p className="mb-2 text-xs font-bold uppercase tracking-wide text-ink-soft">
                Add something specific
              </p>
              <div className="flex gap-2">
                <input
                  className={inputClass}
                  value={customLabel}
                  onChange={(event) => setCustomLabel(event.target.value)}
                  placeholder="e.g. Pistachio"
                  aria-label="Restriction name"
                />
                <select
                  className="min-h-12 rounded-xl border border-input bg-white px-2 text-xs font-semibold"
                  value={customKind}
                  onChange={(event) => setCustomKind(event.target.value as typeof customKind)}
                  aria-label="Restriction type"
                >
                  <option value="allergy">Allergy</option>
                  <option value="intolerance">Intolerance</option>
                  <option value="avoid">Prefer to avoid</option>
                </select>
              </div>
              <button
                type="button"
                onClick={() => addRestriction(customLabel, customKind)}
                className="mt-2 flex min-h-10 w-full items-center justify-center gap-1.5 rounded-xl border border-border bg-white text-xs font-bold text-ink"
              >
                <Plus className="size-3.5" aria-hidden="true" /> Add to my list
              </button>
            </Card>

            <div className="mt-3">
              <InfoNote tone="warn">
                Restaurant and packaged food information can be incomplete. Always check the
                original label or ask the provider when an allergy is serious.
              </InfoNote>
            </div>
          </section>
        )}

        {step === 4 && (
          <section className="animate-fade-up">
            <h1 className="text-2xl font-extrabold text-ink">Your daily rhythm</h1>
            <p className="mt-1.5 text-sm text-ink-soft">
              Meal times help Caloryn put suggestions in the right slot. Everything here is
              optional.
            </p>
            <div className="mt-5 grid grid-cols-3 gap-2">
              {(["breakfast", "lunch", "dinner"] as const).map((slot) => (
                <Field key={slot} label={slot}>
                  <input
                    type="time"
                    className={inputClass}
                    value={profile.mealRoutine?.[slot] ?? ""}
                    onChange={(event) =>
                      patch({
                        mealRoutine: { ...(profile.mealRoutine ?? {}), [slot]: event.target.value },
                      })
                    }
                  />
                </Field>
              ))}
            </div>
            <div className="mt-5">
              <p className="mb-1.5 text-xs font-bold uppercase tracking-wide text-ink-soft">
                What would you like Caloryn to help with?
              </p>
              <div className="flex flex-wrap gap-2">
                {GOALS.map((goal) => (
                  <Chip
                    key={goal}
                    active={(profile.goals ?? []).includes(goal)}
                    onClick={() => toggle("goals", goal)}
                  >
                    {goal}
                  </Chip>
                ))}
              </div>
            </div>
            <div className="mt-4">
              <InfoNote>
                Caloryn does not set weight-loss targets or restrictive diets. It focuses on
                variety, planning and using what you already have.
              </InfoNote>
            </div>
          </section>
        )}

        {step === 5 && (
          <section className="animate-fade-up">
            <h1 className="text-2xl font-extrabold text-ink">Ready when you are</h1>
            <p className="mt-1.5 text-sm text-ink-soft">Check this summary, then start cooking.</p>
            <Card className="mt-4 divide-y divide-border">
              {[
                ["Name", profile.displayName || "Not set"],
                ["Country", profile.country || "Not set"],
                ["Language", profile.language === "ar" ? "العربية" : "English"],
                ["Household", profile.household ?? "individual"],
                [
                  "Cooking time",
                  profile.cookingTime ? `${profile.cookingTime} minutes` : "Not set",
                ],
                ["Cuisines", (profile.cuisines ?? []).join(", ") || "None selected"],
                ["Equipment", (profile.equipment ?? []).join(", ") || "None selected"],
                ["Goals", (profile.goals ?? []).join(", ") || "None selected"],
                [
                  "Allergies and avoids",
                  restrictions.length
                    ? restrictions.map((item) => `${item.label} (${item.kind})`).join(", ")
                    : "None",
                ],
              ].map(([label, value]) => (
                <div key={label} className="flex items-start justify-between gap-4 px-4 py-3">
                  <span className="text-xs font-bold uppercase tracking-wide text-ink-soft">
                    {label}
                  </span>
                  <span className="max-w-[60%] text-right text-sm font-semibold text-ink">
                    {value}
                  </span>
                </div>
              ))}
            </Card>
            <div className="mt-4">
              <InfoNote tone="brand">
                You can edit all of this later in your profile, and every suggestion is checked
                against your allergies.
              </InfoNote>
            </div>
            {error && <p className="mt-3 text-xs font-semibold text-destructive">{error}</p>}
          </section>
        )}

        <div className="mt-6 space-y-2">
          {step < 5 ? (
            <>
              <PrimaryButton
                full
                disabled={!canContinue}
                onClick={() => {
                  if (step === 2 && (profile.cuisines?.length ?? 0) === 0) {
                    setError("Pick at least one cuisine, or skip this step.");
                    return;
                  }
                  setError(null);
                  setStep((value) => value + 1);
                }}
              >
                Continue
              </PrimaryButton>
              <SecondaryButton full onClick={() => setStep((value) => Math.min(5, value + 1))}>
                Skip for now
              </SecondaryButton>
            </>
          ) : (
            <>
              <PrimaryButton full loading={finish.isPending} onClick={() => finish.mutate()}>
                <Check className="size-4" aria-hidden="true" /> Start using Caloryn
              </PrimaryButton>
              <SecondaryButton full onClick={() => setStep(1)}>
                Review my answers
              </SecondaryButton>
            </>
          )}
          {error && step < 5 && (
            <p className="text-center text-xs font-semibold text-destructive">{error}</p>
          )}
        </div>
      </Screen>
    </main>
  );
}
