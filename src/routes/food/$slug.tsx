import { useQuery } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight, ChefHat, Refrigerator, Snowflake } from "lucide-react";

import { AppShell } from "@/components/app/AppShell";
import { FoodImage } from "@/components/app/FoodImage";
import {
  AllergenChips,
  Card,
  Chip,
  EmptyState,
  ErrorBlock,
  InfoNote,
  LoadingBlock,
  NutritionGrid,
  PageHeader,
  PrimaryButton,
  Screen,
  SectionHeading,
} from "@/components/app/ui";
import { api } from "@/lib/api";
import { errorMessage, useAppMutation, useRequireSession } from "@/lib/session";
import { CATEGORY_LABELS, type Ingredient, type Verification } from "@/lib/types";

export const Route = createFileRoute("/food/$slug")({
  head: () => ({
    meta: [{ title: "Ingredient — Caloryn" }],
  }),
  component: IngredientPage,
});

const VERIFICATION_LABELS: Record<Verification, string> = {
  seed: "reference table data",
  approximate: "approximate values",
  label: "package label",
  sample: "sample catalogue data",
};

function IngredientPage() {
  const { session, loading } = useRequireSession();
  const { slug } = Route.useParams();

  const query = useQuery({
    queryKey: ["ingredient", slug],
    queryFn: () => api.ingredient(slug),
    enabled: Boolean(session) && Boolean(slug),
  });

  const addToKitchen = useAppMutation(
    (ingredient: Ingredient) =>
      api.addPantry({
        ingredientId: ingredient.id,
        name: ingredient.name,
        quantity: 100,
        unit: "g",
        location: "pantry",
        category: ingredient.category,
        imageKey: ingredient.imageKey,
      }),
    { successMessage: "Added to your kitchen — 100 g in the pantry", invalidate: ["pantry"] },
  );

  if (loading || !session) {
    return (
      <AppShell>
        <Screen>
          <LoadingBlock label="Opening this ingredient" rows={3} />
        </Screen>
      </AppShell>
    );
  }

  const ingredient = query.data?.ingredient;
  const dishes = query.data?.dishes ?? [];

  return (
    <AppShell>
      <Screen>
        <PageHeader
          title={ingredient?.name ?? "Ingredient"}
          subtitle={ingredient ? CATEGORY_LABELS[ingredient.category] : ""}
          back="/search"
        />

        {query.isLoading && <LoadingBlock label="Loading ingredient" rows={3} />}

        {query.isError && (
          <ErrorBlock message={errorMessage(query.error)} onRetry={() => void query.refetch()} />
        )}

        {!query.isLoading && !query.isError && !ingredient && (
          <EmptyState
            icon={<ChefHat className="size-5" aria-hidden="true" />}
            title="This ingredient is not in the catalogue"
            body="It may have been renamed. Search again, or add what you have to your kitchen so recipes can use it."
            action={
              <Link
                to="/search"
                className="rounded-xl bg-brand-500 px-4 py-2.5 text-xs font-bold text-white"
              >
                Back to search
              </Link>
            }
          />
        )}

        {ingredient && (
          <>
            <FoodImage
              imageKey={ingredient.imageKey}
              alt={ingredient.name}
              className="h-40 w-full sm:h-48"
              rounded="xl"
            />

            <div className="mt-4">
              <h2 className="text-xl font-extrabold text-ink">{ingredient.name}</h2>
              <p dir="rtl" lang="ar" className="mt-0.5 font-arabic text-lg text-ink-soft">
                {ingredient.nameAr}
              </p>
              <div className="mt-2.5 flex flex-wrap gap-1.5">
                <Chip as="span" active>
                  {CATEGORY_LABELS[ingredient.category]}
                </Chip>
                {ingredient.aliases.map((alias) => (
                  <Chip key={alias} as="span">
                    {alias}
                  </Chip>
                ))}
              </div>
            </div>

            <div className="mt-5">
              <SectionHeading title="Allergens" hint="As recorded for this ingredient" />
              <Card className="p-3.5">
                <AllergenChips allergens={ingredient.allergens} />
                <p className="mt-2 text-[11px] leading-relaxed text-ink-soft">
                  If an allergen is not listed here it is unknown, not automatically safe. Check the
                  packaging or the recipe you are cooking from.
                </p>
              </Card>
            </div>

            <div className="mt-5">
              <SectionHeading
                title="Nutrition per 100 g"
                hint="Use as a guide, not a measurement"
              />
              <Card className="p-3.5">
                <NutritionGrid
                  nutrition={ingredient.nutritionPer100g}
                  note={`Estimated per 100 g from ${VERIFICATION_LABELS[ingredient.verification]} (${ingredient.nutritionSource}). Values vary with variety, season and preparation.`}
                />
              </Card>
              <div className="mt-2.5">
                <InfoNote>
                  Nutrition figures are approximate estimates for reference. Caloryn does not invent
                  numbers it cannot source — where a value is missing, it stays blank.
                </InfoNote>
              </div>
            </div>

            {ingredient.storageTip && (
              <div className="mt-5">
                <SectionHeading title="Storing it well" />
                <Card className="flex items-start gap-3 p-3.5">
                  <div className="flex size-9 shrink-0 items-center justify-center rounded-full bg-brand-50 text-brand-700">
                    <Snowflake className="size-4" aria-hidden="true" />
                  </div>
                  <p className="text-sm leading-relaxed text-ink-soft">{ingredient.storageTip}</p>
                </Card>
              </div>
            )}

            <div className="mt-5">
              <PrimaryButton
                full
                loading={addToKitchen.isPending}
                onClick={() => addToKitchen.mutate(ingredient)}
              >
                <Refrigerator className="size-4" aria-hidden="true" /> Add to my kitchen
              </PrimaryButton>
              <p className="mt-1.5 text-center text-[11px] text-ink-soft">
                Adds 100 g to your pantry — you can change the amount in the Kitchen tab.
              </p>
            </div>

            <section className="mt-7">
              <SectionHeading
                title="Recipes using this ingredient"
                hint={
                  dishes.length
                    ? `${dishes.length} recipe${dishes.length === 1 ? "" : "s"} in the catalogue`
                    : undefined
                }
                action={
                  <Link to="/recipes" className="text-xs font-bold text-brand-700">
                    All recipes
                  </Link>
                }
              />
              {dishes.length === 0 ? (
                <EmptyState
                  icon={<ChefHat className="size-5" aria-hidden="true" />}
                  title="No recipes use this yet"
                  body="The catalogue is growing. Add it to your kitchen and the planner will still count it when it suggests meals."
                />
              ) : (
                <ul className="space-y-2.5">
                  {dishes.map((dish) => (
                    <li key={dish.id}>
                      <Link
                        to="/recipes/$slug"
                        params={{ slug: dish.slug }}
                        className="flex items-center gap-3 rounded-2xl border border-border bg-white p-3 shadow-card"
                      >
                        <FoodImage
                          imageKey={dish.imageKey}
                          alt={dish.name}
                          className="size-16 shrink-0"
                          rounded="lg"
                        />
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm font-extrabold text-ink">{dish.name}</p>
                          <p className="mt-0.5 truncate text-[11px] text-ink-soft">
                            {dish.cuisine} · {dish.prepMinutes + dish.cookMinutes} min ·{" "}
                            {dish.servings} servings
                          </p>
                          <div className="mt-1.5">
                            <AllergenChips allergens={dish.allergens} />
                          </div>
                        </div>
                        <ArrowRight className="size-4 shrink-0 text-ink-soft" aria-hidden="true" />
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </>
        )}
      </Screen>
    </AppShell>
  );
}
