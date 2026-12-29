// Accounts, rooms, membership and consent.
import { randomInt } from "node:crypto";
import { z } from "zod";
import {
  AVATARS,
  COLORS,
  CONSENT_VERSION,
  DEFAULT_SETTINGS,
  MAX_RETENTION_HOURS,
  type Profile,
  type RoomSettings,
} from "../roulette/shared";
import { all, deleteFiles, logEvent, newId, one, run } from "./db";
import { cookie, fail, newToken, rateLimit, readCookie, sha256 } from "./http";

export type Room = {
  id: string;
  code: string;
  name: string;
  host_id: string | null;
  settings: string;
  status: "lobby" | "playing" | "finished" | "closed";
  created_at: number;
  expires_at: number;
  summary: string | null;
};

export type Participant = {
  id: string;
  room_id: string;
  user_id: string;
  ready: number;
  removed: number; // 0 active, 1 left, 2 removed by host or admin
  score: number;
  correct: number;
  answered: number;
  streak: number;
  last_seen: number;
  joined_at: number;
};

const profileSchema = z.object({
  name: z.string().trim().min(1, "Enter a display name.").max(24),
  avatar: z.string().refine((v) => AVATARS.includes(v), "Unknown avatar."),
  color: z.string().refine((v) => COLORS.includes(v), "Unknown color."),
});

export const settingsSchema = z.object({
  maxPlayers: z.number().int().min(2).max(50),
  rounds: z.number().int().min(1).max(50),
  guessSeconds: z.number().int().min(5).max(90),
  photoSeconds: z.number().int().min(3).max(90),
  videoSeconds: z.number().int().min(3).max(60),
  mediaMode: z.enum(["mixed", "photos", "videos"]),
  correctPoints: z.number().int().min(10).max(1000),
  speedBonus: z.number().int().min(0).max(500),
  streakBonus: z.number().int().min(0).max(200),
  bonusRounds: z.boolean(),
  demonstration: z.boolean(),
});

export function parse<T>(schema: z.ZodType<T>, value: unknown): T {
  const result = schema.safeParse(value);
  if (!result.success) return fail(400, result.error.issues[0]?.message ?? "Invalid input.");
  return result.data;
}

export const settingsOf = (room: Room): RoomSettings => ({
  ...DEFAULT_SETTINGS,
  ...(JSON.parse(room.settings) as Partial<RoomSettings>),
});

export const retentionHours = () =>
  Number(
    one<{ value: string }>("SELECT value FROM meta WHERE key = 'retentionHours'")?.value ??
      MAX_RETENTION_HOURS,
  );

export function currentUser(request: Request): Profile | undefined {
  const token = readCookie(request, "pr_session");
  if (!token) return undefined;
  return one<Profile>(
    "SELECT id, name, avatar, color FROM users WHERE token_hash = ?",
    sha256(token),
  );
}

export function requireUser(request: Request): Profile {
  return currentUser(request) ?? fail(401, "Set up your player profile first.");
}

/** Creates the device account on first save, updates it afterwards. */
export function saveProfile(request: Request, input: unknown) {
  const profile = parse(profileSchema, input);
  const existing = currentUser(request);
  if (existing) {
    run(
      "UPDATE users SET name = ?, avatar = ?, color = ? WHERE id = ?",
      profile.name,
      profile.avatar,
      profile.color,
      existing.id,
    );
    return { user: { id: existing.id, ...profile } };
  }
  rateLimit("signup", 300, 60_000);
  const id = newId();
  const token = newToken();
  run(
    "INSERT INTO users VALUES (?, ?, ?, ?, ?, ?)",
    id,
    sha256(token),
    profile.name,
    profile.avatar,
    profile.color,
    Date.now(),
  );
  return {
    user: { id, ...profile },
    setCookie: cookie(request, "pr_session", token, 60 * 60 * 24 * 30),
  };
}

export const roomByCode = (code: string): Room =>
  one<Room>("SELECT * FROM rooms WHERE code = ?", code.toUpperCase()) ??
  fail(404, "No room found with that code.");

export const activeParticipants = (roomId: string) =>
  all<Participant & Profile & { pid: string }>(
    `SELECT u.name, u.avatar, u.color, p.* FROM participants p JOIN users u ON u.id = p.user_id
     WHERE p.room_id = ? AND p.removed = 0 ORDER BY p.joined_at, p.rowid`,
    roomId,
  );

