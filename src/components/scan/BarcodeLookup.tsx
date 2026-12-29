import { useMutation } from "@tanstack/react-query";
import { Link, useNavigate } from "@tanstack/react-router";
import { Check, Heart, ScanBarcode } from "lucide-react";
import { useState } from "react";

import { FoodImage } from "@/components/app/FoodImage";
import {
  AllergenChips,
  Card,
  ErrorBlock,
  Field,
  InfoNote,
  LoadingBlock,
  NutritionGrid,
  PrimaryButton,
  SecondaryButton,
  inputClass,
} from "@/components/app/ui";
import { VerificationBadge, linkButtonClass } from "@/components/scan/badges";
import { normalizeProduct } from "@/components/scan/product";
import { api } from "@/lib/api";
import { todayISO } from "@/lib/date";
import { errorMessage, useAppMutation } from "@/lib/session";
import type { MealSlot, Product } from "@/lib/types";

type SaveScanPayload = Parameters<typeof api.saveScan>[0];

function slotForNow(): MealSlot {
  const hour = new Date().getHours();
  if (hour < 11) return "breakfast";
  if (hour < 15) return "lunch";
  if (hour < 19) return "dinner";
  return "snack";
}

/**
 * Barcode entry shared by the scanner hub and /scan/barcode.
 * Only sample catalogue records exist here, so every result is labelled.
 */
