import { Link } from "@tanstack/react-router";
import { AlertTriangle, ArrowLeft, Check, Info, Loader2, ShieldAlert } from "lucide-react";
import type { ReactNode } from "react";

import { ALLERGEN_LABELS, type AllergenTag, type Nutrition } from "@/lib/types";
import { cn } from "@/lib/utils";

export function Screen({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={cn("app-container page-x pb-28 pt-4 md:pt-6", className)}>{children}</div>;
}

export function PageHeader({
  title,
  subtitle,
  back,
  action,
}: {
  title: string;
  subtitle?: string;
  back?: string;
  action?: ReactNode;
}) {
  return (
    <header className="mb-5 flex items-start gap-3">
      {back && (
        <Link
          to={back}
          className="mt-0.5 flex size-10 shrink-0 items-center justify-center rounded-full border border-border bg-white text-ink shadow-sm transition-colors hover:bg-surface"
          aria-label="Go back"
        >
          <ArrowLeft className="size-4" aria-hidden="true" />
        </Link>
      )}
      <div className="min-w-0 flex-1">
        <h1 className="text-2xl font-extrabold text-ink">{title}</h1>
        {subtitle && <p className="mt-1 text-sm leading-relaxed text-ink-soft">{subtitle}</p>}
      </div>
      {action}
    </header>
  );
}

export function SectionHeading({
  title,
  action,
  hint,
}: {
  title: string;
  hint?: string | undefined;
  action?: ReactNode;
}) {
  return (
    <div className="mb-3 flex items-end justify-between gap-3">
      <div>
        <h2 className="text-base font-bold text-ink">{title}</h2>
        {hint && <p className="mt-0.5 text-xs text-ink-soft">{hint}</p>}
      </div>
      {action}
    </div>
  );
}

export function Card({
  children,
  className,
  as = "div",
}: {
  children: ReactNode;
  className?: string;
  as?: "div" | "li" | "section";
}) {
  const Tag = as;
  return (
    <Tag className={cn("rounded-2xl border border-border bg-white shadow-card", className)}>
      {children}
    </Tag>
  );
}

export function Chip({
  children,
  active,
  onClick,
  className,
  as = "button",
}: {
  children: ReactNode;
  active?: boolean;
  onClick?: () => void;
  className?: string;
  as?: "button" | "span";
}) {
  const classes = cn(
    "inline-flex items-center gap-1.5 rounded-full border px-3.5 py-2 text-sm font-semibold transition-colors",
    active
      ? "border-brand-500 bg-brand-50 text-brand-800"
      : "border-border bg-white text-ink-soft hover:border-brand-200 hover:text-ink",
    className,
  );
  if (as === "span") return <span className={classes}>{children}</span>;
  return (
    <button type="button" onClick={onClick} aria-pressed={active} className={classes}>
      {children}
    </button>
  );
}

export function PrimaryButton({
  children,
  onClick,
  type = "button",
  disabled,
  loading,
  className,
  full,
}: {
  children: ReactNode;
  onClick?: () => void;
  type?: "button" | "submit";
  disabled?: boolean;
  loading?: boolean;
  className?: string;
  full?: boolean;
}) {
  return (
    <button
      type={type}
      onClick={onClick}
      disabled={disabled || loading}
      className={cn(
        "inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-brand-500 px-5 text-sm font-bold text-white transition-colors hover:bg-brand-600 disabled:cursor-not-allowed disabled:opacity-60",
        full && "w-full",
        className,
      )}
    >
      {loading && <Loader2 className="size-4 animate-spin" aria-hidden="true" />}
      {children}
    </button>
  );
}

export function SecondaryButton({
  children,
  onClick,
  className,
  full,
  disabled,
}: {
  children: ReactNode;
  onClick?: () => void;
  className?: string;
  full?: boolean;
  disabled?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className={cn(
        "inline-flex min-h-12 items-center justify-center gap-2 rounded-xl border border-border bg-white px-5 text-sm font-bold text-ink transition-colors hover:border-brand-300 hover:bg-brand-50 disabled:opacity-60",
        full && "w-full",
        className,
      )}
    >
      {children}
    </button>
  );
}

export function EmptyState({
  icon,
  title,
  body,
  action,
}: {
  icon?: ReactNode;
  title: string;
  body: string;
  action?: ReactNode;
}) {
  return (
    <div className="rounded-2xl border border-dashed border-border bg-surface/60 px-5 py-8 text-center">
      {icon && (
        <div className="mx-auto mb-3 flex size-12 items-center justify-center rounded-full bg-white text-brand-600 shadow-sm">
          {icon}
        </div>
      )}
      <p className="text-base font-bold text-ink">{title}</p>
      <p className="mx-auto mt-1.5 max-w-sm text-sm leading-relaxed text-ink-soft">{body}</p>
      {action && <div className="mt-4 flex justify-center">{action}</div>}
    </div>
  );
}

export function LoadingBlock({ label = "Loading", rows = 3 }: { label?: string; rows?: number }) {
  return (
    <div className="space-y-3" aria-busy="true" aria-live="polite">
      <span className="sr-only">{label}</span>
      {Array.from({ length: rows }).map((_, index) => (
        <div
          key={index}
          className="flex items-center gap-3 rounded-2xl border border-border bg-white p-3"
        >
          <div className="size-16 shrink-0 animate-pulse rounded-xl bg-surface" />
          <div className="flex-1 space-y-2">
            <div className="h-3.5 w-2/3 animate-pulse rounded bg-surface" />
            <div className="h-3 w-1/2 animate-pulse rounded bg-surface" />
          </div>
        </div>
      ))}
    </div>
  );
}

export function ErrorBlock({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return (
    <div className="rounded-2xl border border-destructive/20 bg-destructive/5 p-4">
      <div className="flex items-start gap-3">
        <AlertTriangle className="mt-0.5 size-5 shrink-0 text-destructive" aria-hidden="true" />
        <div>
          <p className="text-sm font-bold text-ink">That did not load</p>
          <p className="mt-1 text-sm text-ink-soft">{message}</p>
          {onRetry && (
            <button
              type="button"
              onClick={onRetry}
              className="mt-3 rounded-lg border border-border bg-white px-3 py-1.5 text-xs font-bold text-ink"
            >
              Try again
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

export function AllergenChips({ allergens }: { allergens: AllergenTag[] }) {
  if (!allergens.length) {
    return <span className="text-xs font-semibold text-brand-700">No declared allergens</span>;
  }
  return (
    <div className="flex flex-wrap gap-1.5">
      {allergens.map((tag) => (
        <span
          key={tag}
          className="inline-flex items-center gap-1 rounded-md bg-amber-50 px-2 py-1 text-[11px] font-bold text-amber-900 ring-1 ring-amber-200"
        >
          <ShieldAlert className="size-3" aria-hidden="true" />
          {ALLERGEN_LABELS[tag]}
        </span>
      ))}
    </div>
  );
}

export function SafetyBanner({
  safe,
  warnings,
  compact,
}: {
  safe: boolean;
  warnings: string[];
  compact?: boolean;
}) {
  if (safe && !warnings.length) {
    return (
      <div className="flex items-start gap-2 rounded-xl bg-brand-50 px-3 py-2 text-xs font-semibold text-brand-800">
        <Check className="mt-0.5 size-3.5 shrink-0" aria-hidden="true" />
        <span>No recorded conflict with your saved allergies.</span>
      </div>
    );
  }
  return (
    <div
      className={cn(
        "rounded-xl px-3 py-2 text-xs leading-relaxed",
        safe
          ? "bg-amber-50 text-amber-900 ring-1 ring-amber-200"
          : "bg-destructive/5 text-destructive ring-1 ring-destructive/20",
      )}
    >
      <div className="flex items-start gap-2">
        <AlertTriangle className="mt-0.5 size-3.5 shrink-0" aria-hidden="true" />
        <div className="space-y-1">
          {!safe && <p className="font-bold">Conflicts with your saved restrictions</p>}
          {warnings.map((warning) => (
            <p key={warning}>{warning}</p>
          ))}
          {!compact && (
            <p className="text-[11px] opacity-80">
              Always check the original packaging or recipe — ingredient lists change.
            </p>
          )}
        </div>
      </div>
    </div>
  );
}

export function NutritionGrid({ nutrition, note }: { nutrition: Nutrition | null; note?: string }) {
  if (!nutrition) {
    return (
      <p className="rounded-xl bg-surface px-3 py-3 text-xs text-ink-soft">
        Nutrition is not available for this record yet. Caloryn does not invent numbers it cannot
        source.
      </p>
    );
  }
  const items = [
    { label: "Energy", value: `${nutrition.energyKcal} kcal` },
    { label: "Protein", value: `${nutrition.proteinG} g` },
    { label: "Carbs", value: `${nutrition.carbsG} g` },
    { label: "Fat", value: `${nutrition.fatG} g` },
  ];
  return (
    <div>
      <div className="grid grid-cols-4 gap-2">
        {items.map((item) => (
          <div key={item.label} className="rounded-xl bg-surface px-2 py-2.5 text-center">
            <p className="text-[11px] font-semibold uppercase tracking-wide text-ink-soft">
              {item.label}
            </p>
            <p className="mt-0.5 text-sm font-extrabold text-ink">{item.value}</p>
          </div>
        ))}
      </div>
      <p className="mt-2 flex items-start gap-1.5 text-[11px] leading-relaxed text-ink-soft">
        <Info className="mt-0.5 size-3 shrink-0" aria-hidden="true" />
        <span>{note ?? "Estimated from ingredient data — a guide, not a measurement."}</span>
      </p>
    </div>
  );
}

export function InfoNote({
  children,
  tone = "neutral",
}: {
  children: ReactNode;
  tone?: "neutral" | "brand" | "warn";
}) {
  return (
    <p
      className={cn(
        "flex items-start gap-2 rounded-xl px-3 py-2.5 text-xs leading-relaxed",
        tone === "brand" && "bg-brand-50 text-brand-800",
        tone === "warn" && "bg-amber-50 text-amber-900 ring-1 ring-amber-200",
        tone === "neutral" && "bg-surface text-ink-soft",
      )}
    >
      <Info className="mt-0.5 size-3.5 shrink-0" aria-hidden="true" />
      <span>{children}</span>
    </p>
  );
}

export function Field({
  label,
  children,
  hint,
}: {
  label: string;
  children: ReactNode;
  hint?: string;
}) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-xs font-bold uppercase tracking-wide text-ink-soft">
        {label}
      </span>
      {children}
      {hint && <span className="mt-1 block text-xs text-ink-soft">{hint}</span>}
    </label>
  );
}

export const inputClass =
  "min-h-12 w-full rounded-xl border border-input bg-white px-3.5 text-sm text-ink placeholder:text-ink-soft/70 focus:border-brand-400 focus:outline-none focus:ring-2 focus:ring-brand-200";

export function Progress({ value, label }: { value: number; label?: string }) {
  return (
    <div>
      {label && (
        <p className="mb-1 text-[11px] font-bold uppercase tracking-wide text-ink-soft">{label}</p>
      )}
      <div className="h-1.5 overflow-hidden rounded-full bg-surface">
        <div
          className="h-full rounded-full bg-brand-500 transition-[width] duration-300"
          style={{ width: `${Math.min(100, Math.max(0, value))}%` }}
        />
      </div>
    </div>
  );
}