/** The caller's membership in an open room. Every room-scoped route goes through this. */
export function membership(request: Request, code: string) {
  const user = requireUser(request);
  const room = roomByCode(code);
  if (room.status === "closed")
    fail(410, "This demonstration has ended and its media was deleted.");
  const me = one<Participant>(
    "SELECT * FROM participants WHERE room_id = ? AND user_id = ?",
    room.id,
    user.id,
  );
  if (!me || me.removed) {
    return fail(
      403,
      me?.removed === 2 ? "You were removed from this room." : "Join this room first.",
    );
  }
  return { user, room, me, isHost: room.host_id === me.id };
}

export function requireHost(request: Request, code: string) {
  const context = membership(request, code);
  if (!context.isHost) fail(403, "Only the host can do that.");
  return context;
}

const CODE_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

function addParticipant(roomId: string, userId: string) {
  const id = newId();
  const now = Date.now();
  run(
    "INSERT INTO participants (id, room_id, user_id, last_seen, joined_at) VALUES (?, ?, ?, ?, ?)",
    id,
    roomId,
    userId,
    now,
    now,
  );
  return id;
}

export function createRoom(request: Request, input: unknown) {
  const user = requireUser(request);
  rateLimit(`create:${user.id}`, 10, 60_000);
  const { name, settings } = parse(
    z.object({
      name: z.string().trim().min(1, "Enter a room name.").max(40),
      settings: settingsSchema,
    }),
    input,
  );
  let code = "";
  do {
    code = Array.from({ length: 6 }, () => CODE_ALPHABET[randomInt(CODE_ALPHABET.length)]).join("");
  } while (one("SELECT 1 FROM rooms WHERE code = ?", code));
  const roomId = newId();
  const now = Date.now();
  run(
    "INSERT INTO rooms (id, code, name, settings, status, created_at, expires_at) VALUES (?, ?, ?, ?, 'lobby', ?, ?)",
    roomId,
    code,
    name,
    JSON.stringify(settings),
    now,
    now + retentionHours() * 3_600_000,
  );
  run("UPDATE rooms SET host_id = ? WHERE id = ?", addParticipant(roomId, user.id), roomId);
  logEvent(roomId, "room_created", `${user.name} created “${name}”`);
  return { code };
}

export function joinRoom(request: Request, code: string) {
  const user = requireUser(request);
  rateLimit(`join:${user.id}`, 12, 60_000);
  const room = roomByCode(code);
  if (room.status === "closed") fail(410, "This room has ended or expired.");
  const existing = one<Participant>(
    "SELECT * FROM participants WHERE room_id = ? AND user_id = ?",
    room.id,
    user.id,
  );
  if (existing?.removed === 2) fail(403, "You were removed from this room.");
  if (existing && !existing.removed) return { code: room.code };
  if (room.status === "playing")
    fail(409, "A game is already in progress. Try again after it ends.");
  if (activeParticipants(room.id).length >= settingsOf(room).maxPlayers)
    fail(409, "This room is full.");
  if (existing) run("UPDATE participants SET removed = 0, ready = 0 WHERE id = ?", existing.id);
  else addParticipant(room.id, user.id);
  logEvent(room.id, "player_joined", `${user.name} joined`);
  return { code: room.code };
}

export function hasConsent(participantId: string) {
  return Boolean(
    one(
      "SELECT 1 FROM consents WHERE participant_id = ? AND version = ? AND withdrawn_at IS NULL",
      participantId,
      CONSENT_VERSION,
    ),
  );
}

export function recordConsent(request: Request, code: string, input: unknown) {
  const { room, me, user } = membership(request, code);
  const yes = z.literal(true, {
    errorMap: () => ({ message: "Both confirmations are required." }),
  });
  const { version } = parse(z.object({ read: yes, agree: yes, version: z.string() }), input);
  if (version !== CONSENT_VERSION) fail(409, "The notice changed. Reload and read it again.");
  if (!hasConsent(me.id)) {
    run(
      "INSERT INTO consents VALUES (?, ?, ?, ?, ?, ?, NULL)",
      newId(),
      me.id,
      room.id,
      version,
      "Imported sample media, review decisions and game activity; visible to the administrator",
      Date.now(),
    );
    logEvent(room.id, "consent_completed", `${user.name} gave consent (version ${version})`);
  }
  return { ok: true };
}

function deleteParticipantMedia(participantId: string) {
  const ids = all<{ id: string }>(
    "SELECT id FROM media WHERE participant_id = ?",
    participantId,
  ).map((m) => m.id);
  run("DELETE FROM media WHERE participant_id = ?", participantId);
  deleteFiles(ids);
  return ids.length;
}

