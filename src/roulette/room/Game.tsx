import { Pause, Play, Square } from "lucide-react";
import { useEffect, useState, type RefObject } from "react";
import { act, api, useNow } from "../client";
import { play } from "../prefs";
import type { PlayerView, RoomState } from "../shared";
import { Avatar, Card, Confirm } from "../ui";
import { RoundMedia } from "./RoundMedia";

export function Leaderboard({
  players,
  gains,
}: {
  players: PlayerView[];
  gains?: Map<string, number>;
}) {
  const ranked = [...players].sort((a, b) => b.score - a.score || a.name.localeCompare(b.name));
  const row = 60;
  return (
    <ol className="relative" style={{ height: ranked.length * row }} aria-label="Leaderboard">
      {/* Rows keep a stable DOM order so rank changes can animate. */}
      {players.map((p) => {
        const rank = ranked.findIndex((r) => r.id === p.id);
        return (
          <li
            key={p.id}
            aria-posinset={rank + 1}
            aria-setsize={players.length}
            className="pr-solid absolute inset-x-0 flex h-[52px] items-center gap-3 rounded-2xl px-3 transition-[top] duration-700"
            style={{ top: rank * row }}
          >
            <span className="w-6 text-center font-black">{rank + 1}</span>
            <Avatar avatar={p.avatar} color={p.color} size={36} />
            <span className="min-w-0 flex-1 truncate font-bold">{p.name}</span>
            {Boolean(gains?.get(p.id)) && (
              <span className="pr-pop font-bold text-[#22c55e]">+{gains!.get(p.id)}</span>
            )}
            <span className="font-black tabular-nums">{p.score}</span>
          </li>
        );
      })}
    </ol>
  );
}

