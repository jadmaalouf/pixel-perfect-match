import { Link } from "@tanstack/react-router";
import {
  BookOpen,
  DoorOpen,
  PlusCircle,
  Settings,
  ShieldCheck,
  ShieldQuestion,
} from "lucide-react";
import { useEffect, useState } from "react";
import { useMe } from "../client";
import { usePrefs } from "../prefs";
import { BRAND } from "../shared";
import { Screen, Spinner } from "../ui";

export function Logo({ size = 96 }: { size?: number }) {
  return (
    <img src="/roulette-icon.svg" alt="" width={size} height={size} className="pr-pop mx-auto" />
  );
}

let splashShown = false;

/** A short entrance on the first visit; it never blocks for more than a second. */
function useSplash() {
  const [splash, setSplash] = useState(!splashShown);
  useEffect(() => {
    const timer = setTimeout(() => {
      splashShown = true;
      setSplash(false);
    }, 1000);
    return () => clearTimeout(timer);
  }, []);
  return splash;
}

const MENU = [
  {
    to: "/create",
    label: "Create Game",
    icon: PlusCircle,
    style: "pr-btn-primary !text-xl !min-h-16",
  },
  { to: "/join", label: "Join Game", icon: DoorOpen, style: "pr-btn-pink !text-xl !min-h-16" },
  { to: "/how-to-play", label: "How to Play", icon: BookOpen, style: "" },
  { to: "/demonstration", label: "Cybersecurity Demonstration", icon: ShieldCheck, style: "" },
  { to: "/settings", label: "Settings", icon: Settings, style: "" },
  { to: "/privacy", label: "Privacy Information", icon: ShieldQuestion, style: "" },
] as const;

export function Home() {
  const splash = useSplash();
  const me = useMe();
  const { lastRoom } = usePrefs();

  if (splash) {
    return (
      <Screen>
        <div className="flex min-h-[80vh] flex-col items-center justify-center gap-4 text-center">
          <Logo size={140} />
          <h1 className="pr-title pr-enter text-5xl font-black">{BRAND.name}</h1>
          <Spinner />
        </div>
      </Screen>
    );
  }

  return (
    <Screen>
      <header className="pr-enter flex flex-col items-center gap-3 pt-6 text-center">
        <Logo />
        <h1 className="pr-title text-5xl font-black leading-tight sm:text-6xl">{BRAND.name}</h1>
        <p className="pr-soft text-lg">{BRAND.tagline}</p>
        {me.data?.user && (
          <p>
            Playing as <strong>{me.data.user.name}</strong> {me.data.user.avatar}
          </p>
        )}
      </header>
      <nav className="pr-enter flex flex-col gap-3" aria-label="Main menu">
        {lastRoom && (
          <Link to="/room/$code" params={{ code: lastRoom }} className="pr-btn pr-btn-gold">
            Back to room {lastRoom}
          </Link>
        )}
        {MENU.map(({ to, label, icon: Icon, style }) => (
          <Link key={to} to={to} className={`pr-btn ${style}`}>
            <Icon className="size-5" aria-hidden /> {label}
          </Link>
        ))}
      </nav>
      <p className="pr-soft text-center text-sm">
        Educational demonstration: a cybersecurity administrator, who doesn't play, can view the
        sample media you choose to import.
      </p>
    </Screen>
  );
}
