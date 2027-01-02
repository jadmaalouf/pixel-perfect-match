import { forwardRef, useEffect, useImperativeHandle, useRef, useState } from "react";
import type { StoreScene } from "@/game/StoreScene";
import { getProduct } from "@/game/products";
import { cartUnits, qtyInCart, type SessionState } from "@/game/session";
import type { GameSettings } from "@/game/settings";
import { Joystick } from "./Joystick";
import { ProductThumb } from "./ProductThumb";
import { Button, Money } from "./ui";

export type StoreHandle = {
  beginCheckout: () => boolean;
  skipCheckout: () => void;
  cancelCheckout: () => void;
  pickup: (productId: string) => boolean;
};

type Props = {
  session: SessionState;
  settings: GameSettings;
  enabled: boolean;
  listLabel: string;
  onAdd: (productId: string) => void;
  onOpenCart: () => void;
  onOpenList: () => void;
  onBrowse: () => void;
  onOpenSettings: () => void;
  onExit: () => void;
  onCheckoutRequest: () => void;
  onScanProgress: (scanned: number, total: number) => void;
  onScanComplete: () => void;
  onNotice: (message: string) => void;
};

export const StoreView = forwardRef<StoreHandle, Props>(function StoreView(
  {
    session,
    settings,
    enabled,
    listLabel,
    onAdd,
    onOpenCart,
    onOpenList,
    onBrowse,
    onOpenSettings,
    onExit,
    onCheckoutRequest,
    onScanProgress,
    onScanComplete,
    onNotice,
  },
  ref,
) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const sceneRef = useRef<StoreScene | null>(null);
  const [status, setStatus] = useState<"loading" | "ready" | "unsupported">("loading");
  const [error, setError] = useState<string | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [nearCheckout, setNearCheckout] = useState(false);
  const [touch, setTouch] = useState(false);

  const callbacksRef = useRef({ onAdd, onOpenList, onNotice, onScanProgress, onScanComplete });
  callbacksRef.current = { onAdd, onOpenList, onNotice, onScanProgress, onScanComplete };

  const settingsRef = useRef(settings);
  settingsRef.current = settings;
  const cartRef = useRef(session.cart);
  cartRef.current = session.cart;
  const listRef = useRef(session.list);
  listRef.current = session.list;

  useEffect(() => {
    setTouch(
      typeof window.matchMedia === "function" && window.matchMedia("(pointer: coarse)").matches,
    );
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    let instance: StoreScene | null = null;
    let cancelled = false;

    const boot = async () => {
      try {
        const module = await import("@/game/StoreScene");
        if (cancelled) return;
        instance = new module.StoreScene(
          canvas,
          {
            onSelect: (productId) => setSelectedId(productId),
            onPickupCommitted: (productId) => callbacksRef.current.onAdd(productId),
            onPaperTap: () => callbacksRef.current.onOpenList(),
            onNearCheckout: (near) => setNearCheckout(near),
            onScanProgress: (scanned, total) => callbacksRef.current.onScanProgress(scanned, total),
            onScanComplete: () => callbacksRef.current.onScanComplete(),
            onNotice: (message) => callbacksRef.current.onNotice(message),
          },
          settingsRef.current,
        );
        if (cancelled) {
          instance.dispose();
          return;
        }
        sceneRef.current = instance;
        instance.setCart(cartRef.current);
        instance.setList(listRef.current);
        setStatus("ready");
      } catch (bootError) {
        console.error("3D store failed to start", bootError);
        setError(bootError instanceof Error ? bootError.message : "WebGL could not start.");
        setStatus("unsupported");
      }
    };

    void boot();

    return () => {
      cancelled = true;
      instance?.dispose();
      sceneRef.current = null;
    };
  }, []);

  useEffect(() => {
    sceneRef.current?.setCart(session.cart);
  }, [session.cart]);

  useEffect(() => {
    sceneRef.current?.setList(session.list);
  }, [session.list]);

  useEffect(() => {
    sceneRef.current?.setSettings(settings);
  }, [settings]);

  useEffect(() => {
    sceneRef.current?.setEnabled(enabled);
  }, [enabled]);

  useImperativeHandle(
    ref,
    () => ({
      beginCheckout: () => sceneRef.current?.beginCheckout() ?? false,
      skipCheckout: () => sceneRef.current?.skipCheckout(),
      cancelCheckout: () => sceneRef.current?.cancelCheckout(),
      pickup: (productId: string) => sceneRef.current?.requestPickup(productId) ?? false,
    }),
    [],
  );

  const selected = selectedId ? getProduct(selectedId) : undefined;
  const units = cartUnits(session.cart);

  return (
    <div className="relative h-[100dvh] w-full select-none overflow-hidden bg-[#0f110f] text-[#f6f6f1]">
      <canvas
        ref={canvasRef}
        className="absolute inset-0 block h-full w-full touch-none"
        aria-label="3D supermarket"
      />

      {status === "ready" ? (
        <>
          <div className="pointer-events-none absolute left-1/2 top-1/2 z-10 h-1 w-1 -translate-x-1/2 -translate-y-1/2 rounded-full bg-white/70 ring-2 ring-black/20" />

          <div className="absolute inset-x-0 top-0 z-20 flex items-start justify-between gap-2 p-2.5">
            <div className="pointer-events-auto flex items-center gap-1.5 rounded-xl border border-white/10 bg-[#14150f]/70 p-1 backdrop-blur">
              <button
                type="button"
                onClick={onExit}
                aria-label="Leave the store"
                className="rounded-lg px-2 py-1.5 text-[13px] font-medium text-white/75 transition-colors hover:bg-white/10 hover:text-white"
              >
                ←
              </button>
              <span className="pr-1 text-[12px] font-semibold tracking-[-0.01em] text-white/90">
                Lebanese Supermarket
              </span>
            </div>

            <div className="pointer-events-auto flex flex-wrap items-center justify-end gap-1.5">
              <button
                type="button"
                onClick={onBrowse}
                className="rounded-lg border border-white/15 bg-[#14150f]/70 px-2.5 py-1.5 text-[12px] font-medium text-white/85 backdrop-blur transition-colors hover:bg-[#14150f]"
              >
                Browse products
              </button>
              <button
                type="button"
                onClick={onOpenList}
                className="rounded-lg border border-white/15 bg-[#14150f]/70 px-2.5 py-1.5 text-[12px] font-medium text-white/85 backdrop-blur transition-colors hover:bg-[#14150f]"
              >
                {listLabel}
              </button>
              <button
                type="button"
                onClick={onOpenSettings}
                className="rounded-lg border border-white/15 bg-[#14150f]/70 px-2.5 py-1.5 text-[12px] font-medium text-white/85 backdrop-blur transition-colors hover:bg-[#14150f]"
              >
                Settings
              </button>
              <button
                type="button"
                onClick={onOpenCart}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#c8f135] px-2.5 py-1.5 text-[12px] font-semibold text-[#14150f]"
              >
                Cart
                <span className="rounded-full bg-[#14150f] px-1.5 text-[10.5px] font-semibold text-[#c8f135]">
                  {units}
                </span>
              </button>
            </div>
          </div>

          {!touch ? (
            <p className="pointer-events-none absolute inset-x-0 top-14 z-10 text-center text-[11px] text-white/45">
              WASD or arrows to walk · drag to look · E to pick up · L for the list
            </p>
          ) : null}

          {nearCheckout && units > 0 ? (
            <div className="pointer-events-auto absolute inset-x-0 bottom-[7.5rem] z-20 flex justify-center px-3">
              <button
                type="button"
                onClick={onCheckoutRequest}
                className="rounded-full bg-[#c8f135] px-4 py-2.5 text-[13px] font-semibold text-[#14150f] shadow-xl"
              >
                Checkout at the till · {units} item{units === 1 ? "" : "s"}
              </button>
            </div>
          ) : null}

          {selected ? (
            <div className="pointer-events-auto absolute inset-x-0 bottom-0 z-20 flex justify-center p-3 sm:justify-start sm:p-4">
              <div className="w-full max-w-sm rounded-2xl border border-white/10 bg-[#14150f]/85 p-3 backdrop-blur">
                <div className="flex gap-3">
                  <ProductThumb
                    product={selected}
                    className="h-14 w-14 shrink-0 border border-white/10"
                  />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[13.5px] font-semibold text-white">
                      {selected.name}
                    </p>
                    <p className="mt-0.5 text-[11px] text-white/55">
                      {selected.id}
                      {selected.packNote ? ` · ${selected.packNote}` : ""} · {selected.category}
                    </p>
                    <p className="mt-1 flex items-center gap-2 text-[13px] font-semibold text-[#c8f135]">
                      <Money cents={selected.demoPriceCents} />
                      <span className="text-[10.5px] font-normal uppercase tracking-[0.08em] text-white/40">
                        demo price
                      </span>
                    </p>
                  </div>
                </div>
                <div className="mt-2.5 flex items-center gap-2">
                  <Button
                    variant="primary"
                    size="sm"
                    className="flex-1"
                    onClick={() => sceneRef.current?.requestPickup(selected.id)}
                    disabled={qtyInCart(session.cart, selected.id) >= selected.shelfStock}
                  >
                    {qtyInCart(session.cart, selected.id) >= selected.shelfStock
                      ? "Shelf empty"
                      : "Pick up"}
                  </Button>
                  <span className="text-[11px] text-white/45">
                    {qtyInCart(session.cart, selected.id)}/{selected.shelfStock} in cart
                  </span>
                </div>
              </div>
            </div>
          ) : null}

          {touch ? (
            <div className="absolute inset-x-0 bottom-0 z-20 flex items-end justify-between p-4">
              <Joystick onChange={(x, y) => sceneRef.current?.setMoveVector(x, y)} />
              <div className="flex flex-col items-end gap-2">
                <button
                  type="button"
                  onClick={onOpenList}
                  className="rounded-full border border-white/20 bg-[#14150f]/70 px-3 py-2 text-[12px] font-medium text-white/85 backdrop-blur"
                >
                  List
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (selected) sceneRef.current?.requestPickup(selected.id);
                  }}
                  disabled={!selected}
                  className="rounded-full bg-[#c8f135] px-4 py-3 text-[13px] font-semibold text-[#14150f] shadow-lg disabled:opacity-40"
                >
                  Pick up
                </button>
              </div>
            </div>
          ) : null}
        </>
      ) : null}

      {status === "loading" ? (
        <div className="absolute inset-0 z-30 grid place-items-center bg-[#0f110f]">
          <div className="text-center">
            <p className="text-[13px] font-medium text-white/80">Building the store…</p>
            <p className="mt-1 text-[11.5px] text-white/45">
              Loading 50 product proxies and shelf layout
            </p>
          </div>
        </div>
      ) : null}

      {status === "unsupported" ? (
        <div className="absolute inset-0 z-30 grid place-items-center bg-[#0f110f] px-5">
          <div className="w-full max-w-md rounded-2xl border border-white/10 bg-[#161814] p-5 text-center">
            <p className="text-[14px] font-semibold text-white">The 3D store could not start</p>
            <p className="mt-1.5 text-[12.5px] leading-relaxed text-white/60">
              This device or browser could not create a WebGL scene{error ? ` (${error})` : ""}. The
              product catalog below is the same store with the same cart, so you can keep shopping.
            </p>
            <div className="mt-4 flex flex-wrap justify-center gap-2">
              <Button variant="primary" size="sm" onClick={onBrowse}>
                Browse products
              </Button>
              <Button variant="secondary" size="sm" onClick={onExit}>
                Back to start
              </Button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
});
