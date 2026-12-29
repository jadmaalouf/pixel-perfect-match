import { createHash, randomBytes, scryptSync, timingSafeEqual } from "node:crypto";

import {
  deleteCookie,
  getCookie,
  getRequestHeader,
  getRequestIP,
  setCookie,
} from "@tanstack/react-start/server";

import type { User } from "@/lib/types";

import { get, run } from "./db.server";

const USER_COOKIE = "warche_session";
const ADMIN_COOKIE = "warche_admin";

const digest = (token: string) => createHash("sha256").update(token).digest("hex");

export function hashPassword(password: string): string {
  const salt = randomBytes(16);
  return `${salt.toString("hex")}:${scryptSync(password, salt, 64).toString("hex")}`;
}

export function verifyPassword(password: string, stored: string): boolean {
  const [salt = "", hash = ""] = stored.split(":");
  const expected = Buffer.from(hash, "hex");
  const actual = scryptSync(password, Buffer.from(salt, "hex"), 64);
  return expected.length === actual.length && timingSafeEqual(expected, actual);
}

// In-memory limiter: enough for one server process.
const attempts = new Map<string, { count: number; reset: number }>();

export function limitAttempts(scope: string) {
  const key = `${scope}:${getRequestIP({ xForwardedFor: true }) ?? "unknown"}`;
  const entry = attempts.get(key);
  if (!entry || entry.reset < Date.now()) {
    attempts.set(key, { count: 1, reset: Date.now() + 15 * 60_000 });
  } else if (++entry.count > 10) {
    throw new Error("Too many attempts. Please wait 15 minutes.");
  }
}

export function startSession(userId: number | null, isAdmin: boolean) {
  const token = randomBytes(32).toString("hex");
  const days = isAdmin ? 0.5 : 30;
  run("DELETE FROM sessions WHERE expires < ?", Date.now());
  run(
    "INSERT INTO sessions (token, user_id, is_admin, expires) VALUES (?, ?, ?, ?)",
    digest(token),
    userId,
    isAdmin ? 1 : 0,
    Date.now() + days * 86_400_000,
  );
  setCookie(isAdmin ? ADMIN_COOKIE : USER_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: getRequestHeader("x-forwarded-proto") === "https",
    path: "/",
    maxAge: days * 86_400,
  });
}

function session(cookie: string) {
  const token = getCookie(cookie);
  if (!token) return undefined;
  return get("SELECT * FROM sessions WHERE token = ? AND expires > ?", digest(token), Date.now());
}

export function endSession(isAdmin: boolean) {
  const cookie = isAdmin ? ADMIN_COOKIE : USER_COOKIE;
  const token = getCookie(cookie);
  if (token) run("DELETE FROM sessions WHERE token = ?", digest(token));
  deleteCookie(cookie, { path: "/" });
}

export function currentUser(): User | null {
  const s = session(USER_COOKIE);
  if (!s?.["user_id"]) return null;
  const user = get("SELECT id, email, name FROM users WHERE id = ?", s["user_id"]);
  return user ? (user as unknown as User) : null;
}

export function requireUser(): User {
  const user = currentUser();
  if (!user) throw new Error("Please sign in to continue.");
  return user;
}

export const isAdmin = () => Boolean(session(ADMIN_COOKIE)?.["is_admin"]);

export function requireAdmin() {
  if (!isAdmin()) throw new Error("Administrator sign-in required.");
}

export function checkAdminPassword(password: string): boolean {
  const expected = process.env["ADMIN_PASSWORD"];
  if (!expected || expected.length < 8) return false;
  return timingSafeEqual(Buffer.from(digest(password)), Buffer.from(digest(expected)));
}
