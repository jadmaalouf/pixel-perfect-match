import { InfoNote } from "@/components/app/ui";
import { dayNumber, formatDay, parseDate } from "@/lib/date";
import { cn } from "@/lib/utils";

const WEEKDAY_LABELS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

/** Compact 7-column, Monday-first month grid with per-day meal counts. */
export function MonthGrid({
  days,
  monthIndex,
  today,
  countFor,
  onSelectDay,
}: {
  days: string[];
  monthIndex: number;
  today: string;
  countFor: (date: string) => number;
  onSelectDay: (date: string) => void;
}) {
  return (
    <div>
      <div className="grid grid-cols-7 gap-1">
        {WEEKDAY_LABELS.map((label) => (
          <div
            key={label}
            className="pb-1 text-center text-[10px] font-bold uppercase tracking-wide text-ink-soft"
          >
            {label}
          </div>
        ))}
        {days.map((date) => {
          const count = countFor(date);
          const inMonth = parseDate(date).getMonth() === monthIndex;
          const isToday = date === today;
          return (
            <button
              key={date}
              type="button"
              onClick={() => onSelectDay(date)}
              aria-label={`${formatDay(date)}: ${count} meal${count === 1 ? "" : "s"}`}
              className={cn(
                "flex min-h-14 flex-col items-center justify-center rounded-lg border px-0.5 py-1 transition-colors",
                inMonth
                  ? "border-border bg-white text-ink hover:border-brand-300"
                  : "border-transparent bg-surface/60 text-ink-soft",
                isToday && "border-brand-500 bg-brand-50",
              )}
            >
              <span className="text-xs font-bold">{dayNumber(date)}</span>
              {count > 0 ? (
                <span className="mt-0.5 rounded bg-brand-500 px-1 text-[10px] font-bold leading-4 text-white">
                  {count}
                </span>
              ) : (
                <span className="mt-0.5 text-[10px] leading-4 text-ink-soft">—</span>
              )}
            </button>
          );
        })}
      </div>
      <div className="mt-3">
        <InfoNote>Tap any day to open it, then add, move or replace meals there.</InfoNote>
      </div>
    </div>
  );
}
