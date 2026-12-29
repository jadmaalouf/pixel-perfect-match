import { useQuery } from "@tanstack/react-query";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import {
  ArrowRight,
  CalendarDays,
  ChefHat,
  Clock,
  Refrigerator,
  ScanLine,
  Search,
  Sparkles,
  UserRound,
} from "lucide-react";
import { useState } from "react";

import { FoodImage } from "@/components/app/FoodImage";
import { AppShell, BrandMark } from "@/components/app/AppShell";
import {
  Card,
  Chip,
  EmptyState,
  ErrorBlock,
  LoadingBlock,
  PrimaryButton,
  Progress,
  Screen,
  SectionHeading,
} from "@/components/app/ui";
import { api } from "@/lib/api";
import { addDays, daysUntil, relativeDay, todayISO } from "@/lib/date";
import { errorMessage, useRequireSession } from "@/lib/session";
import { SLOT_LABELS } from "@/lib/types";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [{ title: "Caloryn — your food companion" }],
  }),
  component: HomePage,
});

function greeting(): string {
  const hour = new Date().getHours();
  if (hour < 12) return "Good morning";
  if (hour < 17) return "Good afternoon";
  return "Good evening";
}

function HomePage() {
  const { session, loading } = useRequireSession();
  const navigate = useNavigate();
  const [search, setSearch] = useState("");
  const today = todayISO();

  const planQuery = useQuery({
    queryKey: ["plan", today, addDays(today, 2)],
    queryFn: () => api.plan(today, addDays(today, 2)),
    enabled: Boolean(session),
  });
  const pantryQuery = useQuery({
    queryKey: ["pantry"],
    queryFn: api.pantry,
    enabled: Boolean(session),
  });
  const cookQuery = useQuery({ queryKey: ["cook"], queryFn: api.cook, enabled: Boolean(session) });
  const favoritesQuery = useQuery({
    queryKey: ["favorites"],
    queryFn: api.favorites,
    enabled: Boolean(session),
  });
  const notificationsQuery = useQuery({
    queryKey: ["notifications"],
    queryFn: api.notifications,
    enabled: Boolean(session),
  });

  if (loading || !session) {
    return (
      <AppShell>
        <Screen>
          <LoadingBlock label="Opening your kitchen" rows={4} />
        </Screen>
      </AppShell>
    );
  }

  const firstName = (session.profile.displayName || session.user.name || "there").split(" ")[0];
  const todayMeals = (planQuery.data?.meals ?? []).filter((meal) => meal.date === today);
  const pantryCount =
    pantryQuery.data?.items.filter((item) => item.status !== "finished").length ?? 0;
  const bestCook = cookQuery.data?.matches[0];
  const expiring =
    notificationsQuery.data?.notifications.filter((item) => item.kind === "expiry") ?? [];
  const favorites = favoritesQuery.data?.dishes.slice(0, 6) ?? [];

  const submitSearch = (event: React.FormEvent) => {
    event.preventDefault();
    void navigate({ to: "/search", search: { q: search } });
  };

  return (
    <AppShell>
      <Screen>
        <header className="mb-5 flex items-center gap-3">
          <BrandMark className="h-9 w-auto" />
          <div className="min-w-0 flex-1">
            <p className="text-xs font-semibold text-ink-soft">{greeting()}</p>
            <h1 className="truncate text-xl font-extrabold text-ink">{firstName}</h1>
          </div>
          <Link
            to="/profile"
            aria-label="Profile and preferences"
            className="flex size-11 items-center justify-center rounded-full border border-border bg-white text-ink shadow-sm"
          >
            <UserRound className="size-5" aria-hidden="true" />
          </Link>
        </header>

        <h2 className="text-2xl font-extrabold leading-tight text-ink">
          What would you like to make today?
        </h2>

        <form onSubmit={submitSearch} className="mt-4">
          <div className="flex items-center gap-2 rounded-2xl border border-border bg-white px-3 py-2 shadow-card focus-within:border-brand-400">
            <Search className="size-4 shrink-0 text-ink-soft" aria-hidden="true" />
            <input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search foods, ingredients or recipes"
              aria-label="Search foods, ingredients or recipes"
              className="min-h-9 w-full bg-transparent text-sm text-ink outline-none placeholder:text-ink-soft/70"
            />
            <button
              type="submit"
              className="rounded-lg bg-brand-500 px-3 py-1.5 text-xs font-bold text-white"
              aria-label="Search"
            >
              Go
            </button>
          </div>
        </form>

        {expiring.length > 0 && (
          <Link to="/kitchen" className="mt-4 block">
            <div className="flex items-center gap-3 rounded-2xl bg-amber-50 px-4 py-3 ring-1 ring-amber-200">
              <Clock className="size-4 shrink-0 text-amber-800" aria-hidden="true" />
              <p className="flex-1 text-xs font-semibold text-amber-900">
                {expiring[0]?.title}
                {expiring.length > 1 ? ` and ${expiring.length - 1} more` : ""} — plan a meal around
                it.
              </p>
              <ArrowRight className="size-4 text-amber-800" aria-hidden="true" />
            </div>
          </Link>
        )}

        <div className="mt-5 grid gap-3">
          <Card className="overflow-hidden">
            <div className="flex items-center gap-3 p-4">
              <div className="flex size-12 shrink-0 items-center justify-center rounded-xl bg-brand-50 text-brand-700">
                <Refrigerator className="size-6" aria-hidden="true" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-sm font-extrabold text-ink">Cook with what you have</p>
                <p className="mt-0.5 text-xs text-ink-soft">
                  {pantryCount === 0
                    ? "Add a few ingredients and Caloryn finds meals that fit."
                    : `${pantryCount} ingredients in your kitchen${bestCook ? ` · best match ${bestCook.matchPercent}%` : ""}`}
                </p>
              </div>
              <Link
                to="/kitchen/cook"
                className="rounded-xl bg-brand-500 px-3 py-2 text-xs font-bold text-white"
              >
                See meals
              </Link>
            </div>
            {bestCook && (
              <Link
                to="/recipes/$slug"
                params={{ slug: bestCook.dish.slug }}
                className="flex items-center gap-3 border-t border-border bg-surface/60 p-3"
              >
                <FoodImage
                  imageKey={bestCook.dish.imageKey}
                  alt={bestCook.dish.name}
                  className="size-14"
                  rounded="lg"
                />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-bold text-ink">{bestCook.dish.name}</p>
                  <p className="mt-0.5 truncate text-xs text-ink-soft">{bestCook.reason}</p>
                </div>
                <ArrowRight className="size-4 shrink-0 text-ink-soft" aria-hidden="true" />
              </Link>
            )}
          </Card>

          <div className="grid grid-cols-2 gap-3">
            <Link
              to="/scan"
              className="flex flex-col justify-between rounded-2xl bg-ink p-4 text-white shadow-card"
            >
              <ScanLine className="size-6" aria-hidden="true" />
              <span className="mt-6 text-sm font-bold">Scan food</span>
              <span className="mt-0.5 text-[11px] text-white/70">Photo, barcode or label</span>
            </Link>
            <Link
              to="/plan"
              className="flex flex-col justify-between rounded-2xl border border-border bg-white p-4 shadow-card"
            >
              <CalendarDays className="size-6 text-brand-600" aria-hidden="true" />
              <span className="mt-6 text-sm font-bold text-ink">Meal plan</span>
              <span className="mt-0.5 text-[11px] text-ink-soft">Flexible 30-day view</span>
            </Link>
          </div>
        </div>

        <section className="mt-7">
          <SectionHeading
            title="Today's meals"
            hint={relativeDay(today)}
            action={
              <Link to="/plan" className="text-xs font-bold text-brand-700">
                Open plan
              </Link>
            }
          />
          {planQuery.isLoading && <LoadingBlock label="Loading today's meals" rows={2} />}
          {planQuery.isError && (
            <ErrorBlock
              message={errorMessage(planQuery.error)}
              onRetry={() => void planQuery.refetch()}
            />
          )}
          {planQuery.isSuccess && todayMeals.length === 0 && (
            <EmptyState
              icon={<ChefHat className="size-5" aria-hidden="true" />}
              title="Nothing planned for today"
              body="Build a plan from your preferences, or pick a recipe and add it to a meal slot."
              action={
                <Link
                  to="/plan"
                  className="rounded-xl bg-brand-500 px-4 py-2.5 text-xs font-bold text-white"
                >
                  Plan today
                </Link>
              }
            />
          )}
          <ul className="space-y-2.5">
            {todayMeals.map((meal) => (
              <li key={meal.id}>
                <Link
                  to="/plan/meal/$id"
                  params={{ id: meal.id }}
                  className="flex items-center gap-3 rounded-2xl border border-border bg-white p-3 shadow-card"
                >
                  <FoodImage
                    imageKey={meal.dish.imageKey}
                    alt={meal.dish.name}
                    className="size-16"
                    rounded="lg"
                  />
                  <div className="min-w-0 flex-1">
                    <p className="text-[11px] font-bold uppercase tracking-wide text-brand-700">
                      {SLOT_LABELS[meal.slot]}
                    </p>
                    <p className="truncate text-sm font-extrabold text-ink">{meal.dish.name}</p>
                    <p className="mt-0.5 truncate text-xs text-ink-soft">
                      {meal.dish.prepMinutes + meal.dish.cookMinutes} min · {meal.reason}
                    </p>
                  </div>
                  {meal.status === "prepared" ? (
                    <span className="rounded-md bg-brand-50 px-2 py-1 text-[10px] font-bold text-brand-800">
                      Prepared
                    </span>
                  ) : (
                    <ArrowRight className="size-4 shrink-0 text-ink-soft" aria-hidden="true" />
                  )}
                </Link>
              </li>
            ))}
          </ul>
        </section>

        <section className="mt-7">
          <Link
            to="/assistant"
            className="flex items-start gap-3 rounded-2xl border border-brand-200 bg-brand-50/70 p-4"
          >
            <div className="flex size-10 shrink-0 items-center justify-center rounded-full bg-white text-brand-700 shadow-sm">
              <Sparkles className="size-5" aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <p className="text-sm font-extrabold text-brand-900">Ask about your food</p>
              <p className="mt-0.5 text-xs leading-relaxed text-brand-900/75">
                {session.restrictions.length
                  ? `“What can I cook tonight?” — answers respect your ${session.restrictions.length} saved restriction${session.restrictions.length === 1 ? "" : "s"}.`
                  : "“What can I cook tonight?” — or ask for a swap when you are missing an ingredient."}
              </p>
            </div>
          </Link>
        </section>

        <section className="mt-7">
          <SectionHeading
            title="Saved recipes"
            hint={favorites.length ? "Ready when you are" : undefined}
            action={
              <Link to="/favorites" className="text-xs font-bold text-brand-700">
                All saved
              </Link>
            }
          />
          {favorites.length === 0 ? (
            <EmptyState
              icon={<ChefHat className="size-5" aria-hidden="true" />}
              title="No saved recipes yet"
              body="Tap the heart on a recipe to keep it here for later."
              action={
                <Link
                  to="/recipes"
                  className="rounded-xl border border-border bg-white px-4 py-2.5 text-xs font-bold text-ink"
                >
                  Browse recipes
                </Link>
              }
            />
          ) : (
            <div className="-mx-1 flex snap-x gap-3 overflow-x-auto px-1 pb-1 no-scrollbar">
              {favorites.map((dish) => (
                <Link
                  key={dish.id}
                  to="/recipes/$slug"
                  params={{ slug: dish.slug }}
                  className="w-36 shrink-0 snap-start"
                >
                  <FoodImage imageKey={dish.imageKey} alt={dish.name} className="h-28 w-full" />
                  <p className="mt-2 line-clamp-2 text-xs font-bold leading-snug text-ink">
                    {dish.name}
                  </p>
                  <p className="mt-0.5 text-[11px] text-ink-soft">
                    {dish.prepMinutes + dish.cookMinutes} min
                  </p>
                </Link>
              ))}
            </div>
          )}
        </section>

        <section className="mt-7">
          <SectionHeading
            title="Your preferences"
            hint="Suggestions follow these"
            action={
              <Link to="/profile" className="text-xs font-bold text-brand-700">
                Edit
              </Link>
            }
          />
          <Card className="p-4">
            <div className="flex flex-wrap gap-1.5">
              {session.profile.cuisines.slice(0, 3).map((cuisine) => (
                <Chip key={cuisine} as="span">
                  {cuisine}
                </Chip>
              ))}
              {session.restrictions.slice(0, 3).map((restriction) => (
                <Chip
                  key={restriction.id}
                  as="span"
                  className="border-amber-200 bg-amber-50 text-amber-900"
                >
                  {restriction.label}
                </Chip>
              ))}
              {session.profile.goals.slice(0, 1).map((goal) => (
                <Chip key={goal} as="span">
                  {goal}
                </Chip>
              ))}
            </div>
            <div className="mt-3">
              <Progress
                value={session.profile.onboarded ? 100 : 45}
                label={session.profile.onboarded ? "Profile complete" : "Finish your preferences"}
              />
            </div>
            {!session.profile.onboarded && (
              <Link
                to="/onboarding"
                className="mt-3 inline-flex items-center gap-1 text-xs font-bold text-brand-700"
              >
                Finish setup <ArrowRight className="size-3.5" aria-hidden="true" />
              </Link>
            )}
          </Card>
        </section>

        <div className="mt-7">
          <PrimaryButton full onClick={() => void navigate({ to: "/scan" })}>
            <ScanLine className="size-4" aria-hidden="true" /> Scan a meal
          </PrimaryButton>
        </div>
      </Screen>
    </AppShell>
  );
}
