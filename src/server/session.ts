import { randomBytes, randomUUID, scryptSync, timingSafeEqual } from "node:crypto";

import type {
  AllergenTag,
  Dish,
  Profile,
  Restriction,
  SafetyInfo,
  SessionPayload,
  User,
} from "@/lib/types";
import { all, get, parseJson, run } from "./db";

export const SESSION_COOKIE = "caloryn_session";
const SESSION_DAYS = 30;

export const DEFAULT_PROFILE: Profile = {
  displayName: "",
  country: "Lebanon",
  language: "en",
  household: "individual",
  cookingSkill: "comfortable",
  cuisines: ["Lebanese"],
  mealRoutine: { breakfast: "08:00", lunch: "13:00", dinner: "20:00" },
  cookingTime: "30",
  equipment: ["Oven", "Stovetop"],
  budget: "medium",
  eatOutFrequency: "sometimes",
  goals: ["Discover more food variety", "Cook more at home"],
  onboarded: false,
};

interface UserRow {
  id: string;
  email: string;
  name: string;
  password_hash: string;
  is_demo: number;
  created_at: string;
}

function hashPassword(password: string): string {
  const salt = randomBytes(16).toString("hex");
  const derived = scryptSync(password, salt, 64).toString("hex");
  return `${salt}:${derived}`;
}

function verifyPassword(password: string, stored: string): boolean {
  const [salt, key] = stored.split(":");
  if (!salt || !key) return false;
  const derived = scryptSync(password, salt, 64);
  const expected = Buffer.from(key, "hex");
  if (expected.length !== derived.length) return false;
  return timingSafeEqual(derived, expected);
}

export function parseCookies(request: Request): Record<string, string> {
  const header = request.headers.get("cookie") ?? "";
  const cookies: Record<string, string> = {};
  for (const part of header.split(";")) {
    const [rawName, ...rest] = part.trim().split("=");
    if (!rawName) continue;
    cookies[rawName] = decodeURIComponent(rest.join("="));
  }
  return cookies;
}

export function sessionCookie(token: string, maxAge = SESSION_DAYS * 24 * 60 * 60): string {
  return `${SESSION_COOKIE}=${token}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${maxAge}`;
}

export function clearSessionCookie(): string {
  return `${SESSION_COOKIE}=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0`;
}

export function createSession(userId: string): string {
  const token = `${randomUUID()}.${randomBytes(16).toString("hex")}`;
  const expires = new Date(Date.now() + SESSION_DAYS * 24 * 60 * 60 * 1000).toISOString();
  run("INSERT INTO sessions (token, user_id, expires_at) VALUES (?, ?, ?)", token, userId, expires);
  return token;
}

export function destroySession(request: Request): void {
  const token = parseCookies(request)[SESSION_COOKIE];
  if (token) run("DELETE FROM sessions WHERE token = ?", token);
}

export function currentUser(request: Request): UserRow | null {
  const token = parseCookies(request)[SESSION_COOKIE];
  if (!token) return null;
  const row = get<UserRow & { expires_at: string }>(
    `SELECT u.*, s.expires_at FROM sessions s JOIN users u ON u.id = s.user_id WHERE s.token = ?`,
    token,
  );
  if (!row) return null;
  if (new Date(row.expires_at).getTime() < Date.now()) {
    run("DELETE FROM sessions WHERE token = ?", token);
    return null;
  }
  return row;
}

export function publicUser(row: UserRow): User {
  return { id: row.id, email: row.email, name: row.name, createdAt: row.created_at };
}

export function findUserByEmail(email: string): UserRow | undefined {
  return get<UserRow>("SELECT * FROM users WHERE email = ?", email.trim().toLowerCase());
}

export function createUser(email: string, password: string, name: string, isDemo = false): UserRow {
  const id = `usr-${randomUUID()}`;
  const createdAt = new Date().toISOString();
  run(
    "INSERT INTO users (id, email, name, password_hash, is_demo, created_at) VALUES (?, ?, ?, ?, ?, ?)",
    id,
    email.trim().toLowerCase(),
    name || "Cook",
    hashPassword(password),
    isDemo ? 1 : 0,
    createdAt,
  );
  return {
    id,
    email: email.trim().toLowerCase(),
    name: name || "Cook",
    password_hash: "",
    is_demo: isDemo ? 1 : 0,
    created_at: createdAt,
  };
}

