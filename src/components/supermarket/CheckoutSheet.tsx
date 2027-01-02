import type { Receipt } from "@/game/session";
import { Button, Money, Sheet } from "./ui";

export type CheckoutStage = "scan" | "review" | "complete";

type Props = {
  stage: CheckoutStage;
  mode: "store" | "catalog";
  scanned: number;
  total: number;
  receipt: Receipt;
  onSkip: () => void;
  onCancel: () => void;
  onConfirm: () => void;
  onClose: () => void;
  onNewSession: () => void;
};

export function CheckoutSheet({
  stage,
  mode,
  scanned,
  total,
  receipt,
  onSkip,
  onCancel,
  onConfirm,
  onClose,
  onNewSession,
}: Props) {
  if (stage === "scan") {
    const percent = total === 0 ? 0 : Math.round((scanned / total) * 100);
    return (
      <div className="pointer-events-none fixed inset-x-0 bottom-0 z-40 flex justify-center px-3 pb-4">
        <div className="pointer-events-auto w-full max-w-md rounded-2xl border border-[#14150f]/10 bg-[#fbfbf7] p-4 shadow-2xl">
          <div className="flex items-baseline justify-between">
            <p className="text-[13.5px] font-semibold text-[#14150f]">
              {mode === "store" ? "Scanning at the till" : "Quick simulated checkout"}
            </p>
            <span className="text-[12px] tabular-nums text-[#14150f]/55">
              {scanned}/{total}
            </span>
          </div>
          <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-[#14150f]/10">
            <div
              className="h-full rounded-full bg-[#4f7d31] transition-[width] duration-200"
              style={{ width: `${percent}%` }}
            />
          </div>
          <p className="mt-2 text-[11.5px] leading-relaxed text-[#14150f]/50">
            {mode === "store"
              ? "Watch the cashier lift each product across the scanner. Cart edits are locked while scanning."
              : "Simulating the till without the 3D animation."}
          </p>
          <div className="mt-3 flex gap-2">
            <Button variant="secondary" size="sm" className="flex-1" onClick={onCancel}>
              Cancel
            </Button>
            <Button variant="primary" size="sm" className="flex-1" onClick={onSkip}>
              Skip animation
            </Button>
          </div>
        </div>
      </div>
    );
  }

  const complete = stage === "complete";

  return (
    <Sheet
      title={complete ? "Demo purchase complete" : "Demo receipt"}
      subtitle={
        complete
          ? "Nothing was ordered or charged — this is the end of the simulated checkout."
          : "Check the itemised total before finishing the simulated checkout."
      }
      onClose={complete ? onClose : onCancel}
      footer={
        complete ? (
          <div className="flex flex-wrap gap-2">
            <Button variant="primary" className="flex-1" onClick={onNewSession}>
              Start a new session
            </Button>
            <Button variant="secondary" className="flex-1" onClick={onClose}>
              Keep browsing
            </Button>
          </div>
        ) : (
          <div className="flex flex-wrap gap-2">
            <Button variant="secondary" className="flex-1" onClick={onCancel}>
              Cancel
            </Button>
            <Button variant="primary" className="flex-1" onClick={onConfirm}>
              Confirm purchase
            </Button>
          </div>
        )
      }
    >
      <div className="rounded-xl border border-dashed border-[#14150f]/20 bg-white px-4 py-3">
        <div className="flex items-center justify-between text-[11px] uppercase tracking-[0.1em] text-[#14150f]/45">
          <span>Lebanese Supermarket</span>
          <span>{receipt.id}</span>
        </div>
        <ul className="mt-2 divide-y divide-[#14150f]/8">
          {receipt.lines.map((line) => (
            <li key={line.productId} className="flex items-baseline justify-between gap-3 py-1.5">
              <span className="min-w-0 truncate text-[12.5px] text-[#14150f]">
                {line.name}
                <span className="text-[#14150f]/45"> ×{line.qty}</span>
              </span>
              <span className="shrink-0 text-[12.5px] tabular-nums text-[#14150f]/70">
                <Money cents={line.lineCents} />
              </span>
            </li>
          ))}
        </ul>
        <div className="mt-2 flex items-baseline justify-between border-t border-[#14150f]/15 pt-2">
          <span className="text-[12px] font-medium uppercase tracking-[0.08em] text-[#14150f]/55">
            Total · {receipt.units} item{receipt.units === 1 ? "" : "s"}
          </span>
          <Money cents={receipt.totalCents} className="text-[18px] font-semibold text-[#14150f]" />
        </div>
      </div>
      <p className="mt-3 text-[11.5px] leading-relaxed text-[#14150f]/45">
        Simulated amounts in demo dollars. Not real market prices, not a real barcode record, no
        payment provider and no delivery.
      </p>
    </Sheet>
  );
}
