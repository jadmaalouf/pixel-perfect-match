import { useState } from "react";

import { Chip, Field, PrimaryButton, SecondaryButton, inputClass } from "@/components/app/ui";
import { MEAL_SLOTS, SLOT_LABELS, type MealSlot } from "@/lib/types";

/** Date + slot chooser shared by "move meal" and "add to plan" actions. */
export function DateSlotPicker({
  initialDate,
  initialSlot,
  submitLabel,
  onSubmit,
  submitting,
  onCancel,
}: {
  initialDate: string;
  initialSlot: MealSlot;
  submitLabel: string;
  onSubmit: (value: { date: string; slot: MealSlot }) => void;
  submitting?: boolean;
  onCancel?: () => void;
}) {
  const [date, setDate] = useState(initialDate);
  const [slot, setSlot] = useState<MealSlot>(initialSlot);

  return (
    <div className="mt-3 rounded-2xl border border-brand-200 bg-brand-50/50 p-3">
      <Field label="Date">
        <input
          type="date"
          value={date}
          onChange={(event) => setDate(event.target.value)}
          aria-label="Pick a date"
          className={inputClass}
        />
      </Field>
      <div className="mt-3">
        <p className="mb-1.5 text-xs font-bold uppercase tracking-wide text-ink-soft">Meal slot</p>
        <div className="flex flex-wrap gap-1.5">
          {MEAL_SLOTS.map((option) => (
            <Chip key={option} active={slot === option} onClick={() => setSlot(option)}>
              {SLOT_LABELS[option]}
            </Chip>
          ))}
        </div>
      </div>
      <div className="mt-3 flex flex-wrap gap-2">
        <PrimaryButton
          onClick={() => onSubmit({ date, slot })}
          loading={Boolean(submitting)}
          disabled={!date}
          className="flex-1"
        >
          {submitLabel}
        </PrimaryButton>
        {onCancel && <SecondaryButton onClick={onCancel}>Cancel</SecondaryButton>}
      </div>
    </div>
  );
}
