import { useState } from "react";
import { getProduct } from "@/game/products";
import { cartSubtotal, cartUnits, type CartLine } from "@/game/session";
import { ProductThumb } from "./ProductThumb";
import { Button, Money, Sheet } from "./ui";

type Props = {
  cart: CartLine[];
  locked?: boolean;
  onClose: () => void;
  onSetQty: (productId: string, qty: number) => void;
  onCheckout: () => void;
  onClear: () => void;
  onBrowse: () => void;
};

export function CartPanel({
  cart,
  locked = false,
  onClose,
  onSetQty,
  onCheckout,
  onClear,
  onBrowse,
}: Props) {
  const [confirmClear, setConfirmClear] = useState(false);
  const units = cartUnits(cart);
  const subtotal = cartSubtotal(cart);

  return (
    <Sheet
      title="Your cart"
      subtitle={
        units === 0
          ? "Nothing picked up yet"
          : `${units} item${units === 1 ? "" : "s"} · demo prices`
      }
      onClose={onClose}
      footer={
        <div className="flex flex-col gap-3">
          <div className="flex items-baseline justify-between">
            <span className="text-[12.5px] font-medium uppercase tracking-[0.08em] text-[#14150f]/50">
              Subtotal
            </span>
            <Money cents={subtotal} className="text-[20px] font-semibold text-[#14150f]" />
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Button
              variant="primary"
              onClick={onCheckout}
              disabled={units === 0 || locked}
              className="flex-1"
            >
              Checkout
            </Button>
            <Button variant="secondary" onClick={onClose} className="flex-1">
              Continue shopping
            </Button>
          </div>
          <div className="flex items-center justify-between text-[11.5px] text-[#14150f]/50">
            <span>All amounts are fictional demo dollars.</span>
            {units > 0 ? (
              confirmClear ? (
                <span className="flex items-center gap-2">
                  <button
                    type="button"
                    className="font-medium text-[#b4362a] underline underline-offset-2"
                    onClick={() => {
                      onClear();
                      setConfirmClear(false);
                    }}
                  >
                    Confirm clear
                  </button>
                  <button
                    type="button"
                    className="underline underline-offset-2"
                    onClick={() => setConfirmClear(false)}
                  >
                    Keep
                  </button>
                </span>
              ) : (
                <button
                  type="button"
                  className="underline underline-offset-2 hover:text-[#14150f]"
                  onClick={() => setConfirmClear(true)}
                  disabled={locked}
                >
                  Empty cart
                </button>
              )
            ) : null}
          </div>
        </div>
      }
    >
      {units === 0 ? (
        <div className="py-6 text-center">
          <p className="text-[14px] text-[#14150f]/70">Your cart is empty.</p>
          <p className="mx-auto mt-1 max-w-[34ch] text-[12.5px] text-[#14150f]/50">
            Pick products off the shelves in the 3D store, or add them from the product catalog.
          </p>
          <Button variant="secondary" size="sm" className="mt-4" onClick={onBrowse}>
            Browse products
          </Button>
        </div>
      ) : (
        <ul className="divide-y divide-[#14150f]/8">
          {cart.map((line) => {
            const product = getProduct(line.productId);
            if (!product) return null;
            return (
              <li key={line.productId} className="flex gap-3 py-3">
                <ProductThumb product={product} className="h-16 w-16 shrink-0" />
                <div className="min-w-0 flex-1">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="truncate text-[13.5px] font-medium text-[#14150f]">
                        {product.name}
                      </p>
                      <p className="mt-0.5 text-[11.5px] text-[#14150f]/50">
                        {product.id}
                        {product.packNote ? ` · ${product.packNote}` : ""} ·{" "}
                        <Money cents={product.demoPriceCents} /> each
                      </p>
                    </div>
                    <Money
                      cents={product.demoPriceCents * line.qty}
                      className="shrink-0 text-[13.5px] font-semibold text-[#14150f]"
                    />
                  </div>
                  <div className="mt-2 flex items-center gap-2">
                    <div className="flex items-center rounded-lg border border-[#14150f]/15 bg-white">
                      <button
                        type="button"
                        aria-label={`Decrease ${product.name}`}
                        className="px-2.5 py-1 text-[15px] leading-none text-[#14150f]/70 disabled:opacity-30"
                        onClick={() => onSetQty(product.id, line.qty - 1)}
                        disabled={locked}
                      >
                        −
                      </button>
                      <span className="min-w-7 text-center text-[13px] font-medium tabular-nums">
                        {line.qty}
                      </span>
                      <button
                        type="button"
                        aria-label={`Increase ${product.name}`}
                        className="px-2.5 py-1 text-[15px] leading-none text-[#14150f]/70 disabled:opacity-30"
                        onClick={() => onSetQty(product.id, line.qty + 1)}
                        disabled={locked || line.qty >= product.shelfStock}
                      >
                        +
                      </button>
                    </div>
                    <button
                      type="button"
                      className="text-[11.5px] text-[#14150f]/50 underline underline-offset-2 hover:text-[#b4362a] disabled:opacity-40"
                      onClick={() => onSetQty(product.id, 0)}
                      disabled={locked}
                    >
                      Remove
                    </button>
                    {line.qty >= product.shelfStock ? (
                      <span className="text-[11px] text-[#14150f]/40">demo stock limit</span>
                    ) : null}
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </Sheet>
  );
}
