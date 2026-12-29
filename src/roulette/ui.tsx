import * as Dialog from "@radix-ui/react-dialog";
import { Link } from "@tanstack/react-router";
import { ArrowLeft, X } from "lucide-react";
import { useEffect, useMemo, useState, type ReactNode } from "react";
import { Toaster } from "sonner";
import { syncMusic, usePrefs } from "./prefs";
import { BRAND, COLORS } from "./shared";

function useTheme() {
  const prefs = usePrefs();
  return { "data-theme": prefs.theme, "data-reduced": prefs.reducedMotion };
}

export function Screen({
  children,
  wide,
  back,
}: {
  children: ReactNode;
  wide?: boolean;
  back?: boolean;
}) {
  const theme = useTheme();
  useEffect(syncMusic, []);
  return (
    <div className="pr relative min-h-screen overflow-x-hidden" {...theme}>
      <div aria-hidden className="pr-blob -left-40 -top-40 bg-[#7c3aed]" />
      <div aria-hidden className="pr-blob -right-40 top-1/3 bg-[#ec4899]" />
      <div aria-hidden className="pr-blob -bottom-48 left-1/4 bg-[#06b6d4]" />
      <main
        className={`relative mx-auto flex flex-col gap-5 p-4 pb-16 sm:p-6 ${wide ? "max-w-6xl" : "max-w-2xl"}`}
      >
        {back && (
          <nav className="flex items-center justify-between">
            <Link to="/" className="pr-btn">
              <ArrowLeft className="size-4" aria-hidden /> Home
            </Link>
            <span className="font-extrabold">{BRAND.name}</span>
          </nav>
        )}
        {children}
      </main>
      <Toaster position="top-center" richColors />
    </div>
  );
}

export function Card({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <section className={`pr-card pr-enter p-5 ${className}`}>{children}</section>;
}

export function Modal({
  open,
  onClose,
  title,
  children,
  wide,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  children: ReactNode;
  wide?: boolean;
}) {
  const theme = useTheme();
  return (
    <Dialog.Root open={open} onOpenChange={(next) => !next && onClose()}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-40 bg-black/75" />
        <Dialog.Content
          aria-describedby={undefined}
          className={`pr pr-enter fixed left-1/2 top-1/2 z-50 max-h-[92vh] w-[94vw] -translate-x-1/2 -translate-y-1/2 overflow-auto rounded-3xl border p-5 ${wide ? "max-w-4xl" : "max-w-lg"}`}
          style={{ animationName: "none" }}
          {...theme}
        >
          <div className="mb-4 flex items-start justify-between gap-3">
            <Dialog.Title className="text-xl font-extrabold">{title}</Dialog.Title>
            <Dialog.Close className="pr-btn !min-h-11 !px-3" aria-label="Close">
              <X className="size-5" />
            </Dialog.Close>
          </div>
          {children}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

export function Confirm({
  title,
  message,
  confirm,
  onConfirm,
  onClose,
}: {
  title: string;
  message: string;
  confirm: string;
  onConfirm: () => void;
  onClose: () => void;
}) {
  return (
    <Modal open onClose={onClose} title={title}>
      <p className="pr-soft">{message}</p>
      <div className="mt-5 flex flex-wrap justify-end gap-2">
        <button className="pr-btn" onClick={onClose}>
          Cancel
        </button>
        <button
          className="pr-btn pr-btn-danger"
          onClick={() => {
            onClose();
            onConfirm();
          }}
        >
          {confirm}
        </button>
      </div>
    </Modal>
  );
}

export function Avatar({
  avatar,
  color,
  size = 44,
}: {
  avatar: string;
  color: string;
  size?: number;
}) {
  return (
    <span
      aria-hidden
      className="inline-grid shrink-0 place-items-center rounded-full shadow-lg"
      style={{ width: size, height: size, background: color, fontSize: size * 0.55 }}
    >
      {avatar}
    </span>
  );
}

export function Toggle({
  label,
  checked,
  onChange,
}: {
  label: string;
  checked: boolean;
  onChange: (v: boolean) => void;
}) {
  return (
    <label className="flex min-h-11 cursor-pointer items-center justify-between gap-3">
      <span>{label}</span>
      <input
        type="checkbox"
        className="size-6 accent-[#7c3aed]"
        checked={checked}
        onChange={(event) => onChange(event.target.checked)}
      />
    </label>
  );
}

export function Spinner({ label = "Loading" }: { label?: string }) {
  return (
    <div role="status" className="flex flex-col items-center gap-3 py-10">
      <span className="size-10 animate-spin rounded-full border-4 border-[#7c3aed] border-t-[#facc15]" />
      <span className="pr-soft">{label}…</span>
    </div>
  );
}

export function Confetti() {
  const [done, setDone] = useState(false);
  const pieces = useMemo(
    () =>
      Array.from({ length: 90 }, (_, i) => ({
        left: `${Math.random() * 100}%`,
        background: COLORS[i % COLORS.length]!,
        animationDuration: `${2 + Math.random() * 2.5}s`,
        animationDelay: `${Math.random() * 1.2}s`,
        "--dx": `${Math.random() * 200 - 100}px`,
      })),
    [],
  );
  useEffect(() => {
    const timer = setTimeout(() => setDone(true), 6000);
    return () => clearTimeout(timer);
  }, []);
  if (done) return null;
  return (
    <div aria-hidden>
      {pieces.map((style, i) => (
        <span key={i} className="pr-confetti" style={style} />
      ))}
    </div>
  );
}
