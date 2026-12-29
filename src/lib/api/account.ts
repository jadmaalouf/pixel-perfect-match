import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

import {
  currentUser,
  endSession,
  hashPassword,
  isAdmin,
  limitAttempts,
  startSession,
  verifyPassword,
} from "@/server/auth.server";
import { all, get, now, run } from "@/server/db.server";
import { categories, settings, toProduct, zones } from "@/server/mappers.server";

/** Everything a guest may see. */
export const getStore = createServerFn({ method: "GET" }).handler(() => ({
  user: currentUser(),
  admin: isAdmin(),
  settings: { ...settings(), reviewThresholdCents: null },
  categories: categories().filter((c) => !c.archived),
  products: all("SELECT * FROM products WHERE status = 'published' ORDER BY id DESC").map(
    toProduct,
  ),
  zones: zones().filter((z) => z.active),
}));

const credentials = z.object({
  email: z.string().trim().toLowerCase().email().max(200),
  password: z.string().min(8, "Use at least 8 characters.").max(200),
});

export const register = createServerFn({ method: "POST" })
  .validator(credentials.extend({ name: z.string().trim().min(1).max(100) }))
  .handler(({ data }) => {
    limitAttempts("register");
    if (get("SELECT 1 FROM users WHERE email = ?", data.email)) {
      throw new Error("Could not create the account. Try signing in instead.");
    }
    const result = run(
      "INSERT INTO users (email, name, pass, created_at) VALUES (?, ?, ?, ?)",
      data.email,
      data.name,
      hashPassword(data.password),
      now(),
    );
    startSession(Number(result.lastInsertRowid), false);
  });

export const login = createServerFn({ method: "POST" })
  .validator(credentials)
  .handler(({ data }) => {
    limitAttempts("login");
    const user = get("SELECT id, pass FROM users WHERE email = ?", data.email);
    if (!user || !verifyPassword(data.password, String(user["pass"]))) {
      throw new Error("Wrong email or password.");
    }
    startSession(Number(user["id"]), false);
  });

export const logout = createServerFn({ method: "POST" }).handler(() => endSession(false));
