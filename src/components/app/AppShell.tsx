import { Link, useRouterState } from "@tanstack/react-router";
import { CalendarDays, House, Refrigerator, ScanLine, Sparkles } from "lucide-react";
import type { ReactNode } from "react";

import { cn } from "@/lib/utils";

const NAV = [
  { to: "/", label: "Home", icon: House },
  { to: "/plan", label: "Meal plan", icon: CalendarDays },
  { to: "/scan", label: "Scan", icon: ScanLine, primary: true },
  { to: "/kitchen", label: "Kitchen", icon: Refrigerator },
  { to: "/assistant", label: "Assistant", icon: Sparkles },
] as const;

export function BottomNav() {
  const pathname = useRouterState({ select: (state) => state.location.pathname });

  return (
    <nav
      aria-label="Main"
      className="fixed inset-x-0 bottom-0 z-40 border-t border-border bg-white/95 shadow-nav backdrop-blur"
    >
      <ul className="mx-auto flex max-w-[42rem] items-stretch justify-between px-2 pb-[max(0.5rem,env(safe-area-inset-bottom))] pt-1.5">
        {NAV.map((item) => {
          const active =
            item.to === "/"
              ? pathname === "/"
              : pathname === item.to || pathname.startsWith(`${item.to}/`);
          const Icon = item.icon;
          if ("primary" in item && item.primary) {
            return (
              <li key={item.to} className="flex flex-1 justify-center">
                <Link
                  to={item.to}
                  aria-current={active ? "page" : undefined}
                  className="-mt-6 flex w-16 flex-col items-center gap-1"
                >
                  <span
                    className={cn(
                      "flex size-14 items-center justify-center rounded-full border-4 border-white bg-brand-500 text-white shadow-lift transition-colors",
                      active && "bg-brand-600",
                    )}
                  >
                    <Icon className="size-6" aria-hidden="true" />
                  </span>
                  <span className="text-[11px] font-bold text-ink">{item.label}</span>
                </Link>
              </li>
            );
          }
          return (
            <li key={item.to} className="flex-1">
              <Link
                to={item.to}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "flex min-h-14 flex-col items-center justify-center gap-1 rounded-xl px-1 py-1.5 text-[11px] font-semibold transition-colors",
                  active ? "text-brand-700" : "text-ink-soft hover:text-ink",
                )}
              >
                <Icon className={cn("size-5", active && "stroke-[2.4]")} aria-hidden="true" />
                <span>{item.label}</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

export function AppShell({ children, nav = true }: { children: ReactNode; nav?: boolean }) {
  return (
    <div className="min-h-dvh bg-white">
      {children}
      {nav && <BottomNav />}
    </div>
  );
}

export function BrandMark({ className }: { className?: string }) {
  return (
    <img
      src="/brand/caloryn-logo.jpg"
      alt="Caloryn"
      className={cn("object-contain mix-blend-multiply", className)}
    />
  );
}
