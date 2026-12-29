import { useEffect, useState } from "react";
import { act, api } from "../client";
import { Presentation } from "../Education";
import { play } from "../prefs";
import type { RoomState } from "../shared";
import { Avatar, Card, Confetti, Confirm } from "../ui";
import { Leaderboard } from "./Game";

export function Results({ state, refresh }: { state: RoomState; refresh: () => unknown }) {
  const game = state.game!;
  const players = state.players.filter((p) => game.playerIds.includes(p.id));
  const ranked = [...players].sort((a, b) => b.score - a.score);
  const winners = ranked.filter((p) => p.score === ranked[0]?.score);
  const correct = players.reduce((sum, p) => sum + p.correct, 0);
  const answered = players.reduce((sum, p) => sum + p.answered, 0);
  const [presenting, setPresenting] = useState(false);
  const [ending, setEnding] = useState(false);
  useEffect(() => play("win"), []);

  const call = (path: string, body: unknown) =>
    act(async () => {
      await api(`rooms/${state.room.code}/${path}`, body);
      await refresh();
    });

  return (
    <>
      <Confetti />
      <Card className="flex flex-col items-center gap-3 text-center">
        <span className="pr-soft">{winners.length > 1 ? "It's a tie!" : "Winner"}</span>
        <div className="flex flex-wrap justify-center gap-4">
          {winners.map((p) => (
            <div key={p.id} className="pr-pop flex flex-col items-center gap-2">
              <Avatar avatar={p.avatar} color={p.color} size={96} />
              <span className="pr-title text-4xl font-black">{p.name}</span>
            </div>
          ))}
        </div>
      </Card>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {[
          ["Rounds played", game.round],
          ["Correct answers", correct],
          ["Group accuracy", `${answered ? Math.round((correct / answered) * 100) : 0}%`],
          ["Players", players.length],
        ].map(([label, value]) => (
          <Card key={label} className="text-center">
            <div className="text-3xl font-black">{value}</div>
            <div className="pr-soft text-sm">{label}</div>
          </Card>
        ))}
      </div>

      <h2 className="text-lg font-extrabold">Final leaderboard</h2>
      <Leaderboard players={players} />
      <Card>
        <ul>
          {ranked.map((p) => (
            <li key={p.id} className="flex justify-between gap-2 py-1">
              <span>{p.name}</span>
              <span>
                {p.correct} correct · {p.answered ? Math.round((p.correct / p.answered) * 100) : 0}%
                accuracy
              </span>
            </li>
          ))}
        </ul>
      </Card>

      <div className="flex flex-col gap-2">
        {state.me.isHost ? (
          <>
            <button className="pr-btn pr-btn-primary" onClick={() => call("start", {})}>
              Play Again
            </button>
            <button className="pr-btn" onClick={() => call("host", { action: "lobby" })}>
              Return to Lobby
            </button>
          </>
        ) : (
          <p className="pr-soft text-center">
            The host can start another game or return everyone to the lobby.
          </p>
        )}
        {state.room.settings.demonstration && state.stats && (
          <button className="pr-btn pr-btn-pink" onClick={() => setPresenting(true)}>
            Educational Demonstration Results
          </button>
        )}
        {state.me.isHost && (
          <button className="pr-btn pr-btn-danger" onClick={() => setEnding(true)}>
            End demonstration and delete all media
          </button>
        )}
      </div>

      {presenting && state.stats && (
        <Presentation stats={state.stats} onClose={() => setPresenting(false)} />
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
