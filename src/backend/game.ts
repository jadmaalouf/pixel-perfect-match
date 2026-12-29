// Server-authoritative game engine. Phases advance lazily whenever anyone reads state,
// using server timestamps only; clients never send scores or times.
import { randomInt } from "node:crypto";
import { z } from "zod";
import type { RoomState } from "../roulette/shared";
import { all, logEvent, newId, one, run } from "./db";
import { fail } from "./http";
import { sendMedia, type MediaRow } from "./media";
import {
  activeParticipants,
  closeRoom,
  hasConsent,
  membership,
  parse,
  removeParticipant,
  requireHost,
  requireUser,
  retentionHours,
  roomStats,
  settingsOf,
  settingsSchema,
  type Participant,
  type Room,
} from "./rooms";

export const COUNTDOWN_MS = 3500;
export const REVEAL_MS = 6000;

export type Game = {
  id: string;
  room_id: string;
  phase: "countdown" | "question" | "reveal" | "finished";
  round: number;
  total: number;
  player_ids: string;
  phase_started_at: number;
  phase_ends_at: number;
  paused_at: number | null;
};

type Round = {
  id: string;
  game_id: string;
  number: number;
  media_id: string | null;
  media_type: "photo" | "video";
  owner_id: string;
  bonus: number;
};

type Answer = {
  participant_id: string;
  guess_id: string;
  correct: number;
  points: number;
  answered_at: number;
};

export const latestGame = (roomId: string) =>
  one<Game>(
    "SELECT * FROM games WHERE room_id = ? ORDER BY created_at DESC, rowid DESC LIMIT 1",
    roomId,
  );

const roundAt = (gameId: string, number: number) =>
  one<Round>("SELECT * FROM rounds WHERE game_id = ? AND number = ?", gameId, number);

function shuffle<T>(items: T[]) {
  for (let i = items.length - 1; i > 0; i--) {
    const j = randomInt(i + 1);
    [items[i], items[j]] = [items[j]!, items[i]!];
  }
  return items;
}

/**
 * Picks media for every round, alternating between owners for fairness.
 * Nothing repeats until the whole approved collection has been used.
 */
export function pickRounds<T extends { participant_id: string }>(media: T[], count: number): T[] {
  const picked: T[] = [];
  while (media.length && picked.length < count) {
    const byOwner = new Map<string, T[]>();
    for (const item of shuffle([...media])) {
      byOwner.set(item.participant_id, [...(byOwner.get(item.participant_id) ?? []), item]);
    }
    const queues = shuffle([...byOwner.values()]);
    while (queues.some((q) => q.length) && picked.length < count) {
      for (const queue of queues) {
        const next = queue.pop();
        if (next && picked.length < count) picked.push(next);
      }
    }
  }
  return picked;
}

export function startGame(request: Request, code: string) {
  const { room } = requireHost(request, code);
  if (room.status === "playing") fail(409, "The game has already started.");
  const settings = settingsOf(room);
  const players = activeParticipants(room.id).filter((p) => p.ready);
  if (players.length < 2) fail(409, "At least 2 players must be ready.");
  const media = all<MediaRow>(
    "SELECT * FROM media WHERE room_id = ? AND review = 'approved'",
    room.id,
  ).filter(
    (m) =>
      players.some((p) => p.id === m.participant_id) &&
      (settings.mediaMode === "mixed" || settings.mediaMode === `${m.type}s`),
  );
  if (!media.length) fail(409, "No approved media matches the room's media mode.");
  const rounds = pickRounds(media, settings.rounds);
  const gameId = newId();
  const now = Date.now();
  run(
    "INSERT INTO games VALUES (?, ?, 'countdown', 0, ?, ?, ?, ?, NULL, ?)",
    gameId,
    room.id,
    rounds.length,
    JSON.stringify(players.map((p) => p.id)),
    now,
    now + COUNTDOWN_MS,
    now,
  );
  rounds.forEach((item, index) => {
    run(
      "INSERT INTO rounds (id, game_id, number, media_id, media_type, owner_id, bonus) VALUES (?, ?, ?, ?, ?, ?, ?)",
      newId(),
      gameId,
      index + 1,
      item.id,
      item.type,
      item.participant_id,
      settings.bonusRounds && (index + 1) % 5 === 0 ? 1 : 0,
    );
  });
  run(
    "UPDATE participants SET score = 0, correct = 0, answered = 0, streak = 0 WHERE room_id = ?",
    room.id,
  );
  run("UPDATE rooms SET status = 'playing' WHERE id = ?", room.id);
  logEvent(room.id, "game_started", `${players.length} players, ${rounds.length} rounds`);
  return { ok: true };
}

