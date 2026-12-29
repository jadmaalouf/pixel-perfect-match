import { useQuery } from "@tanstack/react-query";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { AlertTriangle, Check, X } from "lucide-react";
import { useEffect, useState } from "react";

import { AppShell } from "@/components/app/AppShell";
import { FoodImage } from "@/components/app/FoodImage";
import {
  AllergenChips,
  Card,
  EmptyState,
  ErrorBlock,
  Field,
  InfoNote,
  LoadingBlock,
  NutritionGrid,
  PageHeader,
  PrimaryButton,
  SafetyBanner,
  Screen,
  SecondaryButton,
  SectionHeading,
  inputClass,
} from "@/components/app/ui";
import { VerificationBadge, linkButtonClass } from "@/components/scan/badges";
import { api } from "@/lib/api";
import { todayISO } from "@/lib/date";
import { errorMessage, useAppMutation, useRequireSession } from "@/lib/session";
import { MEAL_SLOTS, SLOT_LABELS, type MealSlot } from "@/lib/types";

const KINDS = ["photo", "barcode", "label"] as const;
type ScanKind = (typeof KINDS)[number];

interface ReviewSearch {
  dish?: string | undefined;
  kind?: ScanKind | undefined;
}

export const Route = createFileRoute("/scan/review")({
  validateSearch: (search: Record<string, unknown>): ReviewSearch => {
    const dish = typeof search["dish"] === "string" ? search["dish"] : undefined;
    const rawKind = typeof search["kind"] === "string" ? search["kind"] : "";
    const kind = KINDS.includes(rawKind as ScanKind) ? (rawKind as ScanKind) : undefined;
    return { dish, kind };
  },
  head: () => ({
    meta: [{ title: "Review your scan — Caloryn" }],
  }),
  component: ReviewPage,
});

const PREPARATIONS = [
  "As described in the recipe",
  "Grilled",
  "Fried",
  "Baked",
  "Boiled or steamed",
  "Raw or fresh",
  "Not sure",
];

const UNCERTAIN = [
  "Portion size — a dish name cannot weigh your plate. Note roughly how much you ate.",
  "Hidden oils, sauces and dressings — the usual source of surprise calories.",
  "The exact recipe — every kitchen and brand differs, so the ingredient list can change.",
];

