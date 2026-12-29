import { mkdirSync } from "node:fs";
import { join } from "node:path";
import type { DatabaseSync, SQLInputValue } from "node:sqlite";

import { seed } from "./seed.server";

export const DATA_DIR = join(
  process.env["WARCHE_DATA_DIR"] ?? process.env["ROULETTE_DATA_DIR"] ?? ".data",
  "warche",
);
export const UPLOAD_DIR = join(DATA_DIR, "uploads");

const SCHEMA = `
CREATE TABLE IF NOT EXISTS users (id INTEGER PRIMARY KEY, email TEXT UNIQUE NOT NULL, name TEXT NOT NULL, pass TEXT NOT NULL, created_at TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS sessions (token TEXT PRIMARY KEY, user_id INTEGER, is_admin INTEGER NOT NULL DEFAULT 0, expires INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS categories (id INTEGER PRIMARY KEY, name TEXT NOT NULL, archived INTEGER NOT NULL DEFAULT 0);
CREATE TABLE IF NOT EXISTS products (
  id INTEGER PRIMARY KEY, sku TEXT UNIQUE NOT NULL, category_id INTEGER NOT NULL, brand TEXT NOT NULL,
  name TEXT NOT NULL, description TEXT NOT NULL, unit TEXT NOT NULL,
  price_cents INTEGER NOT NULL, cost_cents INTEGER, min_qty REAL NOT NULL, step REAL NOT NULL,
  stock REAL NOT NULL, to_order INTEGER NOT NULL, tiers TEXT NOT NULL, specs TEXT NOT NULL, images TEXT NOT NULL,
  status TEXT NOT NULL, demo INTEGER NOT NULL DEFAULT 0, created_at TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS zones (id INTEGER PRIMARY KEY, name TEXT NOT NULL, fee_cents INTEGER NOT NULL, active INTEGER NOT NULL DEFAULT 1, demo INTEGER NOT NULL DEFAULT 0);
CREATE TABLE IF NOT EXISTS settings (key TEXT PRIMARY KEY, value TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS orders (
  id INTEGER PRIMARY KEY, user_id INTEGER NOT NULL, status TEXT NOT NULL, lines TEXT NOT NULL, address TEXT NOT NULL,
  zone TEXT NOT NULL, delivery_cents INTEGER NOT NULL, total_cents INTEGER NOT NULL, idem_key TEXT NOT NULL,
  cancel_requested INTEGER NOT NULL DEFAULT 0, created_at TEXT NOT NULL, UNIQUE(user_id, idem_key));
CREATE TABLE IF NOT EXISTS order_events (id INTEGER PRIMARY KEY, order_id INTEGER NOT NULL, status TEXT NOT NULL, note TEXT NOT NULL, at TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS projects (id INTEGER PRIMARY KEY, user_id INTEGER NOT NULL, name TEXT NOT NULL, location TEXT NOT NULL, budget_cents INTEGER, items TEXT NOT NULL, created_at TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS quotes (
  id INTEGER PRIMARY KEY, user_id INTEGER NOT NULL, status TEXT NOT NULL, request TEXT NOT NULL, location TEXT NOT NULL,
  offer_cents INTEGER, reply TEXT NOT NULL DEFAULT '', valid_until TEXT, created_at TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS audit (id INTEGER PRIMARY KEY, action TEXT NOT NULL, detail TEXT NOT NULL, at TEXT NOT NULL);
`;

let database: DatabaseSync | undefined;

export function db(): DatabaseSync {
  if (!database) {
    mkdirSync(UPLOAD_DIR, { recursive: true });
    // Loaded at runtime so bundlers never try to resolve the Node-only module.
    const { DatabaseSync } = process.getBuiltinModule("node:sqlite");
    database = new DatabaseSync(join(DATA_DIR, "warche.db"));
    database.exec("PRAGMA journal_mode = WAL;");
    database.exec(SCHEMA);
    seed(database);
  }
  return database;
}

export type Row = Record<string, string | number | null>;

export const all = (sql: string, ...params: SQLInputValue[]) =>
  db()
    .prepare(sql)
    .all(...params) as Row[];

export const get = (sql: string, ...params: SQLInputValue[]) =>
  db()
    .prepare(sql)
    .get(...params) as Row | undefined;

export const run = (sql: string, ...params: SQLInputValue[]) =>
  db()
    .prepare(sql)
    .run(...params);

export function transaction<T>(work: () => T): T {
  db().exec("BEGIN IMMEDIATE");
  try {
    const result = work();
    db().exec("COMMIT");
    return result;
  } catch (error) {
    db().exec("ROLLBACK");
    throw error;
  }
}

export const now = () => new Date().toISOString();

export function audit(action: string, detail: string) {
  run("INSERT INTO audit (action, detail, at) VALUES (?, ?, ?)", action, detail, now());
}
