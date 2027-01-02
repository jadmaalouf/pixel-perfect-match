import { useCallback, useEffect, useMemo, useReducer, useRef, useState } from "react";
import {
  cartSubtotal,
  cartUnits,
  emptySession,
  loadSession,
  saveSession,
  buildReceipt,
  listSummary,
  sessionReducer,
  type ListLine,
  type Receipt,
} from "@/game/session";
import { defaultSettings, loadSettings, saveSettings, type GameSettings } from "@/game/settings";
import { CartPanel } from "./CartPanel";
import { CatalogView } from "./CatalogView";
import { CheckoutSheet, type CheckoutStage } from "./CheckoutSheet";
import { ListPicker, ListViewer } from "./ShoppingList";
import { SettingsPanel } from "./SettingsPanel";
import { StoreView, type StoreHandle } from "./StoreView";
import { TitleScreen } from "./TitleScreen";
import { Tutorial } from "./Tutorial";

type View = "title" | "store" | "catalog";

type CheckoutState = {
  stage: CheckoutStage;
  scanned: number;
  total: number;
  receipt: Receipt;
};

export function SupermarketApp() {
  const [session, dispatch] = useReducer(sessionReducer, emptySession);
  const [settings, setSettings] = useState<GameSettings>(defaultSettings);
  const [hydrated, setHydrated] = useState(false);

  const [view, setView] = useState<View>("title");
  const [tutorialOpen, setTutorialOpen] = useState(false);
  const [cartOpen, setCartOpen] = useState(false);
  const [listViewOpen, setListViewOpen] = useState(false);
  const [listPickerOpen, setListPickerOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [checkout, setCheckout] = useState<CheckoutState | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const storeRef = useRef<StoreHandle>(null);

  useEffect(() => {
    const stored = loadSession();
    if (stored) dispatch({ type: "restore", state: stored });
    setSettings(loadSettings());
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (hydrated) saveSession(session);
  }, [session, hydrated]);

  useEffect(() => {
    if (hydrated) saveSettings(settings);
  }, [settings, hydrated]);

  useEffect(() => {
    if (!notice) return;
    const timer = window.setTimeout(() => setNotice(null), 3600);
    return () => window.clearTimeout(timer);
  }, [notice]);

  // Catalog mode simulates the till with a short progress run instead of the 3D animation.
  useEffect(() => {
    if (!checkout || checkout.stage !== "scan" || view !== "catalog") return;
    if (checkout.scanned >= checkout.total) {
      setCheckout({ ...checkout, stage: "review" });
      return;
    }
    const timer = window.setTimeout(() => {
      setCheckout((current) =>
        current && current.stage === "scan"
          ? { ...current, scanned: Math.min(current.total, current.scanned + 1) }
          : current,
      );
    }, 150);
    return () => window.clearTimeout(timer);
  }, [checkout, view]);

  const units = cartUnits(session.cart);
  const subtotal = cartSubtotal(session.cart);
  const listLabel = useMemo(
    () => listSummary(session.list, session.cart),
    [session.list, session.cart],
  );

  const overlayOpen =
    tutorialOpen || cartOpen || listViewOpen || listPickerOpen || settingsOpen || Boolean(checkout);

  const addProduct = useCallback((productId: string) => {
    dispatch({ type: "add", productId });
  }, []);

  const setQty = useCallback((productId: string, qty: number) => {
    dispatch({ type: "setQty", productId, qty });
  }, []);

  const startShopping = useCallback(() => {
    setView("store");
    if (!settings.tutorialSeen) setTutorialOpen(true);
  }, [settings.tutorialSeen]);

  const closeTutorial = useCallback(() => {
    setTutorialOpen(false);
    setSettings((current) => (current.tutorialSeen ? current : { ...current, tutorialSeen: true }));
  }, []);

  const applyList = useCallback((list: ListLine[] | null) => {
    dispatch({ type: "setList", list });
    setListPickerOpen(false);
  }, []);

  const beginCheckout = useCallback(() => {
    if (cartUnits(session.cart) === 0) {
      setNotice("Your cart is empty — pick something up first.");
      return;
    }
    const receipt = buildReceipt(session.cart);
    setCartOpen(false);
    setCheckout({ stage: "scan", scanned: 0, total: receipt.units, receipt });
    if (view === "store") {
      const started = storeRef.current?.beginCheckout() ?? false;
      if (!started) {
        setCheckout({ stage: "review", scanned: receipt.units, total: receipt.units, receipt });
      }
    }
  }, [session.cart, view]);

  const skipCheckout = useCallback(() => {
    if (view === "store" && storeRef.current) {
      storeRef.current.skipCheckout();
      return;
    }
    setCheckout((current) =>
      current ? { ...current, stage: "review", scanned: current.total } : current,
    );
  }, [view]);

  const cancelCheckout = useCallback(() => {
    storeRef.current?.cancelCheckout();
    setCheckout(null);
    setNotice("Checkout cancelled — your cart is untouched.");
  }, []);

  const confirmCheckout = useCallback(() => {
    setCheckout((current) => {
      if (!current) return current;
      dispatch({ type: "complete", receipt: current.receipt });
      return { ...current, stage: "complete" };
    });
  }, []);

  const closeCheckout = useCallback(() => {
    storeRef.current?.cancelCheckout();
    setCheckout(null);
  }, []);

  const newSession = useCallback(() => {
    dispatch({ type: "clearSession" });
    setCheckout(null);
    setView("title");
    setNotice("New session started — cart and list cleared.");
  }, []);

  const clearSession = useCallback(() => {
    dispatch({ type: "clearSession" });
    setSettingsOpen(false);
    setNotice("Session cleared.");
  }, []);

  const updateSettings = useCallback((patch: Partial<GameSettings>) => {
    setSettings((current) => ({ ...current, ...patch }));
  }, []);

  return (
    <div className="min-h-screen bg-[#f4f3ee]">
      {view === "title" ? (
        <TitleScreen
          cartUnits={units}
          cartCents={subtotal}
          hasList={Boolean(session.list && session.list.length > 0)}
          lastReceipt={session.receipt}
          onStart={startShopping}
          onBrowse={() => setView("catalog")}
          onChooseList={() => setListPickerOpen(true)}
          onViewReceipt={() => {
            const receipt = session.receipt;
            if (!receipt) return;
            setCheckout({
              stage: "complete",
              scanned: receipt.units,
              total: receipt.units,
              receipt,
            });
          }}
        />
      ) : null}

      {view === "store" ? (
        <StoreView
          ref={storeRef}
          session={session}
          settings={settings}
          enabled={!overlayOpen}
          listLabel={listLabel}
          onAdd={addProduct}
          onOpenCart={() => setCartOpen(true)}
          onOpenList={() => {
            if (session.list && session.list.length > 0) setListViewOpen(true);
            else setListPickerOpen(true);
          }}
          onBrowse={() => setView("catalog")}
          onOpenSettings={() => setSettingsOpen(true)}
          onExit={() => setView("title")}
          onCheckoutRequest={beginCheckout}
          onScanProgress={(scanned, total) =>
            setCheckout((current) => (current ? { ...current, scanned, total } : current))
          }
          onScanComplete={() =>
            setCheckout((current) =>
              current ? { ...current, scanned: current.total, stage: "review" } : current,
            )
          }
          onNotice={(message) => setNotice(message)}
        />
      ) : null}

      {view === "catalog" ? (
        <CatalogView
          cart={session.cart}
          listLabel={listLabel}
          onAdd={addProduct}
          onSetQty={setQty}
          onOpenCart={() => setCartOpen(true)}
          onEnterStore={() => setView("store")}
          onOpenList={() => {
            if (session.list && session.list.length > 0) setListViewOpen(true);
            else setListPickerOpen(true);
          }}
          onCheckout={beginCheckout}
          onOpenSettings={() => setSettingsOpen(true)}
          onExit={() => setView("title")}
        />
      ) : null}

      {tutorialOpen ? (
        <Tutorial
          onClose={closeTutorial}
          onBrowse={() => {
            closeTutorial();
            setView("catalog");
          }}
        />
      ) : null}

      {cartOpen ? (
        <CartPanel
          cart={session.cart}
          locked={Boolean(checkout)}
          onClose={() => setCartOpen(false)}
          onSetQty={setQty}
          onCheckout={beginCheckout}
          onClear={() => {
            dispatch({ type: "clearCart" });
            setNotice("Cart emptied — shelf stock restored.");
          }}
          onBrowse={() => {
            setCartOpen(false);
            setView("catalog");
          }}
        />
      ) : null}

      {listViewOpen && session.list ? (
        <ListViewer
          list={session.list}
          cart={session.cart}
          onClose={() => setListViewOpen(false)}
          onEdit={() => {
            setListViewOpen(false);
            setListPickerOpen(true);
          }}
          onRemove={() => {
            dispatch({ type: "setList", list: null });
            setListViewOpen(false);
            setNotice("Practice list removed.");
          }}
        />
      ) : null}

      {listPickerOpen ? (
        <ListPicker
          list={session.list}
          onClose={() => setListPickerOpen(false)}
          onApply={applyList}
        />
      ) : null}

      {settingsOpen ? (
        <SettingsPanel
          settings={settings}
          onChange={updateSettings}
          onClose={() => setSettingsOpen(false)}
          onOpenList={() => {
            setSettingsOpen(false);
            setListPickerOpen(true);
          }}
          onClearSession={clearSession}
          onLeave={() => {
            setSettingsOpen(false);
            setView("title");
          }}
        />
      ) : null}

      {checkout ? (
        <CheckoutSheet
          stage={checkout.stage}
          mode={view === "store" ? "store" : "catalog"}
          scanned={checkout.scanned}
          total={checkout.total}
          receipt={checkout.receipt}
          onSkip={skipCheckout}
          onCancel={cancelCheckout}
          onConfirm={confirmCheckout}
          onClose={closeCheckout}
          onNewSession={newSession}
        />
      ) : null}

      {notice ? (
        <div className="pointer-events-none fixed inset-x-0 bottom-4 z-[60] flex justify-center px-4">
          <p className="rounded-full bg-[#14150f] px-4 py-2 text-[12.5px] font-medium text-[#f7f7f2] shadow-xl">
            {notice}
          </p>
        </div>
      ) : null}
    </div>
  );
}
