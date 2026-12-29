import { useMutation } from "@tanstack/react-query";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { ArrowRight, Camera, Leaf, ShieldCheck, Sparkles } from "lucide-react";
import { useEffect } from "react";
import { toast } from "sonner";

import { BrandMark } from "@/components/app/AppShell";
import { FoodImage } from "@/components/app/FoodImage";
import { api } from "@/lib/api";
import { useSession } from "@/lib/session";

export const Route = createFileRoute("/welcome")({
  head: () => ({
    meta: [
      { title: "Welcome to Caloryn" },
      {
        name: "description",
        content: "Understand your food, plan flexible meals and cook with what you already have.",
      },
    ],
  }),
  component: WelcomePage,
});

function WelcomePage() {
  const navigate = useNavigate();
  const { session, loading, applySession } = useSession();

  useEffect(() => {
    if (!loading && session) {
      void navigate({ to: session.profile.onboarded ? "/" : "/onboarding" });
    }
  }, [loading, navigate, session]);

  const demo = useMutation({
    mutationFn: api.demo,
    onSuccess: (payload) => {
      applySession(payload);
      toast.success("Demo kitchen ready — sample ingredients and a 7-day plan.");
      void navigate({ to: "/" });
    },
    onError: () => toast.error("Could not open the demo kitchen. Try again."),
  });

  return (
    <main className="min-h-dvh bg-white">
      <div className="app-container page-x flex min-h-dvh flex-col pb-10 pt-10">
        <BrandMark className="mx-auto h-24 w-auto" />

        <div className="mt-8 text-center">
          <h1 className="text-3xl font-extrabold leading-tight text-ink">
            Understand your food.
            <br />
            Cook with what you have.
          </h1>
          <p className="mx-auto mt-3 max-w-sm text-sm leading-relaxed text-ink-soft">
            Caloryn helps you plan flexible meals, scan food, keep track of your kitchen and learn
            what is on your plate — in plain language.
          </p>
        </div>

        <div className="mt-7 grid grid-cols-3 gap-2.5">
          {[
            { key: "salad", label: "Fresh" },
            { key: "stew", label: "Home cooked" },
            { key: "flatbread", label: "Bakery" },
          ].map((item) => (
            <div key={item.key} className="text-center">
              <FoodImage imageKey={item.key} alt={item.label} className="aspect-square w-full" />
              <p className="mt-1.5 text-[11px] font-semibold text-ink-soft">{item.label}</p>
            </div>
          ))}
        </div>

        <ul className="mt-7 space-y-2.5">
          {[
            { icon: Leaf, text: "A Lebanese-first food catalogue, from foul to fattoush" },
            { icon: Camera, text: "Scan a meal, a barcode or a nutrition label" },
            { icon: Sparkles, text: "Ask for swaps and ideas that respect your allergies" },
          ].map((item) => (
            <li
              key={item.text}
              className="flex items-start gap-3 rounded-2xl bg-surface px-3.5 py-3"
            >
              <item.icon className="mt-0.5 size-4 shrink-0 text-brand-600" aria-hidden="true" />
              <span className="text-sm leading-snug text-ink">{item.text}</span>
            </li>
          ))}
        </ul>

        <div className="mt-auto pt-8">
          <Link
            to="/auth"
            className="flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-brand-500 text-sm font-bold text-white transition-colors hover:bg-brand-600"
          >
            Create account or sign in <ArrowRight className="size-4" aria-hidden="true" />
          </Link>
          <button
            type="button"
            onClick={() => demo.mutate()}
            disabled={demo.isPending}
            className="mt-2.5 flex min-h-12 w-full items-center justify-center rounded-xl border border-border bg-white text-sm font-bold text-ink transition-colors hover:bg-surface disabled:opacity-60"
          >
            {demo.isPending ? "Opening demo kitchen…" : "Explore the demo kitchen"}
          </button>
          <p className="mt-4 flex items-start justify-center gap-1.5 text-center text-[11px] leading-relaxed text-ink-soft">
            <ShieldCheck className="mt-0.5 size-3.5 shrink-0" aria-hidden="true" />
            <span>
              We ask only for what personalises your food suggestions. No medical promises, no body
              analysis — and you can export or delete your data at any time.
            </span>
          </p>
        </div>
      </div>
    </main>
  );
}
