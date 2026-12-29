import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { Check, ClipboardList, Save } from "lucide-react";
import { useState } from "react";

import { AppShell } from "@/components/app/AppShell";
import {
  Card,
  Field,
  InfoNote,
  LoadingBlock,
  PageHeader,
  PrimaryButton,
  Screen,
  SectionHeading,
  inputClass,
} from "@/components/app/ui";
import { NeedsConfirmationBadge } from "@/components/scan/badges";
import { api } from "@/lib/api";
import { todayISO } from "@/lib/date";
import { useAppMutation, useRequireSession } from "@/lib/session";
import { MEAL_SLOTS, SLOT_LABELS, type MealSlot } from "@/lib/types";

export const Route = createFileRoute("/scan/label")({
  head: () => ({
    meta: [{ title: "Nutrition label — Caloryn" }],
  }),
  component: LabelPage,
});

const textareaClass =
  "w-full rounded-xl border border-input bg-white px-3.5 py-2.5 text-sm text-ink placeholder:text-ink-soft/70 focus:border-brand-400 focus:outline-none focus:ring-2 focus:ring-brand-200";

function toNumber(value: string): number {
  const parsed = Number(value.replace(",", ".").trim());
  return Number.isFinite(parsed) && parsed > 0 ? parsed : 0;
}

