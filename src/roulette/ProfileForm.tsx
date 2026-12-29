import { useQueryClient } from "@tanstack/react-query";
import { useState, type ReactNode } from "react";
import { act, api, useMe } from "./client";
import { AVATARS, COLORS, type Profile } from "./shared";
import { Card, Spinner } from "./ui";

export function ProfileForm({
  user,
  submit,
  onSaved,
}: {
  user: Profile | null;
  submit: string;
  onSaved?: () => void;
}) {
  const client = useQueryClient();
  const [name, setName] = useState(user?.name ?? "");
  const [avatar, setAvatar] = useState(user?.avatar ?? AVATARS[0]!);
  const [color, setColor] = useState(user?.color ?? COLORS[0]!);

  return (
    <Card>
      <form
        className="flex flex-col gap-4"
        onSubmit={async (event) => {
          event.preventDefault();
          const ok = await act(async () => {
            await api("me", { name, avatar, color });
            await client.invalidateQueries({ queryKey: ["me"] });
          }, "Profile saved");
          if (ok) onSaved?.();
        }}
      >
        <h2 className="text-lg font-extrabold">Your player profile</h2>
        <label className="flex flex-col gap-1">
          <span>Display name (a nickname is enough)</span>
          <input
            className="pr-input"
            value={name}
            maxLength={24}
            required
            onChange={(e) => setName(e.target.value)}
          />
        </label>
        <fieldset>
          <legend className="mb-2">Avatar</legend>
          <div className="flex flex-wrap gap-2">
            {AVATARS.map((item) => (
              <button
                type="button"
                key={item}
                aria-pressed={item === avatar}
                aria-label={`Avatar ${item}`}
                onClick={() => setAvatar(item)}
                className={`size-12 cursor-pointer rounded-full border-2 text-2xl ${item === avatar ? "border-[#facc15]" : "border-transparent"}`}
                style={item === avatar ? { background: color } : undefined}
              >
                {item}
              </button>
            ))}
          </div>
        </fieldset>
        <fieldset>
          <legend className="mb-2">Color</legend>
          <div className="flex flex-wrap gap-2">
            {COLORS.map((item) => (
              <button
                type="button"
                key={item}
                aria-pressed={item === color}
                aria-label={`Color ${item}`}
                onClick={() => setColor(item)}
                className={`size-11 cursor-pointer rounded-full border-4 ${item === color ? "border-white shadow-lg ring-2 ring-[#0f172a]" : "border-transparent"}`}
                style={{ background: item }}
              />
            ))}
          </div>
        </fieldset>
        <button className="pr-btn pr-btn-primary">{submit}</button>
      </form>
    </Card>
  );
}

/** Asks for a profile first, then shows the content. */
export function ProfileGate({ children }: { children: ReactNode }) {
  const me = useMe();
  if (me.isError) return <Card>{me.error.message}</Card>;
  if (!me.data) return <Spinner />;
  if (!me.data.user) return <ProfileForm user={null} submit="Continue" />;
  return <>{children}</>;
}
