import { BellRing, CalendarDays, type LucideIcon } from "lucide-react";

import { Card, InfoNote, SectionHeading } from "@/components/app/ui";
import { useNotificationPrefs } from "@/components/settings/useNotificationPrefs";
import { cn } from "@/lib/utils";

function ToggleRow({
  icon: Icon,
  label,
  description,
  checked,
  onChange,
}: {
  icon: LucideIcon;
  label: string;
  description: string;
  checked: boolean;
  onChange: (value: boolean) => void;
}) {
  return (
    <div className="flex items-start gap-3 py-3">
      <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-surface text-ink-soft">
        <Icon className="size-5" aria-hidden="true" />
      </div>
      <div className="min-w-0 flex-1">
        <p className="text-sm font-bold text-ink">{label}</p>
        <p className="mt-0.5 text-xs leading-relaxed text-ink-soft">{description}</p>
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        aria-label={label}
        onClick={() => onChange(!checked)}
        className="flex min-h-11 w-14 shrink-0 items-center justify-end"
      >
        <span
          className={cn(
            "relative block h-7 w-12 rounded-full border transition-colors",
            checked ? "border-brand-500 bg-brand-500" : "border-border bg-surface",
          )}
        >
          <span
            className={cn(
              "absolute top-0.5 size-5 rounded-full bg-white shadow-sm transition-all",
              checked ? "left-6" : "left-0.5",
            )}
          />
        </span>
      </button>
    </div>
  );
}

export function NotificationPreferencesSection() {
  const { prefs, setPref } = useNotificationPrefs();

  return (
    <section className="mt-6">
      <SectionHeading title="Notifications" hint="Your choice for this device" />
      <Card className="px-4 py-1">
        <ToggleRow
          icon={BellRing}
          label="Expiry reminders"
          description="A nudge when something in your kitchen is close to its best-before date."
          checked={prefs.expiryReminders}
          onChange={(value) => setPref("expiryReminders", value)}
        />
        <div className="border-t border-border" />
        <ToggleRow
          icon={CalendarDays}
          label="Plan nudges"
          description="A gentle reminder about meals you have planned for today."
          checked={prefs.planNudges}
          onChange={(value) => setPref("planNudges", value)}
        />
      </Card>
      <div className="mt-2.5">
        <InfoNote>
          These switches are stored in this browser only — they are not part of your account and do
          not sync to other devices. Clearing your browser data resets them.
        </InfoNote>
      </div>
    </section>
  );
}