function LabelPage() {
  const { loading, ready } = useRequireSession();
  const navigate = useNavigate();

  const [name, setName] = useState("");
  const [servingSize, setServingSize] = useState("100 g");
  const [energy, setEnergy] = useState("");
  const [protein, setProtein] = useState("");
  const [carbs, setCarbs] = useState("");
  const [fat, setFat] = useState("");
  const [sugar, setSugar] = useState("");
  const [sodium, setSodium] = useState("");
  const [ingredientsText, setIngredientsText] = useState("");
  const [allergensText, setAllergensText] = useState("");
  const [date, setDate] = useState(todayISO());
  const [slot, setSlot] = useState<MealSlot>("lunch");
  const [confirmed, setConfirmed] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const save = useAppMutation(
    (payload: Parameters<typeof api.saveScan>[0]) => api.saveScan(payload),
    {
      successMessage: "Label values saved — check them in your journal",
      invalidate: ["journal", "scan-history"],
      onSuccess: () => {
        void navigate({ to: "/journal" });
      },
    },
  );

  if (loading || !ready) {
    return (
      <AppShell>
        <Screen>
          <LoadingBlock label="Opening the label form" rows={3} />
        </Screen>
      </AppShell>
    );
  }

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    if (!name.trim()) {
      setFormError("Name the food or product printed on the label.");
      return;
    }
    if (toNumber(energy) <= 0) {
      setFormError("Enter the energy in kcal exactly as the label shows it.");
      return;
    }
    if (!confirmed) {
      setFormError("Tick the confirmation to show you checked these values against the label.");
      return;
    }
    setFormError(null);
    const trimmedAllergens = allergensText.trim();
    save.mutate({
      kind: "label",
      mode: "manual",
      title: name.trim(),
      date,
      slot,
      note: trimmedAllergens
        ? `Typed from the label · Allergen statement: ${trimmedAllergens}`
        : "Typed from the package label",
      corrections: {
        servingSize: servingSize.trim(),
        energyKcal: toNumber(energy),
        proteinG: toNumber(protein),
        carbsG: toNumber(carbs),
        fatG: toNumber(fat),
        sugarG: toNumber(sugar),
        sodiumMg: toNumber(sodium),
        ingredients: ingredientsText
          .split(",")
          .map((item) => item.trim())
          .filter(Boolean),
        allergenStatement: trimmedAllergens,
        confirmed: true,
        source: "typed from the package label",
      },
    });
  };

  const preview = [
    { label: "Energy", value: energy ? `${energy} kcal` : "—" },
    { label: "Protein", value: protein ? `${protein} g` : "—" },
    { label: "Carbs", value: carbs ? `${carbs} g` : "—" },
    { label: "Fat", value: fat ? `${fat} g` : "—" },
    { label: "Sugar", value: sugar ? `${sugar} g` : "—" },
    { label: "Sodium", value: sodium ? `${sodium} mg` : "—" },
  ];

  return (
    <AppShell>
      <Screen>
        <PageHeader
          title="Nutrition label"
          subtitle="Type the values from the package. Caloryn stores them as label data that needs confirmation."
          back="/scan"
        />

        <div className="space-y-4">
          <InfoNote tone="warn">
            Automatic label reading (OCR) is not configured on this deployment — nothing is scanned
            or extracted. Everything below is what you type, and it stays marked “needs
            confirmation” until you tick the checkbox and save.
          </InfoNote>

          <form onSubmit={submit} className="space-y-3" noValidate>
            <Card className="space-y-3 p-4">
              <SectionHeading title="What is this label for?" />
              <Field label="Food or product name">
                <input
                  value={name}
                  onChange={(event) => setName(event.target.value)}
                  placeholder="e.g. Greek yogurt, full fat"
                  aria-label="Food or product name"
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
            </Card>

            <Card className="space-y-3 p-4">
              <SectionHeading
                title="Nutrition per serving"
                hint="Copy the numbers exactly as printed."
              />
              <Field label="Serving size" hint="e.g. 100 g, 1 cup (240 ml), 1 bar (40 g).">
                <input
                  value={servingSize}
                  onChange={(event) => setServingSize(event.target.value)}
                  aria-label="Serving size"
                  className={inputClass}
                />
              </Field>
              <div className="grid grid-cols-2 gap-3">
                <Field label="Energy (kcal)">
                  <input
                    value={energy}
                    onChange={(event) => setEnergy(event.target.value)}
                    inputMode="decimal"
                    placeholder="e.g. 250"
                    aria-label="Energy in kilocalories"
                    className={inputClass}
                  />
                </Field>
                <Field label="Protein (g)">
                  <input
                    value={protein}
                    onChange={(event) => setProtein(event.target.value)}
                    inputMode="decimal"
                    placeholder="e.g. 12"
                    aria-label="Protein in grams"
                    className={inputClass}
                  />
                </Field>
                <Field label="Carbohydrate (g)">
                  <input
                    value={carbs}
                    onChange={(event) => setCarbs(event.target.value)}
                    inputMode="decimal"
                    placeholder="e.g. 30"
                    aria-label="Carbohydrate in grams"
                    className={inputClass}
                  />
                </Field>
                <Field label="Fat (g)">
                  <input
                    value={fat}
                    onChange={(event) => setFat(event.target.value)}
                    inputMode="decimal"
                    placeholder="e.g. 9"
                    aria-label="Fat in grams"
                    className={inputClass}
                  />
                </Field>
                <Field label="Sugars (g)">
                  <input
                    value={sugar}
                    onChange={(event) => setSugar(event.target.value)}
                    inputMode="decimal"
                    placeholder="e.g. 5"
                    aria-label="Sugars in grams"
                    className={inputClass}
                  />
                </Field>
                <Field label="Sodium (mg)">
                  <input
                    value={sodium}
                    onChange={(event) => setSodium(event.target.value)}
                    inputMode="decimal"
                    placeholder="e.g. 120"
                    aria-label="Sodium in milligrams"
                    className={inputClass}
                  />
                </Field>
              </div>
            </Card>

            <Card className="space-y-3 p-4">
              <SectionHeading
                title="Ingredients and allergens"
                hint="Comma separated for ingredients."
              />
              <Field label="Ingredient list">
                <textarea
                  value={ingredientsText}
                  onChange={(event) => setIngredientsText(event.target.value)}
                  rows={3}
                  placeholder="Milk, cultures, salt"
                  aria-label="Ingredient list from the label"
                  className={textareaClass}
                />
              </Field>
              <Field label="Allergen statement" hint="Copy the “may contain” wording too.">
                <textarea
                  value={allergensText}
                  onChange={(event) => setAllergensText(event.target.value)}
                  rows={2}
                  placeholder="Contains milk. May contain nuts."
                  aria-label="Allergen statement from the label"
                  className={textareaClass}
                />
              </Field>
            </Card>

            <Card className="space-y-3 p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <SectionHeading title="Your values" />
                <NeedsConfirmationBadge />
              </div>
              <div className="grid grid-cols-3 gap-2">
                {preview.map((item) => (
                  <div key={item.label} className="rounded-xl bg-surface px-2 py-2.5 text-center">
                    <p className="text-[11px] font-semibold uppercase tracking-wide text-ink-soft">
                      {item.label}
                    </p>
                    <p className="mt-0.5 text-sm font-extrabold text-ink">{item.value}</p>
                  </div>
                ))}
              </div>
              <p className="text-[11px] leading-relaxed text-ink-soft">
                These are your typed values, not something Caloryn read. Check them against the
                package before saving.
              </p>

              <label className="flex min-h-12 cursor-pointer items-start gap-3 rounded-xl border border-border bg-white px-3 py-3">
                <input
                  type="checkbox"
                  checked={confirmed}
                  onChange={(event) => {
                    setConfirmed(event.target.checked);
                    setFormError(null);
                  }}
                  className="mt-0.5 size-5 shrink-0 accent-brand-500"
                />
                <span className="text-xs font-semibold leading-relaxed text-ink">
                  I checked these values against the label
                </span>
              </label>

              {formError && (
                <p role="alert" className="text-xs font-semibold text-destructive">
                  {formError}
                </p>
              )}

              <PrimaryButton type="submit" full loading={save.isPending}>
                <Save className="size-4" aria-hidden="true" /> Save label values
              </PrimaryButton>
              <p className="flex items-start gap-1.5 text-[11px] leading-relaxed text-ink-soft">
                <ClipboardList className="mt-0.5 size-3 shrink-0" aria-hidden="true" />
                <span>
                  Saved entries appear in your journal marked as label data. You can edit or remove
                  them there.
                </span>
              </p>
            </Card>
          </form>

          <InfoNote tone="brand">
            <span className="inline-flex items-center gap-1.5">
              <Check className="size-3.5" aria-hidden="true" /> Only the values you type are stored
              — no image is uploaded.
            </span>
          </InfoNote>
        </div>
      </Screen>
    </AppShell>
  );
}
