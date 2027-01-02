import { CATEGORIES } from "@/data/supermarket/catalog";
import { PRODUCTS } from "@/game/products";
import type { Receipt } from "@/game/session";
import { Button, Money } from "./ui";

type Props = {
  cartUnits: number;
  cartCents: number;
  hasList: boolean;
  lastReceipt: Receipt | null;
  onStart: () => void;
  onBrowse: () => void;
  onChooseList: () => void;
  onViewReceipt: () => void;
};

const LEFT = new Set(["Fresh produce", "Dairy and eggs", "Poultry", "Bread grains and cereals"]);

export function TitleScreen({
  cartUnits,
  cartCents,
  hasList,
  lastReceipt,
  onStart,
  onBrowse,
  onChooseList,
  onViewReceipt,
}: Props) {
  return (
    <main className="min-h-screen bg-[#f4f3ee] text-[#14150f]">
      <div className="mx-auto flex min-h-screen max-w-6xl flex-col px-5 py-6 sm:px-8">
        <header className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <span className="grid h-8 w-8 place-items-center rounded-lg bg-[#14150f] text-[15px] font-bold text-[#c8f135]">
              L
            </span>
            <span className="text-[13px] font-semibold tracking-[-0.01em]">
              Lebanese Supermarket Simulator
            </span>
          </div>
          <span className="rounded-full border border-[#14150f]/15 px-2.5 py-1 text-[11px] font-medium uppercase tracking-[0.08em] text-[#14150f]/60">
            Demo store
          </span>
        </header>

        <div className="grid flex-1 items-center gap-10 py-10 lg:grid-cols-[1.05fr_0.95fr] lg:py-14">
          <div>
            <p className="text-[12px] font-semibold uppercase tracking-[0.16em] text-[#4f7d31]">
              First-person grocery shopping
            </p>
            <h1 className="mt-3 text-[clamp(2.1rem,5.4vw,3.6rem)] font-semibold leading-[1.02] tracking-[-0.035em]">
              Push a cart down one quiet aisle and fill it yourself.
            </h1>
            <p className="mt-4 max-w-[46ch] text-[15px] leading-relaxed text-[#14150f]/70">
              Walk the store, pick real 3D product proxies off the shelves, check a paper list and
              watch the cashier scan your cart. Everything here is a game: no orders, no payments,
              no accounts.
            </p>

            <div className="mt-7 flex flex-wrap items-center gap-2.5">
              <Button variant="primary" size="lg" onClick={onStart}>
                {cartUnits > 0 ? "Resume shopping" : "Start shopping"}
                <span aria-hidden="true">→</span>
              </Button>
              <Button variant="secondary" size="lg" onClick={onBrowse}>
                Browse products
              </Button>
              <Button variant="ghost" size="lg" onClick={onChooseList}>
                {hasList ? "Edit shopping list" : "Practice list"}
              </Button>
            </div>

            {cartUnits > 0 ? (
              <p className="mt-4 text-[13px] text-[#14150f]/60">
                Cart in progress: {cartUnits} item{cartUnits === 1 ? "" : "s"} ·{" "}
                <Money cents={cartCents} className="font-medium text-[#14150f]" /> ·{" "}
                <span className="text-[#14150f]/45">demo $</span>
              </p>
            ) : null}

            {lastReceipt ? (
              <button
                type="button"
                onClick={onViewReceipt}
                className="mt-3 inline-flex items-center gap-2 text-[13px] font-medium text-[#4f7d31] underline decoration-[#4f7d31]/30 underline-offset-4 hover:decoration-[#4f7d31]"
              >
                View last demo receipt · {lastReceipt.id}
              </button>
            ) : null}
          </div>

          <div className="rounded-2xl border border-[#14150f]/10 bg-white p-5 shadow-[0_1px_0_rgba(20,21,15,0.04)]">
            <div className="flex items-center justify-between text-[11px] font-semibold uppercase tracking-[0.1em] text-[#14150f]/45">
              <span>Aisle map</span>
              <span>{PRODUCTS.length} products</span>
            </div>
            <div className="mt-4 grid grid-cols-2 gap-4">
              {(["left", "right"] as const).map((side) => (
                <div key={side}>
                  <p className="mb-2 text-[11px] font-medium uppercase tracking-[0.08em] text-[#14150f]/40">
                    {side} side
                  </p>
                  <ul className="space-y-1.5">
                    {CATEGORIES.filter((category) => (side === "left") === LEFT.has(category)).map(
                      (category) => (
                        <li
                          key={category}
                          className="flex items-center justify-between rounded-lg bg-[#f4f3ee] px-2.5 py-2 text-[12px] font-medium text-[#14150f]/80"
                        >
                          <span className="truncate">{category}</span>
                          <span className="ml-2 shrink-0 text-[11px] text-[#14150f]/40">
                            {PRODUCTS.filter((product) => product.category === category).length}
                          </span>
                        </li>
                      ),
                    )}
                  </ul>
                </div>
              ))}
            </div>
            <p className="mt-4 border-t border-[#14150f]/10 pt-3 text-[11.5px] leading-relaxed text-[#14150f]/50">
              Checkout and exit sit at the far end of the aisle. Prices are fictional demo amounts.
            </p>
          </div>
        </div>

        <footer className="border-t border-[#14150f]/10 pt-4 text-[11.5px] leading-relaxed text-[#14150f]/45">
          All 50 starter products use original procedural proxy geometry with neutral placeholder
          labels. The supplied photo references are research links only — no manufacturer artwork,
          dimensions or packaging permissions were provided, and simulated prices are not real
          market prices.
        </footer>
      </div>
    </main>
  );
}
