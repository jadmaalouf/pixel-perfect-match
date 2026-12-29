import { useQueryClient } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { act, api, ApiError, useRoom } from "../client";
import { MediaManager } from "../media/MediaManager";
import { setPrefs, usePrefs } from "../prefs";
import { BRAND } from "../shared";
import { Card, Spinner } from "../ui";
import { Consent } from "./Consent";
import { Game } from "./Game";
import { Lobby } from "./Lobby";
import { PrivacyPanel } from "./PrivacyPanel";
import { Results } from "./Results";

type Tab = "lobby" | "media" | "privacy";

export function RoomPage({ code }: { code: string }) {
  const room = useRoom(code);
  const client = useQueryClient();
  const [tab, setTab] = useState<Tab>("lobby");
  const prefs = usePrefs();
  const state = room.data;
  const gameId = state?.game?.id;

  useEffect(() => setPrefs({ lastRoom: code }), [code]);
  useEffect(() => {
    if (!gameId) return;
    setTab("lobby");
    if (
      prefs.notifications &&
      document.hidden &&
      "Notification" in window &&
      Notification.permission === "granted"
    ) {
      new Notification(BRAND.name, { body: "The game is starting!" });
    }
    // Notify once per new game.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [gameId]);

  const error = room.error instanceof ApiError ? room.error : null;
  const gone = error?.status === 410 || error?.status === 404;
  useEffect(() => {
    if (gone) setPrefs({ lastRoom: "" });
  }, [gone]);
  if (error && [401, 403, 404, 410].includes(error.status)) {
    return (
      <Card className="flex flex-col gap-3 text-center">
        <p role="alert" className="text-lg font-bold">
          {error.message}
        </p>
        {error.status === 403 || error.status === 401 ? (
          <Link to="/join" search={{ code }} className="pr-btn pr-btn-primary">
            Join room {code}
          </Link>
        ) : (
          <Link to="/" className="pr-btn pr-btn-primary">
            Back to home
          </Link>
        )}
      </Card>
    );
  }
  if (!state) {
    return error ? (
      <Card>
        <p role="alert">{error.message} Retrying…</p>
      </Card>
    ) : (
      <Spinner label="Joining the room" />
    );
  }

  const banner = room.isError && (
    <p role="alert" className="rounded-2xl bg-[#be123c] p-3 text-center font-bold text-white">
      Connection lost. Reconnecting…
    </p>
  );

  if (!state.me.consented) {
    return (
      <>
        {banner}
        <Consent code={code} retentionHours={state.room.retentionHours} onDone={room.refresh} />
      </>
    );
  }

  const playing =
    state.game && state.game.phase !== "finished" && state.game.playerIds.includes(state.me.id);
  const finished = state.game?.phase === "finished" && state.game.playerIds.includes(state.me.id);
  const tabs: [Tab, string][] = [
    ["lobby", finished ? "Results" : playing ? "Game" : "Lobby"],
    ["media", "My media"],
    ["privacy", "Privacy"],
  ];

  return (
    <>
      <header className="flex flex-wrap items-center justify-between gap-2">
        <h1 className="pr-title text-2xl font-black">{state.room.name}</h1>
        <span className="rounded-full bg-[#facc15] px-3 py-1 text-sm font-bold text-black">
          Demonstration · {code}
        </span>
      </header>
      {banner}
      <nav className="flex gap-2" aria-label="Room sections">
        {tabs.map(([id, label]) => (
          <button
            key={id}
            aria-current={tab === id ? "page" : undefined}
            className={`pr-btn flex-1 ${tab === id ? "pr-btn-primary" : ""}`}
            onClick={() => setTab(id)}
          >
            {label}
          </button>
        ))}
      </nav>

      {tab === "media" && (
        <MediaManager
          code={code}
          onDone={async () => {
            await act(async () => {
              await client.invalidateQueries({ queryKey: ["media", code] });
              await api(`rooms/${code}/ready`, { ready: false });
              await room.refresh();
            }, "Review complete. Confirm you're ready in the lobby.");
            setTab("lobby");
          }}
        />
      )}
      {tab === "privacy" && <PrivacyPanel state={state} onReview={() => setTab("media")} />}
      {tab === "lobby" &&
        (playing ? (
          <Game state={state} offset={room.offset} refresh={room.refresh} />
        ) : finished ? (
          <Results key={state.game!.id} state={state} refresh={room.refresh} />
        ) : state.room.status === "playing" ? (
          <Card className="text-center">A game is in progress. You can join the next one.</Card>
        ) : (
          <Lobby state={state} refresh={room.refresh} onMedia={() => setTab("media")} />
        ))}
    </>
  );
}
