import { useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { act, api } from "../client";
import { ProfileGate } from "../ProfileForm";
import { RoomSettingsFields } from "../RoomSettingsFields";
import { DEFAULT_SETTINGS } from "../shared";
import { Card, Screen } from "../ui";

export function Create() {
  const navigate = useNavigate();
  const [name, setName] = useState("");
  const [settings, setSettings] = useState(DEFAULT_SETTINGS);
  const [busy, setBusy] = useState(false);

  return (
    <Screen back>
      <h1 className="pr-title text-4xl font-black">Create a game</h1>
      <ProfileGate>
        <Card>
          <form
            className="flex flex-col gap-4"
            onSubmit={async (e) => {
              e.preventDefault();
              setBusy(true);
              await act(async () => {
                const { code } = await api<{ code: string }>("rooms", { name, settings });
                await navigate({ to: "/room/$code", params: { code } });
              });
              setBusy(false);
            }}
          >
            <label className="flex flex-col gap-1">
              <span>Room name</span>
              <input
                className="pr-input"
                required
                maxLength={40}
                value={name}
                onChange={(e) => setName(e.target.value)}
              />
            </label>
            <RoomSettingsFields value={settings} onChange={setSettings} />
            <button className="pr-btn pr-btn-primary text-lg" disabled={busy}>
              Create room
            </button>
          </form>
        </Card>
      </ProfileGate>
    </Screen>
  );
}
