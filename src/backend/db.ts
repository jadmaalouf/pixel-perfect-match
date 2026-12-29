// SQLite database and media directory. Both live OUTSIDE the project folder so the
// dev server can never serve them as static files.
import type { DatabaseSync, SQLInputValue } from "node:sqlite";
import { mkdirSync, unlinkSync } from "node:fs";
import { homedir } from "node:os";
import path from "node:path";
import { randomBytes } from "node:crypto";

const SCHEMA = `
PRAGMA journal_mode = WAL;
PRAGMA foreign_keys = ON;
CREATE TABLE IF NOT EXISTS users (
  id TEXT PRIMARY KEY, token_hash TEXT NOT NULL UNIQUE, name TEXT NOT NULL,
  avatar TEXT NOT NULL, color TEXT NOT NULL, created_at INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS rooms (
  id TEXT PRIMARY KEY, code TEXT NOT NULL UNIQUE, name TEXT NOT NULL,
  host_id TEXT, settings TEXT NOT NULL, status TEXT NOT NULL,
  created_at INTEGER NOT NULL, expires_at INTEGER NOT NULL, summary TEXT);
CREATE TABLE IF NOT EXISTS participants (
  id TEXT PRIMARY KEY, room_id TEXT NOT NULL REFERENCES rooms(id) ON DELETE CASCADE,
  user_id TEXT NOT NULL REFERENCES users(id), ready INTEGER NOT NULL DEFAULT 0,
  removed INTEGER NOT NULL DEFAULT 0, score INTEGER NOT NULL DEFAULT 0,
  correct INTEGER NOT NULL DEFAULT 0, answered INTEGER NOT NULL DEFAULT 0,
  streak INTEGER NOT NULL DEFAULT 0, last_seen INTEGER NOT NULL, joined_at INTEGER NOT NULL,
  UNIQUE (room_id, user_id));
CREATE TABLE IF NOT EXISTS consents (
  id TEXT PRIMARY KEY, participant_id TEXT NOT NULL REFERENCES participants(id) ON DELETE CASCADE,
  room_id TEXT NOT NULL, version TEXT NOT NULL, scope TEXT NOT NULL,
  confirmed_at INTEGER NOT NULL, withdrawn_at INTEGER);
CREATE TABLE IF NOT EXISTS media (
  id TEXT PRIMARY KEY, room_id TEXT NOT NULL REFERENCES rooms(id) ON DELETE CASCADE,
  participant_id TEXT NOT NULL REFERENCES participants(id) ON DELETE CASCADE,
  type TEXT NOT NULL, mime TEXT NOT NULL, size INTEGER NOT NULL, hash TEXT NOT NULL,
  review TEXT NOT NULL DEFAULT 'unreviewed', batch INTEGER, sample INTEGER NOT NULL DEFAULT 0,
  created_at INTEGER NOT NULL, UNIQUE (participant_id, hash));
CREATE TABLE IF NOT EXISTS games (
  id TEXT PRIMARY KEY, room_id TEXT NOT NULL REFERENCES rooms(id) ON DELETE CASCADE,
  phase TEXT NOT NULL, round INTEGER NOT NULL, total INTEGER NOT NULL, player_ids TEXT NOT NULL,
  phase_started_at INTEGER NOT NULL, phase_ends_at INTEGER NOT NULL,
  paused_at INTEGER, created_at INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS rounds (
  id TEXT PRIMARY KEY, game_id TEXT NOT NULL REFERENCES games(id) ON DELETE CASCADE,
  number INTEGER NOT NULL, media_id TEXT REFERENCES media(id) ON DELETE SET NULL,
  media_type TEXT NOT NULL, owner_id TEXT NOT NULL, bonus INTEGER NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'pending', UNIQUE (game_id, number));
CREATE TABLE IF NOT EXISTS answers (
  id TEXT PRIMARY KEY, round_id TEXT NOT NULL REFERENCES rounds(id) ON DELETE CASCADE,
  participant_id TEXT NOT NULL, guess_id TEXT NOT NULL, correct INTEGER NOT NULL DEFAULT 0,
  points INTEGER NOT NULL DEFAULT 0, answered_at INTEGER NOT NULL,
  UNIQUE (round_id, participant_id));
CREATE TABLE IF NOT EXISTS events (
  id TEXT PRIMARY KEY, room_id TEXT NOT NULL REFERENCES rooms(id) ON DELETE CASCADE,
  type TEXT NOT NULL, detail TEXT NOT NULL, created_at INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS admin_sessions (token_hash TEXT PRIMARY KEY, expires_at INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS meta (key TEXT PRIMARY KEY, value TEXT NOT NULL);
`;

type Store = { db: DatabaseSync; mediaDir: string };
// Kept on globalThis so dev-server reloads reuse one connection.
const holder = globalThis as typeof globalThis & { __roulette?: Store };

function open(): Store {
  const dir = process.env["ROULETTE_DATA_DIR"] || path.join(homedir(), ".privacy-roulette");
  const mediaDir = path.join(dir, "media");
  mkdirSync(mediaDir, { recursive: true, mode: 0o700 });
  // Loaded at runtime so bundlers never try to include the built-in module.
  const { DatabaseSync } = process.getBuiltinModule("node:sqlite");
  const db = new DatabaseSync(path.join(dir, "roulette.sqlite"));
  db.exec(SCHEMA);
  return { db, mediaDir };
}

const store = () => (holder.__roulette ??= open());

export const one = <T>(sql: string, ...args: SQLInputValue[]) =>
  store()
    .db.prepare(sql)
    .get(...args) as T | undefined;
export const all = <T>(sql: string, ...args: SQLInputValue[]) =>
  store()
    .db.prepare(sql)
    .all(...args) as T[];
export const run = (sql: string, ...args: SQLInputValue[]) =>
  store()
    .db.prepare(sql)
    .run(...args);

export const newId = () => randomBytes(12).toString("hex");
export const mediaPath = (id: string, kind: "file" | "thumb") =>
  path.join(store().mediaDir, `${id}.${kind}`);

export function deleteFiles(ids: string[]) {
  for (const id of ids) {
    for (const kind of ["file", "thumb"] as const) {
      try {
        unlinkSync(mediaPath(id, kind));
      } catch (error) {
        if ((error as NodeJS.ErrnoException).code !== "ENOENT") throw error;
      }
    }
  }
}

export function logEvent(roomId: string, type: string, detail: string) {
  run("INSERT INTO events VALUES (?, ?, ?, ?, ?)", newId(), roomId, type, detail, Date.now());
}
