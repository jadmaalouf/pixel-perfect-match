import { AlertTriangle, Check, CircleHelp } from "lucide-react";

import { cn } from "@/lib/utils";
import type { Verification } from "@/lib/types";

const VERIFICATION_LABELS: Record<Verification, string> = {
  seed: "Catalogue record",
  approximate: "Approximate estimate",
  label: "Label data",
  sample: "Sample data — check the package",
};

/**
 * Where a number came from. Sample records are called out loudly because the
 * barcode lookup only knows demo products on this deployment.
 */
export function VerificationBadge({
  verification,
  className,
}: {
  verification: Verification;
  className?: string;
}) {
  const sample = verification === "sample";
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-md px-2 py-1 text-[11px] font-bold ring-1",
        sample
          ? "bg-amber-50 text-amber-900 ring-amber-200"
          : "bg-brand-50 text-brand-800 ring-brand-200",
        className,
      )}
    >
      {sample ? (
        <AlertTriangle className="size-3" aria-hidden="true" />
      ) : (
        <Check className="size-3" aria-hidden="true" />
      )}
      {VERIFICATION_LABELS[verification]}
    </span>
  );
}

/** Used for typed-in label values before the user has confirmed them. */
export function NeedsConfirmationBadge({ className }: { className?: string }) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-md bg-amber-50 px-2 py-1 text-[11px] font-bold text-amber-900 ring-1 ring-amber-200",
        className,
      )}
    >
      <CircleHelp className="size-3" aria-hidden="true" />
      Needs confirmation
    </span>
  );
}

/** Shared styling for links that should look like secondary buttons. */
export const linkButtonClass =
  "inline-flex min-h-12 items-center justify-center gap-2 rounded-xl border border-border bg-white px-5 text-sm font-bold text-ink transition-colors hover:border-brand-300 hover:bg-brand-50";
