import { useEffect, useState } from "react";
import { Button } from "./ui";

const STEPS = [
  {
    title: "Move and look",
    body: "WASD or arrow keys to walk, drag the mouse to look around. On a phone use the joystick and drag the view.",
  },
  {
    title: "Pick up a product",
    body: "Look at a shelf until a product is highlighted, then press E or tap Pick up. The item lifts to your hand and drops into the cart.",
  },
  {
    title: "Cart and paper list",
    body: "Your cart follows you. Tap the paper list on the right to enlarge it; checkmarks appear as your cart matches each line.",
  },
  {
    title: "Checkout",
    body: "Walk to the counter at the far end, press Checkout and watch the cashier scan every unit. The receipt is a simulation only.",
  },
];

export function Tutorial({ onClose, onBrowse }: { onClose: () => void; onBrowse: () => void }) {
  const [touch, setTouch] = useState(false);

  useEffect(() => {
    setTouch(
      typeof window.matchMedia === "function" && window.matchMedia("(pointer: coarse)").matches,
    );
  }, []);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#14150f]/60 p-4 backdrop-blur-[3px]">
      <div
        role="dialog"
        aria-modal="true"
        aria-label="How to shop"
        className="w-full max-w-xl overflow-hidden rounded-2xl border border-[#14150f]/10 bg-[#fbfbf7] shadow-2xl"
      >
        <div className="border-b border-[#14150f]/10 px-5 py-4">
          <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#4f7d31]">
            {touch ? "Touch controls" : "Keyboard and mouse"}
          </p>
          <h2 className="mt-1 text-[19px] font-semibold tracking-[-0.02em] text-[#14150f]">
            How to shop
          </h2>
        </div>
        <ol className="divide-y divide-[#14150f]/8">
          {STEPS.map((step, index) => (
            <li key={step.title} className="flex gap-3.5 px-5 py-3.5">
              <span className="mt-0.5 grid h-6 w-6 shrink-0 place-items-center rounded-full bg-[#14150f] text-[12px] font-semibold text-[#c8f135]">
                {index + 1}
              </span>
              <div>
                <p className="text-[14px] font-medium text-[#14150f]">{step.title}</p>
                <p className="mt-0.5 text-[12.5px] leading-relaxed text-[#14150f]/65">
                  {step.body}
                </p>
              </div>
            </li>
          ))}
        </ol>
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#14150f]/10 px-5 py-3.5">
          <Button variant="ghost" size="sm" onClick={onBrowse}>
            Browse products instead
          </Button>
          <Button variant="primary" onClick={onClose}>
            Start shopping
          </Button>
        </div>
      </div>
    </div>
  );
}
