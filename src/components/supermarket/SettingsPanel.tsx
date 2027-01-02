import { useState } from "react";
import type { GameSettings } from "@/game/settings";
import { Button, Sheet, Toggle } from "./ui";

export function SettingsPanel({
  settings,
  onChange,
  onClose,
  onOpenList,
  onClearSession,
  onLeave,
}: {
  settings: GameSettings;
  onChange: (patch: Partial<GameSettings>) => void;
  onClose: () => void;
  onOpenList: () => void;
  onClearSession: () => void;
  onLeave: () => void;
}) {
  const [confirmClear, setConfirmClear] = useState(false);

  return (
    <Sheet title="Settings" subtitle="Controls, sound and motion" onClose={onClose}>
      <label className="block py-2">
        <span className="flex items-center justify-between text-sm font-medium text-[#14150f]">
          Look sensitivity
          <span className="text-[12px] font-normal tabular-nums text-[#14150f]/50">
            {settings.sensitivity.toFixed(1)}×
          </span>
        </span>
        <input
          type="range"
          min={0.4}
          max={2}
          step={0.1}
          value={settings.sensitivity}
          onChange={(event) => onChange({ sensitivity: Number(event.target.value) })}
          className="mt-3 w-full accent-[#4f7d31]"
        />
      </label>

      <div className="divide-y divide-[#14150f]/8">
        <Toggle
          label="Mute sound"
          description="Scanner beeps and pickup clicks are synthesised in the browser."
          checked={settings.muted}
          onChange={(muted) => onChange({ muted })}
        />
        <Toggle
          label="Reduce motion"
          description="Shorter pickup and scanning animations, no camera bob."
          checked={settings.reduceMotion}
          onChange={(reduceMotion) => onChange({ reduceMotion })}
        />
      </div>

      <div className="mt-3 space-y-2 border-t border-[#14150f]/10 pt-3">
        <Button variant="secondary" size="sm" className="w-full" onClick={onOpenList}>
          Shopping list
        </Button>
        {confirmClear ? (
          <div className="flex gap-2">
            <Button
              variant="danger"
              size="sm"
              className="flex-1"
              onClick={() => {
                onClearSession();
                setConfirmClear(false);
              }}
            >
              Confirm clear session
            </Button>
            <Button
              variant="secondary"
              size="sm"
              className="flex-1"
              onClick={() => setConfirmClear(false)}
            >
              Keep my cart
            </Button>
          </div>
        ) : (
          <Button
            variant="ghost"
            size="sm"
            className="w-full"
            onClick={() => setConfirmClear(true)}
          >
            Clear cart and list
          </Button>
        )}
        <Button variant="ghost" size="sm" className="w-full" onClick={onLeave}>
          Leave the store
        </Button>
      </div>

      <p className="mt-3 text-[11px] leading-relaxed text-[#14150f]/45">
        Progress is saved in this browser only. No account, order or payment is created.
      </p>
    </Sheet>
  );
}
