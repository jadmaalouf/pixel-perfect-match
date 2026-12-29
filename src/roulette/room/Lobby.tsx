import { Copy, Crown, Settings2, Share2, UserX, Wifi, WifiOff } from "lucide-react";
import QRCode from "qrcode";
import { useEffect, useState } from "react";
import { act, api } from "../client";
import { RoomSettingsFields } from "../RoomSettingsFields";
import type { PlayerView, RoomState } from "../shared";
import { Avatar, Card, Confirm, Modal } from "../ui";

export function Invite({ code }: { code: string }) {
  const [link, setLink] = useState("");
  const [qr, setQr] = useState("");
  useEffect(() => {
    const url = `${window.location.origin}/join?code=${code}`;
    setLink(url);
    QRCode.toDataURL(url, { margin: 1, width: 360 }).then(setQr);
  }, [code]);
  return (
    <div className="flex flex-wrap items-center justify-center gap-5 text-center">
      {qr && <img src={qr} alt={`QR code to join room ${code}`} className="size-40 rounded-2xl" />}
      <div className="flex flex-col items-center gap-2">
        <span className="pr-soft text-sm">Room code</span>
        <span className="pr-title text-5xl font-black tracking-widest">{code}</span>
        <div className="flex gap-2">
          <button
            className="pr-btn"
            onClick={() => act(() => navigator.clipboard.writeText(link), "Invitation link copied")}
          >
            <Copy className="size-4" aria-hidden /> Copy link
          </button>
          {typeof navigator !== "undefined" && "share" in navigator && (
            <button
              className="pr-btn"
              onClick={() =>
                navigator.share({ title: "Join my game", url: link }).catch(() => undefined)
              }
            >
              <Share2 className="size-4" aria-hidden /> Share
            </button>
          )}
        </div>
        <a href={link} className="pr-soft max-w-56 break-all text-xs underline">
          {link}
        </a>
      </div>
    </div>
  );
}

export function Lobby({
  state,
  refresh,
  onMedia,
}: {
  state: RoomState;
  refresh: () => unknown;
  onMedia: () => void;
}) {
  const { room, me, players } = state;
  const [settings, setSettings] = useState<RoomState["room"]["settings"] | null>(null);
  const [kick, setKick] = useState<PlayerView | null>(null);
  const [ending, setEnding] = useState(false);
  const ready = players.filter((p) => p.ready).length;
  const host = players.find((p) => p.isHost);
  const call = (path: string, body: unknown) =>
    act(async () => {
      await api(`rooms/${room.code}/${path}`, body);
      await refresh();
    });

  return (
    <>
      <Card>
        <Invite code={room.code} />
      </Card>

      <Card className="flex flex-col gap-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-lg font-extrabold">
            {players.filter((p) => p.connected).length} connected · {ready}/{players.length} ready
          </h2>
          <span className="pr-soft text-sm">Host: {host?.name ?? "—"}</span>
        </div>
        <ul className="grid gap-2 sm:grid-cols-2">
          {players.map((p) => (
            <li key={p.id} className="pr-solid pr-pop flex items-center gap-3 rounded-2xl p-3">
              <Avatar avatar={p.avatar} color={p.color} />
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-1 truncate font-bold">
                  {p.name}
                  {p.id === me.id && " (you)"}
                  {p.isHost && <Crown className="size-4 text-[#facc15]" aria-label="Host" />}
                </div>
                <div className="pr-soft flex items-center gap-1 text-sm">
                  {p.connected ? (
                    <Wifi className="size-3" aria-hidden />
                  ) : (
                    <WifiOff className="size-3" aria-hidden />
                  )}
                  {p.connected ? "Online" : "Offline"} · {p.ready ? "✅ Ready" : "⏳ Not ready"}
                </div>
              </div>
              {me.isHost && p.id !== me.id && (
                <button
                  className="pr-btn !px-3"
                  aria-label={`Remove ${p.name}`}
                  onClick={() => setKick(p)}
                >
                  <UserX className="size-4" />
                </button>
              )}
            </li>
          ))}
        </ul>
        <div className="flex flex-wrap gap-2">
          <button className="pr-btn" onClick={onMedia}>
            Import and review my media
          </button>
          <button
            className={`pr-btn ${me.ready ? "" : "pr-btn-primary"}`}
            onClick={() => call("ready", { ready: !me.ready })}
          >
            {me.ready ? "I'm not ready" : "I confirm: I'm ready"}
          </button>
        </div>
      </Card>

      <Card className="flex flex-col gap-3">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-lg font-extrabold">Game settings</h2>
          {me.isHost && (
            <button className="pr-btn" onClick={() => setSettings(room.settings)}>
              <Settings2 className="size-4" aria-hidden /> Edit
            </button>
          )}
        </div>
        <p className="pr-soft">
          {room.settings.rounds} rounds · {room.settings.guessSeconds}s to guess · photos{" "}
          {room.settings.photoSeconds}s · clips {room.settings.videoSeconds}s ·{" "}
          {room.settings.mediaMode} · up to {room.settings.maxPlayers} players ·{" "}
          {room.settings.correctPoints} pts + {room.settings.speedBonus} speed
          {room.settings.bonusRounds ? " · bonus rounds" : ""}
        </p>
        {me.isHost ? (
          <>
            <button
              className="pr-btn pr-btn-gold text-lg"
              disabled={ready < 2}
              onClick={() => call("start", {})}
            >
              Start Game
            </button>
            {ready < 2 && <p className="pr-soft text-sm">At least 2 players need to be ready.</p>}
            <button className="pr-btn pr-btn-danger" onClick={() => setEnding(true)}>
              End demonstration and delete all media
            </button>
          </>
        ) : (
          <p className="pr-soft">Waiting for the host to start the game.</p>
        )}
      </Card>

      {settings && (
        <Modal open onClose={() => setSettings(null)} title="Game settings">
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              if (await call("host", { action: "settings", settings })) setSettings(null);
            }}
          >
            <RoomSettingsFields value={settings} onChange={setSettings} />
            <button className="pr-btn pr-btn-primary mt-4 w-full">Save settings</button>
          </form>
        </Modal>
      )}
      {kick && (
        <Confirm
          title={`Remove ${kick.name}?`}
          message="They won't be able to rejoin, and their media is deleted."
          confirm="Remove player"
          onClose={() => setKick(null)}
          onConfirm={() => call("host", { action: "kick", participantId: kick.id })}
        />
      )}
      {ending && (
        <Confirm
          title="End the demonstration?"
          message="The room closes and every player's media is permanently deleted."
          confirm="End and delete"
          onClose={() => setEnding(false)}
          onConfirm={() => call("host", { action: "endDemonstration" })}
        />
      )}
    </>
  );
}