function ReviewPage() {
  const { loading, ready } = useRequireSession();
  const { dish: dishSlug, kind } = Route.useSearch();
  const navigate = useNavigate();

  const dishQuery = useQuery({
    queryKey: ["dish", dishSlug ?? ""],
    queryFn: () => api.dish(dishSlug ?? ""),
    enabled: Boolean(dishSlug) && ready,
  });
  const dish = dishQuery.data?.dish ?? null;

  const [title, setTitle] = useState("");
  const [slot, setSlot] = useState<MealSlot>("lunch");
  const [date, setDate] = useState(todayISO());
  const [portion, setPortion] = useState("");
  const [preparation, setPreparation] = useState(PREPARATIONS[0] ?? "");
  const [ingredients, setIngredients] = useState("");
  const [note, setNote] = useState("");
  const [seeded, setSeeded] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  useEffect(() => {
    if (!dish || seeded) return;
    setTitle(dish.name);
    setSlot(dish.mealTypes[0] ?? "lunch");
    setIngredients(dish.ingredients.map((item) => item.name).join(", "));
    setSeeded(true);
  }, [dish, seeded]);

  const save = useAppMutation(
    (payload: Parameters<typeof api.saveScan>[0]) => api.saveScan(payload),
    {
      successMessage: "Saved to your journal",
      invalidate: ["journal", "scan-history"],
      onSuccess: () => {
        void navigate({ to: "/journal" });
      },
    },
  );

  const shell = (children: React.ReactNode) => (
    <AppShell>
      <Screen>{children}</Screen>
    </AppShell>
  );

  if (loading || !ready) {
    return shell(<LoadingBlock label="Opening the review" rows={3} />);
  }

  if (!dishSlug) {
    return shell(
      <>
        <PageHeader title="Review a scan" back="/scan" />
        <EmptyState
          title="Nothing to review yet"
          body="Start from the scanner and pick a dish, a barcode or a label. Caloryn never guesses what you ate."
          action={
            <Link to="/scan" className={linkButtonClass}>
              Open the scanner
            </Link>
          }
        />
      </>,
    );
  }

  if (dishQuery.isLoading) {
    return shell(<LoadingBlock label="Loading the dish" rows={3} />);
  }

  if (dishQuery.isError) {
    return shell(
      <>
        <PageHeader title="Review a scan" back="/scan" />
        <ErrorBlock
          message={errorMessage(dishQuery.error)}
          onRetry={() => void dishQuery.refetch()}
        />
      </>,
    );
  }

  if (!dish) {
    return shell(
      <>
        <PageHeader title="Review a scan" back="/scan" />
        <EmptyState
          title="That dish is not in the catalogue"
          body="It may have been renamed or removed. Pick another dish from the scanner."
          action={
            <Link to="/scan" className={linkButtonClass}>
              Back to the scanner
            </Link>
          }
        />
      </>,
    );
  }

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    if (!title.trim()) {
      setFormError("Give this entry a name so you recognise it later.");
      return;
    }
    setFormError(null);
    const trimmedNote = note.trim();
    const trimmedPortion = portion.trim();
    save.mutate({
      kind: kind ?? "photo",
      mode: "manual",
      title: title.trim(),
      dishId: dish.id,
      date,
      slot,
      note: [trimmedNote, trimmedPortion ? `Portion: ${trimmedPortion}` : ""]
        .filter(Boolean)
        .join(" · "),
      corrections: {
        kind: kind ?? "photo",
        portion: trimmedPortion,
        preparation,
        ingredients: ingredients
          .split(",")
          .map((item) => item.trim())
          .filter(Boolean),
        note: trimmedNote,
      },
    });
  };

  const sourceLabel = kind === "photo" ? "Your selection" : "Identified food";

  return shell(
    <>
      <PageHeader
        title={kind === "photo" ? "Review your selection" : "Review this food"}
        subtitle="Correct anything you know better — everything below is an estimate until you save it."
        back="/scan"
      />

      <Card className="overflow-hidden">
        <div className="flex items-start gap-3 p-4">
          <FoodImage
            imageKey={dish.imageKey}
            alt={dish.name}
            className="size-20 shrink-0"
            rounded="lg"
          />
          <div className="min-w-0 flex-1">
            <p className="text-[11px] font-bold uppercase tracking-wide text-brand-700">
              {sourceLabel}
            </p>
            <h2 className="text-base font-extrabold leading-snug text-ink">{dish.name}</h2>
            <p className="mt-0.5 text-xs text-ink-soft">
              {dish.cuisine} · {dish.prepMinutes + dish.cookMinutes} min · {dish.servings} serving
              {dish.servings === 1 ? "" : "s"}
            </p>
            <div className="mt-1.5 flex flex-wrap gap-1.5">
              <VerificationBadge verification={dish.verification} />
            </div>
          </div>
        </div>
        <div className="space-y-2 border-t border-border p-4">
          <p className="text-xs font-bold uppercase tracking-wide text-ink-soft">
            Declared allergens
          </p>
          <AllergenChips allergens={dish.allergens} />
          {kind === "photo" ? (
            <InfoNote tone="warn">
              Photo recognition is not configured on this deployment. This is the dish you picked,
              not one Caloryn recognised from your photo.
            </InfoNote>
          ) : (
            <InfoNote>
              Values come from the catalogue record, not from the package in your hand.
            </InfoNote>
          )}
        </div>
      </Card>

      <form onSubmit={submit} className="mt-4 space-y-3" noValidate>
        <Card className="space-y-3 p-4">
          <SectionHeading title="Your entry" hint="Fix the name, meal and portion before saving." />

          <Field label="Food name">
            <input
              value={title}
              onChange={(event) => setTitle(event.target.value)}
              placeholder="What did you eat?"
              aria-label="Food name"
              className={inputClass}
            />
          </Field>

          <div className="grid grid-cols-2 gap-3">
            <Field label="Meal">
              <select
                value={slot}
                onChange={(event) => setSlot(event.target.value as MealSlot)}
                aria-label="Meal slot"
                className={inputClass}
              >
                {MEAL_SLOTS.map((option) => (
                  <option key={option} value={option}>
                    {SLOT_LABELS[option]}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Date">
              <input
                type="date"
                value={date}
                onChange={(event) => setDate(event.target.value)}
                aria-label="Date"
                className={inputClass}
              />
            </Field>
          </div>

          <Field label="Portion note" hint="e.g. one plate, about 250 g, half a portion.">
            <input
              value={portion}
              onChange={(event) => setPortion(event.target.value)}
              placeholder="How much did you eat?"
              aria-label="Portion note"
              className={inputClass}
            />
          </Field>

          <Field label="Preparation method">
            <select
              value={preparation}
              onChange={(event) => setPreparation(event.target.value)}
              aria-label="Preparation method"
              className={inputClass}
            >
              {PREPARATIONS.map((option) => (
                <option key={option} value={option}>
                  {option}
                </option>
              ))}
            </select>
          </Field>

          <Field
            label="Ingredients"
            hint="Comma separated. Add or remove anything you know was different."
          >
            <textarea
              value={ingredients}
              onChange={(event) => setIngredients(event.target.value)}
              rows={3}
              aria-label="Ingredient list"
              className="w-full rounded-xl border border-input bg-white px-3.5 py-2.5 text-sm text-ink placeholder:text-ink-soft/70 focus:border-brand-400 focus:outline-none focus:ring-2 focus:ring-brand-200"
            />
          </Field>

          <Field
            label="Note"
            hint="Sauces, extras, who cooked it — anything that changes the numbers."
          >
            <textarea
              value={note}
              onChange={(event) => setNote(event.target.value)}
              rows={2}
              placeholder="Optional"
              aria-label="Note"
              className="w-full rounded-xl border border-input bg-white px-3.5 py-2.5 text-sm text-ink placeholder:text-ink-soft/70 focus:border-brand-400 focus:outline-none focus:ring-2 focus:ring-brand-200"
            />
          </Field>

          {formError && (
            <p role="alert" className="text-xs font-semibold text-destructive">
              {formError}
            </p>
          )}
        </Card>

        <Card className="space-y-3 p-4">
          <SectionHeading title="Estimated values" hint="Per serving" />
          <NutritionGrid
            nutrition={dish.nutritionPerServing}
            note={`Estimate from ${dish.nutritionSource}. A guide, not a measurement of your plate.`}
          />
        </Card>

        <Card className="p-4">
          <SectionHeading title="What is uncertain" />
          <ul className="space-y-2 text-xs leading-relaxed text-ink-soft">
            {UNCERTAIN.map((item) => (
              <li key={item} className="flex gap-2">
                <AlertTriangle
                  className="mt-0.5 size-3.5 shrink-0 text-amber-700"
                  aria-hidden="true"
                />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </Card>

        <div className="space-y-2">
          <SafetyBanner safe={dish.safety.safe} warnings={dish.safety.warnings} />
          {dish.safety.unknown && (
            <InfoNote tone="warn">
              Caloryn has no allergen record for this dish, so treat the allergen list as
              incomplete.
            </InfoNote>
          )}
        </div>

        <div className="grid gap-2 pt-1">
          <PrimaryButton type="submit" full loading={save.isPending}>
            <Check className="size-4" aria-hidden="true" /> Save to my day
          </PrimaryButton>
          <SecondaryButton full onClick={() => void navigate({ to: "/scan" })}>
            <X className="size-4" aria-hidden="true" /> Discard
          </SecondaryButton>
        </div>
      </form>
    </>,
  );
}
