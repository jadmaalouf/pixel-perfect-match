import { useCallback, useEffect, useState } from "react";

/**
 * Device-local notification preferences.
 *
 * These toggles are a UI preference only: they live in this browser's
 * localStorage, are never sent to the server, and do not change the
 * notifications the API generates. The copy in Settings says so plainly.
 */

export interface NotificationPrefs {
  expiryReminders: boolean;
  planNudges: boolean;
}

export const NOTIFICATION_PREFS_KEY = "caloryn.notification-prefs";

const DEFAULTS: NotificationPrefs = { expiryReminders: true, planNudges: true };

function readPrefs(): NotificationPrefs {
  if (typeof window === "undefined") return DEFAULTS;
  try {
    const raw = window.localStorage.getItem(NOTIFICATION_PREFS_KEY);
    if (!raw) return DEFAULTS;
    const parsed = JSON.parse(raw) as Partial<NotificationPrefs>;
    return {
      expiryReminders:
        typeof parsed.expiryReminders === "boolean"
          ? parsed.expiryReminders
          : DEFAULTS.expiryReminders,
      planNudges: typeof parsed.planNudges === "boolean" ? parsed.planNudges : DEFAULTS.planNudges,
    };
  } catch {
    return DEFAULTS;
  }
}

function persistPrefs(prefs: NotificationPrefs) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(NOTIFICATION_PREFS_KEY, JSON.stringify(prefs));
  } catch {
    /* Storage can be blocked or full — the toggle still works for this visit. */
  }
}

export function useNotificationPrefs() {
  const [prefs, setPrefs] = useState<NotificationPrefs>(DEFAULTS);

  /* Read after mount so server rendering never touches localStorage. */
  useEffect(() => {
    setPrefs(readPrefs());
  }, []);

  const setPref = useCallback((key: keyof NotificationPrefs, value: boolean) => {
    setPrefs((current) => {
      const next: NotificationPrefs = { ...current, [key]: value };
      persistPrefs(next);
      return next;
    });
  }, []);

  return { prefs, setPref };
}
