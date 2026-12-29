// Classroom presentation built only from real, anonymous totals.
import { ChevronLeft, ChevronRight, X } from "lucide-react";
import { useEffect, useState, type ReactNode } from "react";
import { usePrefs } from "./prefs";
import type { DemoStats } from "./shared";

export function Bars({ rows }: { rows: [label: string, value: number, color: string][] }) {
  const max = Math.max(1, ...rows.map((r) => r[1]));
  return (
    <ul className="flex w-full flex-col gap-3">
      {rows.map(([label, value, color]) => (
        <li key={label}>
          <div className="flex justify-between gap-3 font-bold">
            <span>{label}</span>
            <span>{value}</span>
          </div>
          <div className="pr-solid h-4 overflow-hidden rounded-full">
            <div
              className="h-full rounded-full transition-[width] duration-1000"
              style={{ width: `${(value / max) * 100}%`, background: color }}
            />
          </div>
        </li>
      ))}
    </ul>
  );
}

const list = (items: string[]) => (
  <ul className="list-disc space-y-3 pl-7">
    {items.map((item) => (
      <li key={item}>{item}</li>
    ))}
  </ul>
);

export function slidesFor(stats: DemoStats): { title: string; body: ReactNode }[] {
  return [
    {
      title: "What was shared",
      body: (
        <Bars
          rows={[
            ["Authorized sample files imported", stats.imported, "#7c3aed"],
            ["Appeared in the game", stats.appeared, "#06b6d4"],
            ["Approved for play", stats.approved, "#22c55e"],
            ["Skipped during review", stats.skipped, "#facc15"],
            ["Excluded from gameplay (kept with permission)", stats.excluded, "#ec4899"],
          ]}
        />
      ),
    },
    {
      title: "Seen in the game ≠ accessed",
      body: (
        <>
          <Bars
            rows={[
              ["Files other players saw", stats.appeared, "#06b6d4"],
              ["Files the administrator could view", stats.imported, "#ec4899"],
            ]}
          />
          <p>
            What appears on screen is only part of what an app can reach. Here you were told. Many
            apps bury it.
          </p>
        </>
      ),
    },
    {
      title: "Read permission notices",
      body: list([
        "Ask what is collected, who receives it, how long it is kept and how to delete it.",
        "Prefer picking individual files over granting access to your whole gallery.",
        "Refuse permissions that the feature doesn't need.",
      ]),
    },
    {
      title: "The risk of malicious APKs",
      body: list([
        "An app installed from a link or file skips the store's checks.",
        "A fake game can ask for storage, contacts, SMS or accessibility access, then copy data silently.",
        "Install from official stores, check the publisher, and keep “Install unknown apps” turned off.",
      ]),
    },
    {
      title: "Revoke permissions",
      body: list([
        "Android: Settings → Apps → choose the app → Permissions.",
        "iPhone: Settings → Privacy & Security → Photos (and each other category).",
        "Browser: the padlock or site settings next to the address.",
        "Uninstall apps you no longer use, and ask the service to delete your data.",
      ]),
    },
    {
      title: "Protect private media",
      body: list([
        "Never upload intimate, confidential or identifying files to a game.",
        "Remove location data before sharing photos and videos.",
        "Assume anything you send can be copied, even if you delete it later.",
        "Use a screen lock, a private or locked folder, and two-step sign-in on cloud backups.",
      ]),
    },
  ];
}

export function Presentation({ stats, onClose }: { stats: DemoStats; onClose: () => void }) {
  const prefs = usePrefs();
  const slides = slidesFor(stats);
  const [index, setIndex] = useState(0);
  const move = (step: number) =>
    setIndex((i) => Math.max(0, Math.min(slides.length - 1, i + step)));
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (e.key === "ArrowRight" || e.key === " ") move(1);
      if (e.key === "ArrowLeft") move(-1);
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  });
  const slide = slides[index]!;
  return (
    <div
      className="pr fixed inset-0 z-50 flex flex-col overflow-auto p-6 sm:p-12"
      data-theme={prefs.theme}
      data-reduced={prefs.reducedMotion}
      role="dialog"
      aria-modal="true"
      aria-label="Educational presentation"
    >
      <button className="pr-btn self-end" onClick={onClose} autoFocus>
        <X className="size-5" aria-hidden /> Close
      </button>
      <div
        key={index}
        className="pr-enter m-auto flex w-full max-w-4xl flex-col gap-8 py-6 text-xl sm:text-2xl"
      >
        <h2 className="pr-title text-4xl font-black sm:text-6xl">{slide.title}</h2>
        {slide.body}
      </div>
      <div className="flex items-center justify-center gap-4">
        <button className="pr-btn" onClick={() => move(-1)} disabled={index === 0}>
          <ChevronLeft className="size-5" aria-hidden /> Previous
        </button>
        <span aria-live="polite">
          {index + 1} / {slides.length}
        </span>
        <button
          className="pr-btn pr-btn-primary"
          onClick={() => move(1)}
          disabled={index === slides.length - 1}
        >
          Next <ChevronRight className="size-5" aria-hidden />
        </button>
      </div>
    </div>
  );
}