/** Players who can still guess this round: in the game, present, and not the owner. */
function guessers(game: Game, round: Round) {
  const present = new Set(activeParticipants(game.room_id).map((p) => p.id));
  return (JSON.parse(game.player_ids) as string[]).filter(
    (id) => present.has(id) && id !== round.owner_id,
  );
}

function setPhase(game: Game, phase: Game["phase"], round: number, ms: number) {
  const now = Date.now();
  run(
    "UPDATE games SET phase = ?, round = ?, phase_started_at = ?, phase_ends_at = ? WHERE id = ?",
    phase,
    round,
    now,
    now + ms,
    game.id,
  );
}

function finishGame(game: Game) {
  setPhase(game, "finished", game.round, 0);
  run("UPDATE rooms SET status = 'finished' WHERE id = ?", game.room_id);
  logEvent(game.room_id, "game_completed", `Finished after ${game.round} of ${game.total} rounds`);
}

/** Starts the next round whose media is still authorized, or ends the game. */
function nextRound(game: Game, room: Room) {
  const round = one<Round>(
    "SELECT * FROM rounds WHERE game_id = ? AND number > ? AND media_id IS NOT NULL ORDER BY number LIMIT 1",
    game.id,
    game.round,
  );
  const approved =
    round && one("SELECT 1 FROM media WHERE id = ? AND review = 'approved'", round.media_id!);
  if (round && !approved) return nextRound({ ...game, round: round.number }, room);
  if (!round || activeParticipants(room.id).length < 2) return finishGame(game);
  run("UPDATE rounds SET status = 'shown' WHERE id = ?", round.id);
  setPhase(game, "question", round.number, settingsOf(room).guessSeconds * 1000);
}

/** Awards points once, when the question closes, so scores never leak correctness early. */
function scoreRound(game: Game, room: Room, round: Round) {
  const settings = settingsOf(room);
  const duration = settings.guessSeconds * 1000;
  for (const playerId of guessers(game, round)) {
    const player = one<Participant>("SELECT * FROM participants WHERE id = ?", playerId)!;
    const answer = one<Answer>(
      "SELECT * FROM answers WHERE round_id = ? AND participant_id = ?",
      round.id,
      playerId,
    );
    const correct = answer?.guess_id === round.owner_id;
    let points = 0;
    if (answer && correct) {
      const left = Math.max(0, Math.min(1, (game.phase_ends_at - answer.answered_at) / duration));
      points =
        settings.correctPoints +
        Math.round(settings.speedBonus * left) +
        settings.streakBonus * Math.min(player.streak, 5);
      if (round.bonus) points *= 2;
    }
    if (answer) {
      run(
        "UPDATE answers SET correct = ?, points = ? WHERE round_id = ? AND participant_id = ?",
        correct ? 1 : 0,
        points,
        round.id,
        playerId,
      );
    }
    run(
      "UPDATE participants SET score = score + ?, correct = correct + ?, answered = answered + 1, streak = ? WHERE id = ?",
      points,
      correct ? 1 : 0,
      correct ? player.streak + 1 : 0,
      playerId,
    );
  }
  run("UPDATE rounds SET status = 'done' WHERE id = ?", round.id);
  logEvent(room.id, "round_completed", `Round ${round.number} of ${game.total}`);
}