export function Game({
  state,
  offset,
  refresh,
}: {
  state: RoomState;
  offset: RefObject<number>;
  refresh: () => unknown;
}) {
  const game = state.game!;
  const { code, settings } = state.room;
  const players = state.players.filter((p) => game.playerIds.includes(p.id));
  const now = useNow() + offset.current;
  const [sending, setSending] = useState<string | null>(null);
  const [ending, setEnding] = useState(false);
  // Clamped so small clock differences never show more than the phase lasts.
  const remaining = Math.max(
    0,
    Math.min(
      game.phaseEndsAt - (game.paused ? state.serverNow : now),
      game.phaseEndsAt - game.phaseStartedAt,
    ),
  );
  const elapsed = (game.paused ? state.serverNow : now) - game.phaseStartedAt;
  const seconds = Math.ceil(remaining / 1000);
  const nameOf = (id: string | null) => state.players.find((p) => p.id === id)?.name ?? "No answer";
  const owner = players.find((p) => p.id === game.ownerId);
  const mine = game.answers?.find((a) => a.playerId === state.me.id);

  useEffect(() => {
    if (game.phase === "question") play("start");
    if (game.phase === "reveal" && mine) play(mine.correct ? "right" : "wrong");
    // Play once per phase change.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [game.phase, game.round]);

  const host = (action: string) =>
    act(async () => {
      await api(`rooms/${code}/host`, { action });
      await refresh();
    });

  const guess = async (guessId: string) => {
    setSending(guessId);
    play("tap");
    await act(async () => {
      await api(`rooms/${code}/answer`, { roundId: game.roundId, guessId });
      await refresh();
    });
    setSending(null);
  };

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="font-extrabold">
          {game.round ? `Round ${game.round} of ${game.totalRounds}` : `${game.totalRounds} rounds`}
          {game.bonus && (
            <span className="ml-2 rounded-full bg-[#facc15] px-3 py-1 text-sm text-black">
              Bonus ×2
            </span>
          )}
        </span>
        <span className="pr-soft text-sm">
          🛡️ Demonstration mode · administrator can view imported media
        </span>
      </div>

      {state.me.isHost && (
        <div className="flex flex-wrap gap-2">
          <button className="pr-btn" onClick={() => host(game.paused ? "resume" : "pause")}>
            {game.paused ? (
              <Play className="size-4" aria-hidden />
            ) : (
              <Pause className="size-4" aria-hidden />
            )}
            {game.paused ? "Resume" : "Pause"}
          </button>
          <button className="pr-btn" onClick={() => setEnding(true)}>
            <Square className="size-4" aria-hidden /> End game
          </button>
        </div>
      )}
      {game.paused && (
        <Card className="text-center text-xl font-black">⏸ Game paused by the host</Card>
      )}

      {game.phase === "countdown" && (
        <Card className="flex flex-col items-center gap-5 py-10 text-center">
          <p className="pr-soft">
            Guess who owns each photo or video. Faster correct guesses score more.
          </p>
          <span key={seconds} className="pr-pop pr-title text-9xl font-black" aria-live="assertive">
            {Math.max(1, seconds)}
          </span>
          <div className="flex flex-wrap justify-center gap-2">
            {players.map((p) => (
              <Avatar key={p.id} avatar={p.avatar} color={p.color} />
            ))}
          </div>
        </Card>
      )}

      {(game.phase === "question" || game.phase === "reveal") && game.roundId && (
        <>
          {game.phase === "question" && (
            <div className="flex items-center gap-3">
              <progress
                className="h-3 flex-1 accent-[#facc15]"
                value={remaining}
                max={settings.guessSeconds * 1000}
                aria-label="Time left"
              />
              <span className="w-12 text-right text-2xl font-black tabular-nums">{seconds}s</span>
            </div>
          )}
          {game.mediaType ? (
            <RoundMedia
              key={game.roundId}
              roundId={game.roundId}
              type={game.mediaType}
              hidden={game.phase === "question" && elapsed > settings.photoSeconds * 1000}
              paused={game.paused}
              elapsed={() => Math.max(0, Date.now() + offset.current - game.phaseStartedAt) / 1000}
              clipSeconds={settings.videoSeconds}
            />
          ) : (
            <Card>This item was withdrawn by its owner.</Card>
          )}
        </>
      )}

      {game.phase === "question" && (
        <Card className="flex flex-col gap-3">
          <h2 className="text-lg font-extrabold">
            {game.isMine
              ? "This one is yours. Sit back!"
              : game.myGuess
                ? "Answer locked in"
                : "Whose is it?"}
          </h2>
          {!game.playerIds.includes(state.me.id) ? (
            <p>You're watching this game.</p>
          ) : (
            !game.isMine && (
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                {players.map((p) => (
                  <button
                    key={p.id}
                    className={`pr-btn !justify-start !rounded-2xl ${game.myGuess === p.id ? "pr-btn-gold" : ""}`}
                    disabled={Boolean(game.myGuess) || Boolean(sending) || game.paused}
                    onClick={() => guess(p.id)}
                  >
                    <Avatar avatar={p.avatar} color={p.color} size={32} />
                    <span className="truncate">{p.name}</span>
                  </button>
                ))}
              </div>
            )
          )}
          <p className="pr-soft text-sm" role="status">
            {game.answeredCount} of {game.guesserCount} answered
          </p>
        </Card>
      )}

      {game.phase === "reveal" && (
        <>
          <Card className="flex flex-col items-center gap-2 text-center">
            <span className="pr-soft">It belongs to</span>
            {owner && <Avatar avatar={owner.avatar} color={owner.color} size={72} />}
            <span className="pr-pop pr-title text-3xl font-black">{nameOf(game.ownerId)}</span>
            {mine && (
              <span className="text-lg font-bold">
                {mine.correct ? `🎉 Correct! +${mine.points}` : "Not this time"}
              </span>
            )}
            {game.bestStreak && (
              <span className="pr-soft">
                🔥 {nameOf(game.bestStreak.playerId)} is on a {game.bestStreak.streak} streak
              </span>
            )}
          </Card>
          <Card className="flex flex-col gap-2">
            <h2 className="font-extrabold">Answers</h2>
            <ul>
              {game.answers?.map((a) => (
                <li
                  key={a.playerId}
                  className="flex justify-between gap-2 border-b py-1 last:border-0"
                >
                  <span>
                    {nameOf(a.playerId)} → {nameOf(a.guessId)}
                  </span>
                  <span className="font-bold">{a.correct ? `✅ +${a.points}` : "❌"}</span>
                </li>
              ))}
            </ul>
          </Card>
          <Leaderboard
            players={players}
            gains={new Map(game.answers?.map((a) => [a.playerId, a.points]))}
          />
        </>
      )}

      {ending && (
        <Confirm
          title="End this game now?"
          message="Scores so far become the final results."
          confirm="End game"
          onClose={() => setEnding(false)}
          onConfirm={() => host("endGame")}
        />
      )}
    </>
  );
}
