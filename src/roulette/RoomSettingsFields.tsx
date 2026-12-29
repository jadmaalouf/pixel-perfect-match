import type { RoomSettings } from "./shared";
import { Toggle } from "./ui";

const NUMBERS = [
  ["maxPlayers", "Maximum players", 2, 50],
  ["rounds", "Number of rounds", 1, 50],
  ["guessSeconds", "Guessing time (seconds)", 5, 90],
  ["photoSeconds", "Photo visible for (seconds)", 3, 90],
  ["videoSeconds", "Maximum video clip (seconds)", 3, 60],
  ["correctPoints", "Points for a correct guess", 10, 1000],
  ["speedBonus", "Maximum speed bonus", 0, 500],
  ["streakBonus", "Bonus per streak step", 0, 200],
] as const;

export function RoomSettingsFields({
  value,
  onChange,
}: {
  value: RoomSettings;
  onChange: (v: RoomSettings) => void;
}) {
  return (
    <div className="flex flex-col gap-3">
      <div className="grid gap-3 sm:grid-cols-2">
        {NUMBERS.map(([key, label, min, max]) => (
          <label key={key} className="flex flex-col gap-1 text-sm">
            <span>{label}</span>
            <input
              className="pr-input"
              type="number"
              min={min}
              max={max}
              required
              value={value[key] || (value[key] === 0 ? 0 : "")}
              onChange={(e) => onChange({ ...value, [key]: e.target.valueAsNumber })}
            />
          </label>
        ))}
        <label className="flex flex-col gap-1 text-sm">
          <span>Media mode</span>
          <select
            className="pr-input"
            value={value.mediaMode}
            onChange={(e) =>
              onChange({ ...value, mediaMode: e.target.value as RoomSettings["mediaMode"] })
            }
          >
            <option value="mixed">Photos and videos</option>
            <option value="photos">Photos only</option>
            <option value="videos">Videos only</option>
          </select>
        </label>
      </div>
      <Toggle
        label="Bonus rounds (every 5th round scores double)"
        checked={value.bonusRounds}
        onChange={(bonusRounds) => onChange({ ...value, bonusRounds })}
      />
      <Toggle
        label="Cybersecurity demonstration mode (show the educational results)"
        checked={value.demonstration}
        onChange={(demonstration) => onChange({ ...value, demonstration })}
      />
      <p className="pr-soft text-sm">
        The administrator's disclosed access and the consent step apply in every room.
      </p>
    </div>
  );
}