export function BarcodeLookup() {
  const navigate = useNavigate();
  const [barcode, setBarcode] = useState("");
  const [formError, setFormError] = useState<string | null>(null);

  const lookup = useMutation({
    mutationFn: (code: string) => api.analyze({ kind: "barcode", barcode: code }),
  });

  const save = useAppMutation((payload: SaveScanPayload) => api.saveScan(payload), {
    successMessage: "Added to your journal",
    invalidate: ["journal"],
    onSuccess: () => {
      void navigate({ to: "/journal" });
    },
  });

  const favourite = useAppMutation((productId: string) => api.addFavorite("product", productId), {
    successMessage: "Product saved to favourites",
    invalidate: ["favorites"],
  });

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    const code = barcode.replace(/\s+/g, "");
    if (!code) {
      setFormError("Type the numbers printed under the barcode bars.");
      return;
    }
    if (!/^\d{6,14}$/.test(code)) {
      setFormError("Barcodes are 6–14 digits. Check the package and try again.");
      return;
    }
    setFormError(null);
    lookup.mutate(code);
  };

  const result = lookup.data?.result ?? null;
  const product = normalizeProduct(result?.product);

  const saveToDay = (item: Product) => {
    save.mutate({
      kind: "barcode",
      mode: "identified",
      title: item.name,
      productId: item.id,
      date: todayISO(),
      slot: slotForNow(),
      note: `Barcode ${item.barcode} · ${item.brand}`,
      corrections: {
        brand: item.brand,
        packageSize: item.packageSize,
        servingSize: item.servingSize,
        ingredients: item.ingredientsText,
        verification: item.verification,
      },
    });
  };

  return (
    <div className="space-y-4">
      <form onSubmit={submit} className="space-y-3" noValidate>
        <Field label="Barcode number" hint="The digits printed under the bars on the package.">
          <input
            value={barcode}
            onChange={(event) => {
              setBarcode(event.target.value);
              setFormError(null);
            }}
            inputMode="numeric"
            autoComplete="off"
            placeholder="e.g. 000000000001"
            aria-label="Barcode number"
            className={inputClass}
          />
        </Field>
        {formError && (
          <p role="alert" className="text-xs font-semibold text-destructive">
            {formError}
          </p>
        )}
        <PrimaryButton type="submit" full loading={lookup.isPending}>
          <ScanBarcode className="size-4" aria-hidden="true" /> Look up barcode
        </PrimaryButton>
      </form>

      <InfoNote tone="warn">
        Barcode lookup only knows a few sample records on this deployment — it is not connected to a
        live product database.
      </InfoNote>

      {lookup.isPending && <LoadingBlock label="Looking up that barcode" rows={2} />}

      {lookup.isError && (
        <ErrorBlock
          message={errorMessage(lookup.error)}
          onRetry={() => {
            if (lookup.variables) lookup.mutate(lookup.variables);
          }}
        />
      )}

      {!lookup.isPending && result && !product && (
        <Card className="space-y-3 p-4">
          <div>
            <h2 className="text-base font-extrabold text-ink">
              {result.mode === "not-found"
                ? "No record for that barcode"
                : "That product record is incomplete"}
            </h2>
            <p className="mt-1 text-sm leading-relaxed text-ink-soft">
              {result.mode === "not-found"
                ? result.message
                : "A record exists for this barcode but it is missing the details Caloryn needs. Check the package or enter the label values."}
            </p>
          </div>
          <InfoNote>{result.disclaimer}</InfoNote>
          <div className="grid gap-2">
            <Link to="/scan/label" className={linkButtonClass}>
              Enter the label values instead
            </Link>
            <Link to="/journal" className={linkButtonClass}>
              Add it manually to my day
            </Link>
          </div>
        </Card>
      )}

      {!lookup.isPending && product && (
        <Card className="overflow-hidden">
          <div className="flex items-start gap-3 p-4">
            <FoodImage
              imageKey={product.imageKey}
              alt={product.name}
              className="size-20 shrink-0"
              rounded="lg"
            />
            <div className="min-w-0 flex-1">
              <p className="text-[11px] font-bold uppercase tracking-wide text-ink-soft">
                {product.brand}
              </p>
              <h2 className="text-base font-extrabold leading-snug text-ink">{product.name}</h2>
              <div className="mt-1.5 flex flex-wrap gap-1.5">
                <VerificationBadge verification={product.verification} />
              </div>
            </div>
          </div>

          <div className="space-y-3 border-t border-border p-4">
            <dl className="grid grid-cols-2 gap-2">
              <div className="rounded-xl bg-surface px-3 py-2">
                <dt className="text-[11px] font-semibold uppercase tracking-wide text-ink-soft">
                  Package
                </dt>
                <dd className="mt-0.5 text-sm font-bold text-ink">{product.packageSize}</dd>
              </div>
              <div className="rounded-xl bg-surface px-3 py-2">
                <dt className="text-[11px] font-semibold uppercase tracking-wide text-ink-soft">
                  Serving
                </dt>
                <dd className="mt-0.5 text-sm font-bold text-ink">{product.servingSize}</dd>
              </div>
            </dl>

            <div>
              <p className="mb-1.5 text-xs font-bold uppercase tracking-wide text-ink-soft">
                Allergens
              </p>
              <AllergenChips allergens={product.allergens} />
            </div>

            <div>
              <p className="mb-1.5 text-xs font-bold uppercase tracking-wide text-ink-soft">
                Ingredients
              </p>
              <p className="text-xs leading-relaxed text-ink-soft">
                {product.ingredientsText || "No ingredient list recorded for this product."}
              </p>
            </div>

            <div>
              <p className="mb-1.5 text-xs font-bold uppercase tracking-wide text-ink-soft">
                Nutrition per serving
              </p>
              <NutritionGrid
                nutrition={product.nutritionPerServing}
                note={`Per ${product.servingSize}, from ${product.source}. Check the package — recipes and labels change.`}
              />
            </div>

            <p className="text-[11px] leading-relaxed text-ink-soft">
              Source: {product.source} · Last checked {product.lastVerified} · Barcode{" "}
              {product.barcode}
            </p>

            {product.verification === "sample" && (
              <InfoNote tone="warn">
                Sample data — check the package. These values come from a demo record, not from the
                product you are holding.
              </InfoNote>
            )}

            <div className="grid gap-2">
              <PrimaryButton full loading={save.isPending} onClick={() => saveToDay(product)}>
                <Check className="size-4" aria-hidden="true" /> Save to my day
              </PrimaryButton>
              <SecondaryButton
                full
                onClick={() => favourite.mutate(product.id)}
                disabled={
                  favourite.isPending || (favourite.isSuccess && favourite.variables === product.id)
                }
              >
                <Heart className="size-4" aria-hidden="true" />
                {favourite.isSuccess && favourite.variables === product.id
                  ? "Saved to favourites"
                  : "Save product to favourites"}
              </SecondaryButton>
            </div>
          </div>
        </Card>
      )}

      <p className="text-xs leading-relaxed text-ink-soft">
        Prefer the package itself?{" "}
        <Link to="/scan/label" className="font-bold text-brand-700">
          Scan the label instead
        </Link>
        .
      </p>
    </div>
  );
}