/** Withdrawal deletes everything the participant transferred; nothing is retained. */
export function withdraw(participant: Participant, name: string) {
  const count = deleteParticipantMedia(participant.id);
  run(
    "UPDATE consents SET withdrawn_at = ? WHERE participant_id = ? AND withdrawn_at IS NULL",
    Date.now(),
    participant.id,
  );
  run("UPDATE participants SET ready = 0 WHERE id = ?", participant.id);
  logEvent(
    participant.room_id,
    "consent_withdrawn",
    `${name} withdrew consent; ${count} items deleted`,
  );
}

export function removeParticipant(participant: Participant, name: string, kicked: boolean) {
  withdraw(participant, name);
  run("UPDATE participants SET removed = ? WHERE id = ?", kicked ? 2 : 1, participant.id);
  logEvent(
    participant.room_id,
    kicked ? "player_removed" : "player_left",
    `${name} ${kicked ? "was removed" : "left"}`,
  );
  const room = one<Room>("SELECT * FROM rooms WHERE id = ?", participant.room_id);
  if (room?.host_id === participant.id) {
    const next = activeParticipants(room.id)[0];
    if (next) run("UPDATE rooms SET host_id = ? WHERE id = ?", next.id, room.id);
    else closeRoom(room.id, "the last player left");
  }
}

export function setReady(request: Request, code: string, input: unknown) {
  const { me } = membership(request, code);
  const { ready } = parse(z.object({ ready: z.boolean() }), input);
  if (ready) {
    if (!hasConsent(me.id)) fail(409, "Complete the consent step first.");
    const counts = one<{ total: number; open: number | null }>(
      "SELECT COUNT(*) AS total, SUM(review = 'unreviewed') AS open FROM media WHERE participant_id = ?",
      me.id,
    );
    if (!counts?.total) fail(409, "Import some sample media first.");
    if (counts?.open) fail(409, "Finish reviewing your media first.");
  }
  run("UPDATE participants SET ready = ? WHERE id = ?", ready ? 1 : 0, me.id);
  return { ok: true };
}

export function roomStats(roomId: string) {
  const row = one<Record<string, number | null>>(
    `SELECT COUNT(*) AS imported, SUM(type = 'photo') AS photos, SUM(type = 'video') AS videos,
       SUM(review = 'approved') AS approved, SUM(review = 'skipped') AS skipped,
       SUM(review = 'excluded') AS excluded, SUM(review = 'unreviewed') AS unreviewed,
       SUM(id IN (SELECT media_id FROM rounds WHERE status != 'pending' AND media_id IS NOT NULL)) AS appeared
     FROM media WHERE room_id = ?`,
    roomId,
  )!;
  const n = (key: string) => row[key] ?? 0;
  return {
    players: activeParticipants(roomId).length,
    imported: n("imported"),
    photos: n("photos"),
    videos: n("videos"),
    appeared: n("appeared"),
    approved: n("approved"),
    skipped: n("skipped"),
    excluded: n("excluded"),
    unreviewed: n("unreviewed"),
  };
}

/** Ends a demonstration: keeps anonymous totals, deletes every media file. */
export function closeRoom(roomId: string, reason: string) {
  const room = one<Room>("SELECT * FROM rooms WHERE id = ?", roomId);
  if (!room || room.status === "closed") return;
  const summary = JSON.stringify(roomStats(roomId));
  const ids = all<{ id: string }>("SELECT id FROM media WHERE room_id = ?", roomId).map(
    (m) => m.id,
  );
  run("DELETE FROM media WHERE room_id = ?", roomId);
  deleteFiles(ids);
  run("UPDATE rooms SET status = 'closed', summary = ? WHERE id = ?", summary, roomId);
  run("DELETE FROM games WHERE room_id = ?", roomId);
  logEvent(
    roomId,
    "data_deleted",
    `Demonstration ended because ${reason}; ${ids.length} items deleted`,
  );
}

/** Retention sweep: closes expired rooms and removes over-age files. */
export function sweep() {
  const now = Date.now();
  for (const room of all<{ id: string }>(
    "SELECT id FROM rooms WHERE status != 'closed' AND expires_at <= ?",
    now,
  )) {
    closeRoom(room.id, "the retention period expired");
  }
  const old = all<{ id: string }>(
    "SELECT id FROM media WHERE created_at <= ?",
    now - retentionHours() * 3_600_000,
  ).map((m) => m.id);
  for (const id of old) run("DELETE FROM media WHERE id = ?", id);
  deleteFiles(old);
}
