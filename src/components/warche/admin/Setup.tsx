import { useState, type FormEvent } from "react";

import { removeDemoData, saveCategory, saveSettings, saveZone } from "@/lib/api/admin";
import type { Category, Zone } from "@/lib/types";

import { toCents, useAction, type AdminData } from "./shared";

export function Setup({ data }: { data: AdminData }) {
  const act = useAction();
  const [confirming, setConfirming] = useState(false);
  const { settings } = data;
  const hasDemo = data.products.some((p) => p.demo) || data.zones.some((z) => z.demo);

  function submitSettings(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    void act(() =>
      saveSettings({
        data: {
          lbpRate: form.get("rate") ? Number(form.get("rate")) : null,
          reviewThresholdCents: form.get("threshold") ? toCents(form.get("threshold")) : null,
          contact: String(form.get("contact")),
        },
      }),
    );
  }

  return (
    <>
      <form onSubmit={submitSettings} className="panel grid gap-3 p-4 sm:grid-cols-3">
        <h2 className="sm:col-span-3">Business settings</h2>
        <label className="field">
          LBP per 1 USD (empty hides LBP)
          <input
            className="input"
            name="rate"
            type="number"
            min="1"
            step="any"
            defaultValue={settings.lbpRate ?? ""}
          />
        </label>
        <label className="field">
          Manual review from order total (USD)
          <input
            className="input"
            name="threshold"
            type="number"
            min="0"
            step="0.01"
            defaultValue={
              settings.reviewThresholdCents !== null ? settings.reviewThresholdCents / 100 : ""
            }
          />
        </label>
        <label className="field">
          Public contact details
          <input className="input" name="contact" defaultValue={settings.contact} />
        </label>
        <button className="btn btn-primary">Save settings</button>
      </form>

      <section className="panel grid gap-3 p-4">
        <h2>Delivery areas</h2>
        {data.zones.map((z) => (
          <ZoneForm key={z.id} zone={z} />
        ))}
        <ZoneForm />
      </section>

      <section className="panel grid gap-3 p-4">
        <h2>Categories</h2>
        {data.categories.map((c) => (
          <CategoryForm key={c.id} category={c} />
        ))}
        <CategoryForm />
      </section>

      {hasDemo && (
        <button
          className="btn !text-destructive"
          onClick={() =>
            confirming ? void act(() => removeDemoData(), "Demo data removed") : setConfirming(true)
          }
          onBlur={() => setConfirming(false)}
        >
          {confirming
            ? "Click again to permanently remove demo products and areas"
            : "Remove demo data"}
        </button>
      )}
    </>
  );
}

function ZoneForm({ zone }: { zone?: Zone }) {
  const act = useAction();
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const element = event.currentTarget;
    const form = new FormData(element);
    const data = {
      id: zone?.id ?? null,
      name: String(form.get("name")),
      feeCents: toCents(form.get("fee")),
      active: form.has("active"),
    };
    if ((await act(() => saveZone({ data }))) && !zone) element.reset();
  }
  return (
    <form onSubmit={submit} className="flex flex-wrap items-center gap-2">
      <input
        className="input !w-auto flex-1"
        name="name"
        placeholder="New area"
        aria-label="Area name"
        defaultValue={zone?.name}
        required
      />
      <input
        className="input !w-28"
        name="fee"
        type="number"
        min="0"
        step="0.01"
        placeholder="Fee USD"
        aria-label="Fee in USD"
        defaultValue={zone ? zone.feeCents / 100 : ""}
        required
      />
      <label className="text-sm">
        <input type="checkbox" name="active" defaultChecked={zone?.active ?? true} /> Active
      </label>
      <button className="btn">{zone ? "Save" : "Add"}</button>
    </form>
  );
}

function CategoryForm({ category }: { category?: Category }) {
  const act = useAction();
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const element = event.currentTarget;
    const form = new FormData(element);
    const data = {
      id: category?.id ?? null,
      name: { en: String(form.get("en")), ar: String(form.get("ar")), fr: String(form.get("fr")) },
      archived: form.has("archived"),
    };
    if ((await act(() => saveCategory({ data }))) && !category) element.reset();
  }
  return (
    <form
      onSubmit={submit}
      className="grid items-center gap-2 sm:grid-cols-[1fr_1fr_1fr_auto_auto]"
    >
      <input
        className="input"
        name="en"
        placeholder="English"
        aria-label="English name"
        defaultValue={category?.name.en}
        required
      />
      <input
        className="input"
        name="ar"
        placeholder="Arabic"
        aria-label="Arabic name"
        defaultValue={category?.name.ar}
        dir="rtl"
      />
      <input
        className="input"
        name="fr"
        placeholder="French"
        aria-label="French name"
        defaultValue={category?.name.fr}
      />
      <label className="text-sm">
        <input type="checkbox" name="archived" defaultChecked={category?.archived} /> Archived
      </label>
      <button className="btn">{category ? "Save" : "Add"}</button>
    </form>
  );
}