export function tick(room: Room) {
  const game = latestGame(room.id);
  if (!game || game.phase === "finished" || game.paused_at !== null) return;
  const round = game.round ? roundAt(game.id, game.round) : undefined;
  const expired = Date.now() >= game.phase_ends_at;

  if (game.phase === "countdown") {
    if (expired) nextRound(game, room);
  } else if (game.phase === "question" && round) {
    // Withdrawn or deleted media disappears immediately: skip its round.
    if (!round.media_id) return nextRound(game, room);
    const answered = new Set(
      all<{ participant_id: string }>(
        "SELECT participant_id FROM answers WHERE round_id = ?",
        round.id,
      ).map((a) => a.participant_id),
    );
    if (expired || guessers(game, round).every((id) => answered.has(id))) {
      scoreRound(game, room, round);
      setPhase(game, "reveal", game.round, REVEAL_MS);
    }
  } else if (expired) {
    nextRound(game, room);
  }
}

export function answer(request: Request, code: string, input: unknown) {
  const { room, me } = membership(request, code);
  tick(room);
  const { roundId, guessId } = parse(z.object({ roundId: z.string(), guessId: z.string() }), input);
  const game = latestGame(room.id);
  const round = game && roundAt(game.id, game.round);
  if (!game || !round || game.phase !== "question" || round.id !== roundId) {
    return fail(409, "Time is up for that round.");
  }
  if (game.paused_at !== null) fail(409, "The game is paused.");
  const playerIds = JSON.parse(game.player_ids) as string[];
  if (!playerIds.includes(me.id)) fail(403, "You're not in this game.");
  if (round.owner_id === me.id) fail(409, "This one is yours.");
  if (!playerIds.includes(guessId)) fail(400, "Unknown player.");
  const saved = run(
    "INSERT OR IGNORE INTO answers (id, round_id, participant_id, guess_id, answered_at) VALUES (?, ?, ?, ?, ?)",
    newId(),
    round.id,
    me.id,
    guessId,
    Date.now(),
  );
  if (!saved.changes) fail(409, "You already answered.");
  tick(room);
  return { ok: true };
}

export function hostAction(request: Request, code: string, input: unknown) {
  const { room, me } = requireHost(request, code);
  const change = parse(
    z.discriminatedUnion("action", [
      z.object({ action: z.literal("pause") }),
      z.object({ action: z.literal("resume") }),
      z.object({ action: z.literal("endGame") }),
      z.object({ action: z.literal("lobby") }),
      z.object({ action: z.literal("endDemonstration") }),
      z.object({ action: z.literal("kick"), participantId: z.string() }),
      z.object({ action: z.literal("settings"), settings: settingsSchema }),
    ]),
    input,
  );
  const game = latestGame(room.id);
  const running = game && game.phase !== "finished" ? game : undefined;

  switch (change.action) {
    case "pause":
      if (running && running.paused_at === null) {
        run("UPDATE games SET paused_at = ? WHERE id = ?", Date.now(), running.id);
      }
      break;
    case "resume":
      if (running && running.paused_at !== null) {
        const delay = Date.now() - running.paused_at;
        run(
          "UPDATE games SET paused_at = NULL, phase_started_at = phase_started_at + ?, phase_ends_at = phase_ends_at + ? WHERE id = ?",
          delay,
          delay,
          running.id,
        );
      }
      break;
    case "endGame":
      if (running) finishGame(running);
      break;
    case "lobby":
      if (running) fail(409, "End the game first.");
      run("UPDATE rooms SET status = 'lobby' WHERE id = ?", room.id);
      break;
    case "endDemonstration":
      closeRoom(room.id, "the host ended it");
      break;
    case "kick": {
      if (change.participantId === me.id) fail(400, "You can't remove yourself.");
      const target = activeParticipants(room.id).find((p) => p.id === change.participantId);
      if (!target) return fail(404, "Player not found.");
      removeParticipant(target, target.name, true);
      break;
    }
    case "settings":
      if (running) fail(409, "Settings can't change during a game.");
      if (change.settings.maxPlayers < activeParticipants(room.id).length) {
        fail(409, "There are already more players than that.");
      }
      run("UPDATE rooms SET settings = ? WHERE id = ?", JSON.stringify(change.settings), room.id);
      break;
  }
  return { ok: true };
}