export function checkPassword(row: UserRow, password: string): boolean {
  return verifyPassword(password, row.password_hash);
}

export function getProfile(userId: string): Profile {
  const row = get<{ data: string }>("SELECT data FROM profiles WHERE user_id = ?", userId);
  if (!row) return { ...DEFAULT_PROFILE };
  return { ...DEFAULT_PROFILE, ...parseJson<Partial<Profile>>(row.data, {}) };
}

export function saveProfile(userId: string, patch: Partial<Profile>): Profile {
  const merged = { ...getProfile(userId), ...patch };
  run(
    "INSERT INTO profiles (user_id, data) VALUES (?, ?) ON CONFLICT(user_id) DO UPDATE SET data = excluded.data",
    userId,
    JSON.stringify(merged),
  );
  return merged;
}

export function getRestrictions(userId: string): Restriction[] {
  return all<Restriction>(
    "SELECT id, kind, label, notes FROM restrictions WHERE user_id = ? ORDER BY label",
    userId,
  );
}

export function getSession(request: Request): SessionPayload | null {
  const row = currentUser(request);
  if (!row) return null;
  return {
    user: publicUser(row),
    profile: getProfile(row.id),
    restrictions: getRestrictions(row.id),
    isDemo: row.is_demo === 1,
  };
}

export function requireUser(request: Request): UserRow {
  const row = currentUser(request);
  if (!row) {
    const error = new Error("Sign in to continue") as Error & { status?: number };
    error.status = 401;
    throw error;
  }
  return row;
}

/* ------------------------------------------------------------------ */
/* Allergy safety                                                      */
/* ------------------------------------------------------------------ */

const ALLERGEN_KEYWORDS: Record<AllergenTag, string[]> = {
  gluten: ["gluten", "wheat", "flour", "bread", "celiac", "barley", "bulgur"],
  dairy: ["dairy", "milk", "lactose", "cheese", "yogurt", "labneh", "butter", "cream"],
  egg: ["egg", "mayonnaise"],
  nuts: ["nut", "almond", "walnut", "pistachio", "cashew", "hazelnut", "pine nut"],
  peanut: ["peanut"],
  sesame: ["sesame", "tahini", "tahina"],
  fish: ["fish", "tuna", "sardine", "salmon", "sea bass"],
  shellfish: ["shellfish", "shrimp", "prawn", "crab", "lobster"],
  soy: ["soy", "soya", "tofu"],
};

export function allergensForLabels(labels: string[]): AllergenTag[] {
  const matched = new Set<AllergenTag>();
  for (const label of labels) {
    const normalized = label.toLowerCase();
    for (const [tag, keywords] of Object.entries(ALLERGEN_KEYWORDS) as [AllergenTag, string[]][]) {
      if (keywords.some((keyword) => normalized.includes(keyword))) matched.add(tag);
    }
  }
  return [...matched];
}

export function safetyForDish(dish: Dish, restrictions: Restriction[]): SafetyInfo {
  const allergyLabels = restrictions.filter((r) => r.kind !== "avoid").map((r) => r.label);
  const avoidLabels = restrictions.filter((r) => r.kind === "avoid").map((r) => r.label);
  const tags = allergensForLabels([...allergyLabels, ...avoidLabels]);
  const matched = dish.allergens.filter((tag) => tags.includes(tag));
  const blocked = matched.filter((tag) => {
    const fromAvoid = avoidLabels.some((label) => allergensForLabels([label]).includes(tag));
    const fromAllergy = allergyLabels.some((label) => allergensForLabels([label]).includes(tag));
    return fromAllergy || (fromAvoid && !fromAllergy);
  });
  const warnings: string[] = [];
  if (matched.length) {
    warnings.push(
      `Contains ${matched
        .map((tag) => tag.charAt(0).toUpperCase() + tag.slice(1))
        .join(", ")} based on recipe ingredients.`,
    );
  }
  const unknown = dish.ingredients.length === 0;
  if (unknown) {
    warnings.push(
      "This recipe has no ingredient list, so it cannot be checked against your allergies. Treat it as unverified.",
    );
  }
  return { safe: blocked.length === 0, matchedAllergens: matched, unknown, warnings };
}

export function blockedDishIds(dishes: Dish[], restrictions: Restriction[]): Set<string> {
  const blocked = new Set<string>();
  for (const dish of dishes) {
    if (!safetyForDish(dish, restrictions).safe) blocked.add(dish.id);
  }
  return blocked;
}
