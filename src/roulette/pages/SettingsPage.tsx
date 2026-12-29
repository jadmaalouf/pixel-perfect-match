import { Link } from "@tanstack/react-router";
import { toast } from "sonner";
import { act, api, useMe } from "../client";
import { play, setPrefs, usePrefs } from "../prefs";
import { ProfileForm } from "../ProfileForm";
import { Card, Screen, Spinner, Toggle } from "../ui";

export function SettingsPage() {
  const me = useMe();
  const prefs = usePrefs();

  const notifications = async (on: boolean) => {
    if (
      on &&
      (!("Notification" in window) || (await Notification.requestPermission()) !== "granted")
    ) {
      toast.error("Notifications are blocked or unsupported on this device.");
      return;
    }
    setPrefs({ notifications: on });
  };

  return (
    <Screen back>
      <h1 className="pr-title text-4xl font-black">Settings</h1>
      <Card className="flex flex-col gap-2">
        <h2 className="text-lg font-extrabold">Sound and display</h2>
        <Toggle
          label="Sound effects"
          checked={prefs.effects}
          onChange={(effects) => {
            setPrefs({ effects });
            if (effects) play("right");
          }}
        />
        <label className="flex min-h-11 items-center justify-between gap-3">
          <span>Music volume</span>
          <input
            type="range"
            min={0}
            max={100}
            value={prefs.music}
            onChange={(e) => setPrefs({ music: Number(e.target.value) })}
          />
        </label>
        <Toggle
          label="Light theme"
          checked={prefs.theme === "light"}
          onChange={(on) => setPrefs({ theme: on ? "light" : "dark" })}
        />
        <Toggle
          label="Reduce motion"
          checked={prefs.reducedMotion}
          onChange={(reducedMotion) => setPrefs({ reducedMotion })}
        />
        <Toggle
          label="Notify me when a game starts"
          checked={prefs.notifications}
          onChange={notifications}
        />
      </Card>

      {me.data ? (
        <ProfileForm key={me.data.user?.id ?? "new"} user={me.data.user} submit="Save profile" />
      ) : (
        <Spinner />
      )}

      <Card className="flex flex-col gap-2">
        <h2 className="text-lg font-extrabold">Privacy and your room</h2>
        <Link to="/privacy" className="pr-btn">
          Privacy information
        </Link>
        <Link to="/demonstration" className="pr-btn">
          Consent information
        </Link>
        {prefs.lastRoom ? (
          <>
            <Link to="/room/$code" params={{ code: prefs.lastRoom }} className="pr-btn">
              Manage shared media in room {prefs.lastRoom}
            </Link>
            <button
              className="pr-btn pr-btn-danger"
              onClick={() =>
                act(async () => {
                  await api(`rooms/${prefs.lastRoom}/leave`, {});
                  setPrefs({ lastRoom: "" });
                }, "You left the room and your media was deleted")
              }
            >
              Leave game {prefs.lastRoom} and delete my media
            </button>
          </>
        ) : (
          <p className="pr-soft">You're not in a room on this device.</p>
        )}
      </Card>
    </Screen>
  );
}