/** The room as one player is allowed to see it. */
export function roomState(request: Request, code: string): RoomState {
  const context = membership(request, code);
  run("UPDATE participants SET last_seen = ? WHERE id = ?", Date.now(), context.me.id);
  tick(context.room);
  const { room, me } = membership(request, code);
  const now = Date.now();
  const players = activeParticipants(room.id);
  const game = latestGame(room.id);
  // "Back to lobby" keeps the last game in the database but hides it.
  const visible = room.status === "lobby" ? undefined : game;
  let view: RoomState["game"] = null;

  if (visible) {
    const round = visible.round ? roundAt(visible.id, visible.round) : undefined;
    const answers = round ? all<Answer>("SELECT * FROM answers WHERE round_id = ?", round.id) : [];
    const revealed = visible.phase === "reveal" || visible.phase === "finished";
    const playerIds = JSON.parse(visible.player_ids) as string[];
    const eligible = round ? guessers(visible, round) : [];
    const best = players
      .filter((p) => playerIds.includes(p.id) && p.streak > 1)
      .sort((a, b) => b.streak - a.streak)[0];
    view = {
      id: visible.id,
      phase: visible.phase,
      paused: visible.paused_at !== null,
      round: visible.round,
      totalRounds: visible.total,
      phaseStartedAt:
        visible.phase_started_at + (visible.paused_at !== null ? now - visible.paused_at : 0),
      phaseEndsAt:
        visible.paused_at !== null
          ? visible.phase_ends_at + (now - visible.paused_at)
          : visible.phase_ends_at,
      playerIds,
      roundId: round?.id ?? null,
      mediaType: round?.media_id ? round.media_type : null,
      bonus: Boolean(round?.bonus),
      isMine: round?.owner_id === me.id,
      myGuess: answers.find((a) => a.participant_id === me.id)?.guess_id ?? null,
      answeredCount: answers.length,
      guesserCount: eligible.length,
      ownerId: revealed && round ? round.owner_id : null,
      answers:
        revealed && round
          ? eligible.map((playerId) => {
              const a = answers.find((x) => x.participant_id === playerId);
              return {
                playerId,
                guessId: a?.guess_id ?? null,
                correct: Boolean(a?.correct),
                points: a?.points ?? 0,
              };
            })
          : null,
      bestStreak: best && revealed ? { playerId: best.id, streak: best.streak } : null,
    };
  }

  return {
    serverNow: now,
    room: {
      code: room.code,
      name: room.name,
      status: room.status,
      settings: settingsOf(room),
      expiresAt: room.expires_at,
      retentionHours: retentionHours(),
    },
    me: {
      id: me.id,
      isHost: room.host_id === me.id,
      consented: hasConsent(me.id),
      ready: Boolean(me.ready),
    },
    players: players.map((p) => ({
      id: p.id,
      name: p.name,
      avatar: p.avatar,
      color: p.color,
      isHost: room.host_id === p.id,
      ready: Boolean(p.ready),
      connected: now - p.last_seen < 6000,
      score: p.score,
      correct: p.correct,
      answered: p.answered,
    })),
    game: view,
    stats: view?.phase === "finished" ? roomStats(room.id) : null,
  };
}

/** The media of the round being played, for players of that game only. */
export function roundMedia(request: Request, roundId: string) {
  const user = requireUser(request);
  const row = one<MediaRow & { player_ids: string; me: string }>(
    `SELECT m.*, g.player_ids, p.id AS me FROM rounds r
       JOIN games g ON g.id = r.game_id AND g.round = r.number AND g.phase IN ('question', 'reveal', 'finished')
       JOIN media m ON m.id = r.media_id AND m.review = 'approved'
       JOIN participants p ON p.room_id = g.room_id AND p.user_id = ? AND p.removed = 0
     WHERE r.id = ?`,
    user.id,
    roundId,
  );
  if (!row || !(JSON.parse(row.player_ids) as string[]).includes(row.me)) {
    return fail(404, "That media isn't available.");
  }
  return sendMedia(request, row, "file");
}
