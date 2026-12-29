import { useQuery } from "@tanstack/react-query";
import { Camera, Check, ImagePlus, Search, Trash2 } from "lucide-react";
import { useDeferredValue, useEffect, useRef, useState } from "react";

import { FoodImage } from "@/components/app/FoodImage";
import {
  Card,
  EmptyState,
  ErrorBlock,
  InfoNote,
  LoadingBlock,
  PrimaryButton,
  SectionHeading,
  inputClass,
} from "@/components/app/ui";
import { VerificationBadge } from "@/components/scan/badges";
import { api } from "@/lib/api";
import { errorMessage } from "@/lib/session";
import type { DishWithSafety } from "@/lib/types";
import { cn } from "@/lib/utils";

/**
 * Photo tab of the scanner. Recognition is not configured, so the photo is
 * only a local reference and the user picks the dish from the catalogue.
 */
export function PhotoPanel({ onContinue }: { onContinue: (slug: string) => void }) {
  const [query, setQuery] = useState("");
  const deferredQuery = useDeferredValue(query);
  const [selected, setSelected] = useState<DishWithSafety | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const previewRef = useRef<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const cameraInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    return () => {
      if (previewRef.current) URL.revokeObjectURL(previewRef.current);
      previewRef.current = null;
    };
  }, []);

  const setPreview = (file: File | null) => {
    if (previewRef.current) {
      URL.revokeObjectURL(previewRef.current);
      previewRef.current = null;
    }
    if (!file) {
      setPreviewUrl(null);
      return;
    }
    const url = URL.createObjectURL(file);
    previewRef.current = url;
    setPreviewUrl(url);
  };

  const onFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0] ?? null;
    setPreview(file);
    event.target.value = "";
  };

  const dishesQuery = useQuery({
    queryKey: ["catalog", "scan-dishes", deferredQuery.trim()],
    queryFn: () =>
      deferredQuery.trim()
        ? api.catalog({ q: deferredQuery.trim(), type: "dishes" })
        : api.catalog({ type: "dishes" }),
  });

  const dishes = (dishesQuery.data?.dishes ?? []).slice(0, 6);

  return (
    <div className="space-y-5">
      <InfoNote tone="warn">
        Automatic photo recognition needs a vision service key — not configured here. Nothing is
        guessed from your photo: choose the dish yourself below and Caloryn shows catalogue
        estimates you can correct.
      </InfoNote>

      <div>
        <div className="rounded-2xl border-2 border-dashed border-border bg-surface/60 p-4 text-center">
          {previewUrl ? (
            <div className="space-y-3">
              <img
                src={previewUrl}
                alt="Preview of the photo you chose"
                className="mx-auto max-h-56 w-full rounded-xl object-cover"
              />
              <p className="text-xs text-ink-soft">
                This photo stays in your browser — it is not uploaded or analysed.
              </p>
              <button
                type="button"
                onClick={() => setPreview(null)}
                className="inline-flex min-h-11 items-center justify-center gap-1.5 rounded-xl border border-border bg-white px-4 text-xs font-bold text-ink"
              >
                <Trash2 className="size-3.5" aria-hidden="true" /> Remove photo
              </button>
            </div>
          ) : (
            <div className="space-y-3 py-4">
              <div className="mx-auto flex size-14 items-center justify-center rounded-full bg-white text-brand-600 shadow-sm">
                <ImagePlus className="size-6" aria-hidden="true" />
              </div>
              <div>
                <p className="text-sm font-extrabold text-ink">
                  Add a photo for your own reference
                </p>
                <p className="mx-auto mt-1 max-w-xs text-xs leading-relaxed text-ink-soft">
                  Useful to remember the portion. Caloryn cannot read it on this deployment.
                </p>
              </div>
              <div className="flex flex-col gap-2 sm:flex-row sm:justify-center">
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl border border-border bg-white px-4 text-sm font-bold text-ink"
                >
                  <ImagePlus className="size-4" aria-hidden="true" /> Choose a photo
                </button>
                <button
                  type="button"
                  onClick={() => cameraInputRef.current?.click()}
                  className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl border border-border bg-white px-4 text-sm font-bold text-ink"
                >
                  <Camera className="size-4" aria-hidden="true" /> Use camera
                </button>
              </div>
            </div>
          )}
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            onChange={onFileChange}
            className="sr-only"
            aria-label="Choose a photo of your meal"
          />
          <input
            ref={cameraInputRef}
            type="file"
            accept="image/*"
            capture="environment"
            onChange={onFileChange}
            className="sr-only"
            aria-label="Take a photo of your meal with the camera"
          />
        </div>
      </div>

      <Card className="p-4">
        <SectionHeading title="What a photo can and cannot tell you" />
        <ul className="space-y-2 text-xs leading-relaxed text-ink-soft">
          <li className="flex gap-2">
            <Check className="mt-0.5 size-3.5 shrink-0 text-brand-600" aria-hidden="true" />
            <span>It helps you remember which dish and roughly which portion you ate.</span>
          </li>
          <li className="flex gap-2">
            <span
              className="mt-1.5 size-1.5 shrink-0 rounded-full bg-ink-soft"
              aria-hidden="true"
            />
            <span>It cannot weigh the plate, see the oil in the pan or read a recipe.</span>
          </li>
          <li className="flex gap-2">
            <span
              className="mt-1.5 size-1.5 shrink-0 rounded-full bg-ink-soft"
              aria-hidden="true"
            />
            <span>
              Sauces, dressings and second helpings are usually invisible — add them yourself.
            </span>
          </li>
        </ul>
      </Card>

      <div>
        <SectionHeading
          title="Which dish is it?"
          hint="Search the catalogue and pick the closest match."
        />
        <div className="flex items-center gap-2 rounded-xl border border-input bg-white px-3 py-1.5 focus-within:border-brand-400">
          <Search className="size-4 shrink-0 text-ink-soft" aria-hidden="true" />
          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search dishes, e.g. fattoush"
            aria-label="Search the dish catalogue"
            className="min-h-10 w-full bg-transparent text-sm text-ink outline-none placeholder:text-ink-soft/70"
          />
        </div>

        <div className="mt-3">
          {dishesQuery.isLoading && <LoadingBlock label="Loading dishes" rows={2} />}
          {dishesQuery.isError && (
            <ErrorBlock
              message={errorMessage(dishesQuery.error)}
              onRetry={() => void dishesQuery.refetch()}
            />
          )}
          {dishesQuery.isSuccess && dishes.length === 0 && (
            <EmptyState
              title="No dish matches that word"
              body="Try a shorter word, an Arabic name or a main ingredient such as rice, chicken or lentils."
            />
          )}
          <ul className="space-y-2">
            {dishes.map((dish) => {
              const active = selected?.slug === dish.slug;
              return (
                <li key={dish.id}>
                  <button
                    type="button"
                    onClick={() => setSelected(dish)}
                    aria-pressed={active}
                    className={cn(
                      "flex w-full items-center gap-3 rounded-2xl border bg-white p-3 text-left shadow-card transition-colors",
                      active
                        ? "border-brand-500 bg-brand-50/60"
                        : "border-border hover:border-brand-200",
                    )}
                  >
                    <FoodImage
                      imageKey={dish.imageKey}
                      alt={dish.name}
                      className="size-16 shrink-0"
                      rounded="lg"
                    />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-extrabold text-ink">{dish.name}</p>
                      <p className="mt-0.5 truncate text-xs text-ink-soft">
                        {dish.cuisine} · {dish.prepMinutes + dish.cookMinutes} min ·{" "}
                        {dish.nutritionPerServing
                          ? `${dish.nutritionPerServing.energyKcal} kcal per serving`
                          : "no nutrition data"}
                      </p>
                      <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                        <VerificationBadge verification={dish.verification} />
                        {!dish.safety.safe && (
                          <span className="rounded-md bg-destructive/5 px-2 py-1 text-[11px] font-bold text-destructive ring-1 ring-destructive/20">
                            Conflicts with your restrictions
                          </span>
                        )}
                      </div>
                    </div>
                    <span
                      className={cn(
                        "flex size-6 shrink-0 items-center justify-center rounded-full border",
                        active
                          ? "border-brand-500 bg-brand-500 text-white"
                          : "border-border bg-white",
                      )}
                      aria-hidden="true"
                    >
                      {active && <Check className="size-3.5" />}
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        </div>

        <div className="mt-4 space-y-2">
          <PrimaryButton
            full
            disabled={!selected}
            onClick={() => selected && onContinue(selected.slug)}
          >
            {selected ? `Continue with ${selected.name}` : "Continue"}
          </PrimaryButton>
          <p className="text-center text-xs text-ink-soft">
            {selected
              ? "Next you can correct the portion, ingredients and preparation before saving."
              : "Pick the dish above to continue."}
          </p>
        </div>
      </div>
    </div>
  );
}
