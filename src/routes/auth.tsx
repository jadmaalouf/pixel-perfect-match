import { useMutation } from "@tanstack/react-query";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { ArrowLeft, Eye, EyeOff, ShieldCheck } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

import { BrandMark } from "@/components/app/AppShell";
import { Field, inputClass, PrimaryButton } from "@/components/app/ui";
import { api } from "@/lib/api";
import { errorMessage, useSession } from "@/lib/session";
import type { SessionPayload } from "@/lib/types";

export const Route = createFileRoute("/auth")({
  head: () => ({ meta: [{ title: "Sign in to Caloryn" }] }),
  component: AuthPage,
});

function AuthPage() {
  const navigate = useNavigate();
  const { applySession } = useSession();
  const [mode, setMode] = useState<"signin" | "signup">("signup");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const goNext = (payload: SessionPayload) => {
    applySession(payload);
    void navigate({ to: payload.profile.onboarded ? "/" : "/onboarding" });
  };

  const login = useMutation({
    mutationFn: () => api.login(email, password),
    onSuccess: goNext,
    onError: (mutationError) => setError(errorMessage(mutationError)),
  });

  const register = useMutation({
    mutationFn: () => api.register(email, password, name),
    onSuccess: goNext,
    onError: (mutationError) => setError(errorMessage(mutationError)),
  });

  const demo = useMutation({
    mutationFn: api.demo,
    onSuccess: (payload) => {
      applySession(payload);
      toast.success("Demo kitchen ready — sample ingredients and a 7-day plan.");
      void navigate({ to: payload.profile.onboarded ? "/" : "/onboarding" });
    },
    onError: (mutationError) => setError(errorMessage(mutationError)),
  });

  const submitting = login.isPending || register.isPending || demo.isPending;

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    setError(null);
    if (!email.includes("@")) {
      setError("Enter a valid email address.");
      return;
    }
    if (password.length < 8) {
      setError("Use at least 8 characters for your password.");
      return;
    }
    if (mode === "signin") login.mutate();
    else register.mutate();
  };

  return (
    <main className="min-h-dvh bg-white">
      <div className="app-container page-x pb-12 pt-6">
        <Link
          to="/welcome"
          className="inline-flex size-10 items-center justify-center rounded-full border border-border bg-white text-ink"
          aria-label="Back to welcome"
        >
          <ArrowLeft className="size-4" aria-hidden="true" />
        </Link>

        <BrandMark className="mt-6 h-16 w-auto" />

        <h1 className="mt-5 text-2xl font-extrabold text-ink">
          {mode === "signup" ? "Create your Caloryn account" : "Welcome back"}
        </h1>
        <p className="mt-1.5 text-sm leading-relaxed text-ink-soft">
          {mode === "signup"
            ? "A short setup follows so suggestions fit your kitchen, not someone else's."
            : "Sign in to pick up your plan, pantry and saved recipes."}
        </p>

        <form onSubmit={submit} className="mt-6 space-y-3.5">
          {mode === "signup" && (
            <Field label="Display name (optional)">
              <input
                className={inputClass}
                value={name}
                onChange={(event) => setName(event.target.value)}
                placeholder="How should we greet you?"
                autoComplete="name"
              />
            </Field>
          )}

          <Field label="Email">
            <input
              className={inputClass}
              type="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              placeholder="you@example.com"
              autoComplete="email"
              required
            />
          </Field>

          <Field label="Password" hint="At least 8 characters.">
            <div className="relative">
              <input
                className={`${inputClass} pr-12`}
                type={showPassword ? "text" : "password"}
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                placeholder="••••••••"
                autoComplete={mode === "signup" ? "new-password" : "current-password"}
                required
                minLength={8}
              />
              <button
                type="button"
                onClick={() => setShowPassword((value) => !value)}
                className="absolute right-1 top-1 flex size-10 items-center justify-center rounded-lg text-ink-soft"
                aria-label={showPassword ? "Hide password" : "Show password"}
              >
                {showPassword ? (
                  <EyeOff className="size-4" aria-hidden="true" />
                ) : (
                  <Eye className="size-4" aria-hidden="true" />
                )}
              </button>
            </div>
          </Field>

          {error && (
            <p
              role="alert"
              className="rounded-xl bg-destructive/5 px-3 py-2.5 text-xs font-semibold text-destructive"
            >
              {error}
            </p>
          )}

          <PrimaryButton type="submit" full loading={submitting}>
            {mode === "signup" ? "Create account" : "Sign in"}
          </PrimaryButton>
        </form>

        <div className="mt-4 flex items-center gap-3">
          <span className="h-px flex-1 bg-border" />
          <span className="text-[11px] font-semibold uppercase tracking-wide text-ink-soft">
            or
          </span>
          <span className="h-px flex-1 bg-border" />
        </div>

        <button
          type="button"
          onClick={() => demo.mutate()}
          disabled={submitting}
          className="mt-4 flex min-h-12 w-full items-center justify-center rounded-xl border border-border bg-white text-sm font-bold text-ink transition-colors hover:bg-surface disabled:opacity-60"
        >
          Explore the demo kitchen
        </button>

        <p className="mt-3 text-center text-xs text-ink-soft">
          {mode === "signup" ? "Already have an account?" : "New to Caloryn?"}{" "}
          <button
            type="button"
            className="font-bold text-brand-700"
            onClick={() => {
              setMode(mode === "signup" ? "signin" : "signup");
              setError(null);
            }}
          >
            {mode === "signup" ? "Sign in" : "Create an account"}
          </button>
        </p>

        <p className="mt-6 flex items-start justify-center gap-1.5 text-center text-[11px] leading-relaxed text-ink-soft">
          <ShieldCheck className="mt-0.5 size-3.5 shrink-0" aria-hidden="true" />
          <span>
            Your kitchen, plan and journal are private to your account. Read the{" "}
            <Link to="/settings" className="font-semibold text-brand-700">
              privacy controls
            </Link>{" "}
            after signing in.
          </span>
        </p>
      </div>
    </main>
  );
}
