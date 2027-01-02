export type GameSettings = {
  sensitivity: number;
  muted: boolean;
  reduceMotion: boolean;
  tutorialSeen: boolean;
};

const STORAGE_KEY = "lss.settings.v1";

export const defaultSettings: GameSettings = {
  sensitivity: 1,
  muted: false,
  reduceMotion: false,
  tutorialSeen: false,
};

export function loadSettings(): GameSettings {
  if (typeof window === "undefined") return defaultSettings;
  const prefersReduced =
    typeof window.matchMedia === "function" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    const parsed = raw ? (JSON.parse(raw) as Partial<GameSettings>) : {};
    return {
      sensitivity:
        typeof parsed.sensitivity === "number" ? Math.min(2, Math.max(0.4, parsed.sensitivity)) : 1,
      muted: Boolean(parsed.muted),
      reduceMotion: prefersReduced || Boolean(parsed.reduceMotion),
      tutorialSeen: Boolean(parsed.tutorialSeen),
    };
  } catch {
    return { ...defaultSettings, reduceMotion: prefersReduced };
  }
}

export function saveSettings(settings: GameSettings): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
  } catch {
    // Settings stay in memory when storage is unavailable.
  }
}
