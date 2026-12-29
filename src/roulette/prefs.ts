// Device-only preferences (never sent to the server) and synthesized sound.
import { useSyncExternalStore } from "react";

export type Prefs = {
  theme: "dark" | "light";
  effects: boolean;
  music: number;
  reducedMotion: boolean;
  notifications: boolean;
  lastRoom: string;
};

const DEFAULTS: Prefs = {
  theme: "dark",
  effects: true,
  music: 0,
  reducedMotion: false,
  notifications: false,
  lastRoom: "",
};
const KEY = "privacy-roulette-prefs";
const listeners = new Set<() => void>();
let cache: Prefs | undefined;

function read(): Prefs {
  if (cache) return cache;
  try {
    cache = { ...DEFAULTS, ...JSON.parse(localStorage.getItem(KEY) ?? "{}") };
  } catch {
    cache = DEFAULTS;
  }
  return cache!;
}

export function setPrefs(change: Partial<Prefs>) {
  cache = { ...read(), ...change };
  try {
    localStorage.setItem(KEY, JSON.stringify(cache));
  } catch {
    // Private browsing: keep the preference for this visit only.
  }
  listeners.forEach((listener) => listener());
  syncMusic();
}

export function usePrefs() {
  return useSyncExternalStore(
    (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    read,
    () => DEFAULTS,
  );
}

let audio: AudioContext | undefined;
function tone(frequency: number, start: number, length: number, volume: number) {
  audio ??= new AudioContext();
  const oscillator = audio.createOscillator();
  const gain = audio.createGain();
  const at = audio.currentTime + start;
  oscillator.type = "triangle";
  oscillator.frequency.value = frequency;
  gain.gain.setValueAtTime(volume, at);
  gain.gain.exponentialRampToValueAtTime(0.001, at + length);
  oscillator.connect(gain).connect(audio.destination);
  oscillator.start(at);
  oscillator.stop(at + length);
}

const SOUNDS = {
  tap: [520],
  start: [392, 523, 659],
  right: [523, 659, 784, 1047],
  wrong: [220, 165],
  win: [523, 523, 659, 784, 1047],
};

export function play(name: keyof typeof SOUNDS) {
  if (!read().effects || typeof AudioContext === "undefined") return;
  SOUNDS[name].forEach((frequency, i) => tone(frequency, i * 0.1, 0.18, 0.12));
}

let musicTimer: ReturnType<typeof setInterval> | undefined;
let step = 0;
/** A quiet generated loop; browsers only let it sound after the first tap. */
export function syncMusic() {
  const on = read().music > 0 && typeof AudioContext !== "undefined";
  if (!on) {
    clearInterval(musicTimer);
    musicTimer = undefined;
    return;
  }
  musicTimer ??= setInterval(() => {
    const notes = [262, 330, 392, 330, 294, 370, 440, 370];
    tone(notes[step++ % notes.length]!, 0, 0.35, (read().music / 100) * 0.08);
  }, 420);
}
