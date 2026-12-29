import type {
  AppNotification,
  CookMatch,
  Dish,
  DishWithSafety,
  JournalEntry,
  MealSlot,
  PantryItem,
  PlannedMeal,
  Product,
  Profile,
  Restriction,
  SafetyInfo,
  ScanResultPayload,
  ShoppingItem,
  ShoppingList,
  User,
} from "@/lib/types";
import { MEAL_SLOTS, SLOT_LABELS } from "@/lib/types";

import {
  all,
  get,
  getDb,
  parseJson,
  rowToDish,
  rowToIngredient,
  rowToProduct,
  run,
  unitToGrams,
  type DishRow,
  type IngredientRow,
  type ProductRow,
} from "./db";
import {
  checkPassword,
  clearSessionCookie,
  createSession,
  createUser,
  currentUser,
  DEFAULT_PROFILE,
  destroySession,
  findUserByEmail,
  getProfile,
  getRestrictions,
  publicUser,
  requireUser,
  safetyForDish,
  saveProfile,
  sessionCookie,
} from "./session";
import { answerAssistant } from "./assistant";

/* ------------------------------------------------------------------ */
/* Plumbing                                                            */
/* ------------------------------------------------------------------ */

const JSON_HEADERS = { "content-type": "application/json; charset=utf-8" };

function json(data: unknown, status = 200, headers: Record<string, string> = {}): Response {
  return new Response(JSON.stringify(data), { status, headers: { ...JSON_HEADERS, ...headers } });
}

class HttpError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

function today(): string {
  return new Date().toISOString().slice(0, 10);
}

function addDays(date: string, days: number): string {
  const d = new Date(`${date}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

function normalize(value: string): string {
  return value
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[^a-z0-9\u0600-\u06FF ]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

/* ------------------------------------------------------------------ */
/* Catalogue access                                                    */
/* ------------------------------------------------------------------ */

function allDishes(): Dish[] {
  return all<DishRow>("SELECT * FROM dishes ORDER BY name").map(rowToDish);
}

function dishBySlug(slug: string): Dish | undefined {
  const row = get<DishRow>("SELECT * FROM dishes WHERE slug = ?", slug);
  return row ? rowToDish(row) : undefined;
}

function dishById(id: string): Dish | undefined {
  const row = get<DishRow>("SELECT * FROM dishes WHERE id = ?", id);
  return row ? rowToDish(row) : undefined;
}

function withSafety(dish: Dish, restrictions: Restriction[]): DishWithSafety {
  return { ...dish, safety: safetyForDish(dish, restrictions) };
}

interface PantryRow {
  id: string;
  user_id: string;
  ingredient_id: string | null;
  name: string;
  quantity: number;
  unit: string;
  location: PantryItem["location"];
  category: PantryItem["category"];
  image_key: string;
  purchase_date: string | null;
  expiry_date: string | null;
  notes: string | null;
  status: PantryItem["status"];
  created_at: string;
}

function pantryItems(userId: string): PantryItem[] {
  return all<PantryRow>("SELECT * FROM pantry_items WHERE user_id = ? ORDER BY name", userId).map(
    (row) => ({
      id: row.id,
      ingredientId: row.ingredient_id,
      name: row.name,
      quantity: row.quantity,
      unit: row.unit,
      location: row.location,
      category: row.category,
      imageKey: row.image_key,
      purchaseDate: row.purchase_date,
      expiryDate: row.expiry_date,
      notes: row.notes,
      status: row.status,
      createdAt: row.created_at,
    }),
  );
}

function pantryLookup(userId: string): { names: Set<string>; ingredientIds: Set<string> } {
  const items = pantryItems(userId).filter((item) => item.status !== "finished");
  return {
    names: new Set(items.map((item) => normalize(item.name))),
    ingredientIds: new Set(
      items.map((item) => item.ingredientId).filter((id): id is string => Boolean(id)),
    ),
  };
}

function missingForDish(
  dish: Dish,
  lookup: { names: Set<string>; ingredientIds: Set<string> },
): { have: string[]; missing: { name: string; quantity: number; unit: string }[] } {
  const have: string[] = [];
  const missing: { name: string; quantity: number; unit: string }[] = [];
  for (const item of dish.ingredients) {
    if (item.optional) continue;
    const name = normalize(item.name);
    const inPantry =
      lookup.ingredientIds.has(item.ingredientId) ||
      lookup.names.has(name) ||
      [...lookup.names].some(
        (pantryName) => pantryName.includes(name) || name.includes(pantryName),
      );
    if (inPantry) have.push(item.name);
    else missing.push({ name: item.name, quantity: item.quantity, unit: item.unit });
  }
  return { have, missing };
}

function cookMatches(userId: string, restrictions: Restriction[], profile: Profile): CookMatch[] {
  const lookup = pantryLookup(userId);
  const dishes = allDishes().filter((dish) => dish.mealTypes.some((slot) => slot !== "drink"));
  const matches: CookMatch[] = [];
  for (const dish of dishes) {
    const safety = safetyForDish(dish, restrictions);
    if (!safety.safe) continue;
    const { have, missing } = missingForDish(dish, lookup);
    const total = have.length + missing.length;
    if (total === 0 || have.length === 0) continue;
    const matchPercent = Math.round((have.length / total) * 100);
    const reasons: string[] = [];
    if (missing.length === 0) reasons.push("You have everything for this");
    else if (have.length >= 3) reasons.push(`Uses ${have.length} ingredients you already have`);
    if (profile.cuisines.includes(dish.cuisine)) reasons.push("Matches your saved cuisines");
    if (safety.matchedAllergens.length === 0 && restrictions.length)
      reasons.push("No recorded allergen conflict");
    matches.push({
      dish: { ...dish, safety },
      have,
      missing,
      matchPercent,
      reason: reasons[0] ?? "Uses ingredients from your kitchen",
    });
  }
  return matches.sort(
    (a, b) => b.matchPercent - a.matchPercent || a.missing.length - b.missing.length,
  );
}

/* ------------------------------------------------------------------ */
/* Planner helpers                                                     */
/* ------------------------------------------------------------------ */

function slotForTime(profile: Profile): MealSlot {
  const hour = new Date().getHours();
  const times = profile.mealRoutine || {};
  const toHour = (value: string | undefined, fallback: number) => {
    const parsed = Number((value ?? "").split(":")[0]);
    return Number.isFinite(parsed) ? parsed : fallback;
  };
  if (hour < toHour(times["lunch"], 12))
    return hour < toHour(times["breakfast"], 9) ? "breakfast" : "lunch";
  if (hour < toHour(times["dinner"], 19)) return "lunch";
  return "dinner";
}

function planMeals(
  userId: string,
  from: string,
  to: string,
  restrictions: Restriction[],
): PlannedMeal[] {
  const rows = all<{
    id: string;
    date: string;
    slot: MealSlot;
    dish_id: string;
    servings: number;
    status: PlannedMeal["status"];
    note: string | null;
  }>(
    `SELECT id, date, slot, dish_id, servings, status, note FROM planned_meals
     WHERE user_id = ? AND date >= ? AND date <= ?
     ORDER BY date, CASE slot WHEN 'breakfast' THEN 1 WHEN 'lunch' THEN 2 WHEN 'dinner' THEN 3 WHEN 'snack' THEN 4 ELSE 5 END`,
    userId,
    from,
    to,
  );
  const lookup = pantryLookup(userId);
  const meals: PlannedMeal[] = [];
  for (const row of rows) {
    const dish = dishById(row.dish_id);
    if (!dish) continue;
    const safety = safetyForDish(dish, restrictions);
    const { have, missing } = missingForDish(dish, lookup);
    const reason =
      missing.length === 0
        ? "You have everything for this"
        : have.length >= 3
          ? `Uses ${have.length} ingredients you have`
          : `Needs ${missing.length} ingredient${missing.length === 1 ? "" : "s"}`;
    meals.push({
      id: row.id,
      date: row.date,
      slot: row.slot,
      servings: row.servings,
      status: row.status,
      note: row.note,
      dish: { ...dish, safety },
      missing,
      haveCount: have.length,
      reason,
    });
  }
  return meals;
}

function suggestionsFor(
  userId: string,
  slot: MealSlot,
  restrictions: Restriction[],
  profile: Profile,
  date: string,
  limit = 8,
): {
  dish: DishWithSafety;
  reason: string;
  missing: { name: string; quantity: number; unit: string }[];
}[] {
  const lookup = pantryLookup(userId);
  const recent = new Set(
    all<{ dish_id: string }>(
      "SELECT dish_id FROM planned_meals WHERE user_id = ? AND date >= ? AND date <= ?",
      userId,
      addDays(date, -3),
      addDays(date, 3),
    ).map((row) => row.dish_id),
  );
  const disliked = restrictions.filter((r) => r.kind === "avoid").map((r) => normalize(r.label));
  const maxTime = Number(profile.cookingTime) || 45;

  const scored = allDishes()
    .filter((dish) => dish.mealTypes.includes(slot))
    .map((dish) => {
      const safety = safetyForDish(dish, restrictions);
      if (!safety.safe) return null;
      const { have, missing } = missingForDish(dish, lookup);
      let score = 0;
      const reasons: string[] = [];
      if (missing.length === 0) {
        score += 40;
        reasons.push("You have everything for this");
      } else if (have.length >= 3) {
        score += 18;
        reasons.push(`Uses ${have.length} ingredients you have`);
      }
      if (profile.cuisines.includes(dish.cuisine)) {
        score += 14;
        reasons.push("Matches your saved cuisines");
      }
      const totalTime = dish.prepMinutes + dish.cookMinutes;
      if (totalTime <= maxTime) {
        score += 10;
        reasons.push(`Ready in about ${totalTime} minutes`);
      }
      if (dish.traditional) score += 3;
      if (recent.has(dish.id)) score -= 30;
      if (
        disliked.some(
          (item) =>
            normalize(dish.name).includes(item) ||
            dish.ingredients.some((ing) => normalize(ing.name).includes(item)),
        )
      ) {
        score -= 45;
      }
      return {
        dish: { ...dish, safety },
        score,
        reason: reasons[0] ?? "A good fit for this meal",
        missing,
      };
    })
    .filter((item): item is NonNullable<typeof item> => item !== null)
    .sort((a, b) => b.score - a.score);

  return scored.slice(0, limit).map(({ dish, reason, missing }) => ({ dish, reason, missing }));
}

function generatePlan(
  userId: string,
  restrictions: Restriction[],
  profile: Profile,
  from: string,
  days: number,
): number {
  let created = 0;
  for (let offset = 0; offset < days; offset += 1) {
    const date = addDays(from, offset);
    for (const slot of ["breakfast", "lunch", "dinner"] as MealSlot[]) {
      const existing = get<{ id: string }>(
        "SELECT id FROM planned_meals WHERE user_id = ? AND date = ? AND slot = ?",
        userId,
        date,
        slot,
      );
      if (existing) continue;
      const [best] = suggestionsFor(userId, slot, restrictions, profile, date, 1);
      if (!best) continue;
      run(
        "INSERT INTO planned_meals (id, user_id, date, slot, dish_id, servings, status, note, created_at) VALUES (?, ?, ?, ?, ?, ?, 'planned', NULL, ?)",
        `pm-${crypto.randomUUID()}`,
        userId,
        date,
        slot,
        best.dish.id,
        Math.min(profile.household === "family" ? 4 : 2, 6),
        new Date().toISOString(),
      );
      created += 1;
    }
  }
  return created;
}

/* ------------------------------------------------------------------ */
/* Shopping helpers                                                    */
/* ------------------------------------------------------------------ */

function listsFor(userId: string): ShoppingList[] {
  const lists = all<{ id: string; name: string; created_at: string }>(
    "SELECT id, name, created_at FROM shopping_lists WHERE user_id = ? ORDER BY created_at DESC",
    userId,
  );
  return lists.map((list) => ({
    id: list.id,
    name: list.name,
    createdAt: list.created_at,
    items: all<ShoppingItem>(
      "SELECT id, list_id AS listId, name, quantity, unit, category, checked, ingredient_id AS ingredientId, note FROM shopping_items WHERE user_id = ? AND list_id = ? ORDER BY category, name",
      userId,
      list.id,
    ).map((item) => ({ ...item, checked: Boolean(item.checked) })),
  }));
}

function ensureList(userId: string, listId?: string | null): string {
  if (listId) {
    const existing = get<{ id: string }>(
      "SELECT id FROM shopping_lists WHERE id = ? AND user_id = ?",
      listId,
      userId,
    );
    if (existing) return existing.id;
  }
  const existing = get<{ id: string }>(
    "SELECT id FROM shopping_lists WHERE user_id = ? ORDER BY created_at DESC",
    userId,
  );
  if (existing) return existing.id;
  const id = `sl-${crypto.randomUUID()}`;
  run(
    "INSERT INTO shopping_lists (id, user_id, name, created_at) VALUES (?, ?, ?, ?)",
    id,
    userId,
    "Shopping list",
    new Date().toISOString(),
  );
  return id;
}

function addShoppingItem(
  userId: string,
  listId: string,
  item: {
    name: string;
    quantity: number;
    unit: string;
    category: string;
    ingredientId?: string | null;
  },
): void {
  const existing = get<{ id: string; quantity: number; unit: string }>(
    "SELECT id, quantity, unit FROM shopping_items WHERE user_id = ? AND list_id = ? AND lower(name) = lower(?)",
    userId,
    listId,
    item.name,
  );
  if (existing && existing.unit === item.unit) {
    run(
      "UPDATE shopping_items SET quantity = ? WHERE id = ?",
      existing.quantity + item.quantity,
      existing.id,
    );
    return;
  }
  run(
    "INSERT INTO shopping_items (id, user_id, list_id, name, quantity, unit, category, checked, ingredient_id, note) VALUES (?, ?, ?, ?, ?, ?, ?, 0, ?, NULL)",
    `si-${crypto.randomUUID()}`,
    userId,
    listId,
    item.name,
    item.quantity,
    item.unit,
    item.category,
    item.ingredientId ?? null,
  );
}

/* ------------------------------------------------------------------ */
/* Notifications                                                       */
/* ------------------------------------------------------------------ */

function notificationsFor(userId: string): AppNotification[] {
  const stored = all<AppNotification>(
    `SELECT id, kind, title, body, read, href, created_at AS createdAt FROM notifications WHERE user_id = ? ORDER BY created_at DESC`,
    userId,
  ).map((row) => ({ ...row, read: Boolean(row.read) }));

  const expiring = pantryItems(userId)
    .filter((item) => item.expiryDate && item.status !== "finished")
    .filter((item) => {
      const days = Math.ceil(
        (new Date(`${item.expiryDate}T00:00:00Z`).getTime() - Date.now()) / 86_400_000,
      );
      return days <= 3 && days >= -1;
    })
    .map<AppNotification>((item) => ({
      id: `expiry-${item.id}`,
      kind: "expiry",
      title: `${item.name} is best used soon`,
      body: `Best-before ${item.expiryDate}. Plan a meal around it, or freeze it if that suits the food.`,
      read: false,
      href: "/kitchen",
      createdAt: new Date().toISOString(),
    }));

  return [...expiring, ...stored];
}

/* ------------------------------------------------------------------ */
/* Demo content                                                        */
/* ------------------------------------------------------------------ */

const DEMO_PANTRY: [string, number, string, PantryItem["location"]][] = [
  ["labneh", 250, "g", "fridge"],
  ["tomato", 400, "g", "fridge"],
  ["cucumber", 300, "g", "fridge"],
  ["egg", 6, "piece", "fridge"],
  ["pita-bread", 4, "piece", "pantry"],
  ["olive-oil", 500, "ml", "pantry"],
  ["lentils", 500, "g", "pantry"],
  ["rice", 1000, "g", "pantry"],
  ["onion", 500, "g", "pantry"],
  ["garlic", 40, "g", "pantry"],
  ["lemon", 4, "piece", "fridge"],
  ["zaatar", 150, "g", "pantry"],
  ["chickpeas", 400, "g", "pantry"],
  ["parsley", 60, "g", "fridge"],
];

function seedDemoContent(userId: string) {
  const ingredients = all<IngredientRow>("SELECT * FROM ingredients");
  const bySlug = new Map(ingredients.map((row) => [row.slug, rowToIngredient(row)]));
  const now = new Date().toISOString();

  for (const [slug, quantity, unit, location] of DEMO_PANTRY) {
    const ing = bySlug.get(slug);
    if (!ing) continue;
    const expiry = location === "fridge" ? addDays(today(), slug === "parsley" ? 2 : 6) : null;
    run(
      `INSERT INTO pantry_items (id, user_id, ingredient_id, name, quantity, unit, location, category, image_key, purchase_date, expiry_date, notes, status, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NULL, 'in-stock', ?)`,
      `pi-${crypto.randomUUID()}`,
      userId,
      ing.id,
      ing.name,
      quantity,
      unit,
      location,
      ing.category,
      ing.imageKey,
      addDays(today(), -3),
      expiry,
      now,
    );
  }

  saveProfile(userId, {
    ...DEFAULT_PROFILE,
    displayName: "Guest cook",
    onboarded: true,
    cuisines: ["Lebanese", "Mediterranean"],
    goals: ["Discover more food variety", "Use ingredients already available"],
  });

  run(
    "INSERT INTO restrictions (id, user_id, kind, label, notes) VALUES (?, ?, 'avoid', 'Very spicy food', 'Prefers mild chili')",
    `rs-${crypto.randomUUID()}`,
    userId,
  );

  generatePlan(userId, getRestrictions(userId), getProfile(userId), today(), 7);

  const hummus = dishBySlug("hummus");
  const tabbouleh = dishBySlug("tabbouleh");
  if (hummus) {
    run(
      "INSERT OR IGNORE INTO favorites (user_id, item_type, item_id, created_at) VALUES (?, 'dish', ?, ?)",
      userId,
      hummus.id,
      now,
    );
  }
  if (tabbouleh) {
    run(
      "INSERT OR IGNORE INTO favorites (user_id, item_type, item_id, created_at) VALUES (?, 'dish', ?, ?)",
      userId,
      tabbouleh.id,
      now,
    );
  }

  const listId = ensureList(userId);
  addShoppingItem(userId, listId, {
    name: "Fresh mint",
    quantity: 1,
    unit: "bunch",
    category: "Produce",
  });
  addShoppingItem(userId, listId, {
    name: "Pine nuts",
    quantity: 100,
    unit: "g",
    category: "Nuts & seeds",
  });

  run(
    "INSERT INTO notifications (id, user_id, kind, title, body, read, href, created_at) VALUES (?, ?, 'tip', 'Welcome to Caloryn', 'Your kitchen is stocked with sample ingredients so you can try the planner and scanner right away.', 0, '/kitchen', ?)",
    `nt-${crypto.randomUUID()}`,
    userId,
    now,
  );
}

/* ------------------------------------------------------------------ */
/* Body parsing                                                        */
/* ------------------------------------------------------------------ */

async function readBody(request: Request): Promise<Record<string, unknown>> {
  const text = await request.text();
  if (!text) return {};
  try {
    const parsed = JSON.parse(text) as unknown;
    return typeof parsed === "object" && parsed !== null ? (parsed as Record<string, unknown>) : {};
  } catch {
    throw new HttpError(400, "Expected a JSON body");
  }
}

function str(value: unknown, fallback = ""): string {
  return typeof value === "string" ? value : fallback;
}

function num(value: unknown, fallback = 0): number {
  if (value === null || value === undefined || value === "") return fallback;
  const parsed = typeof value === "number" ? value : Number(value);
  return Number.isFinite(parsed) ? parsed : fallback;
}

function bool(value: unknown): boolean {
  return value === true || value === "true" || value === 1;
}

/* ------------------------------------------------------------------ */
/* Router                                                              */
/* ------------------------------------------------------------------ */

export async function handleApi(request: Request): Promise<Response> {
  const url = new URL(request.url);
  const path = url.pathname.replace(/^\/api\/?/, "").replace(/\/$/, "");
  const segments = path.split("/").filter(Boolean);
  const method = request.method.toUpperCase();

  try {
    /* ---------------- auth ---------------- */
    if (segments[0] === "auth") {
      const action = segments[1];
      if (method === "POST" && action === "register") {
        const body = await readBody(request);
        const email = str(body["email"]).trim();
        const password = str(body["password"]);
        const name = str(body["name"]).trim();
        if (!email.includes("@")) throw new HttpError(400, "Enter a valid email address");
        if (password.length < 8)
          throw new HttpError(400, "Use at least 8 characters for your password");
        if (findUserByEmail(email))
          throw new HttpError(409, "An account with this email already exists");
        const user = createUser(email, password, name);
        saveProfile(user.id, { ...DEFAULT_PROFILE, displayName: name });
        const token = createSession(user.id);
        return json(
          {
            user: publicUser(user),
            profile: getProfile(user.id),
            restrictions: [],
            isDemo: false,
          },
          201,
          { "set-cookie": sessionCookie(token) },
        );
      }
      if (method === "POST" && action === "login") {
        const body = await readBody(request);
        const user = findUserByEmail(str(body["email"]));
        if (!user || !checkPassword(user, str(body["password"]))) {
          throw new HttpError(401, "Email or password is not correct");
        }
        const token = createSession(user.id);
        return json(
          {
            user: publicUser(user),
            profile: getProfile(user.id),
            restrictions: getRestrictions(user.id),
            isDemo: user.is_demo === 1,
          },
          200,
          { "set-cookie": sessionCookie(token) },
        );
      }
      if (method === "POST" && action === "demo") {
        const existing = currentUser(request);
        if (existing) {
          return json({
            user: publicUser(existing),
            profile: getProfile(existing.id),
            restrictions: getRestrictions(existing.id),
            isDemo: existing.is_demo === 1,
          });
        }
        const user = createUser(
          `guest-${crypto.randomUUID().slice(0, 8)}@caloryn.local`,
          crypto.randomUUID(),
          "Guest cook",
          true,
        );
        seedDemoContent(user.id);
        const token = createSession(user.id);
        return json(
          {
            user: publicUser(user),
            profile: getProfile(user.id),
            restrictions: getRestrictions(user.id),
            isDemo: true,
          },
          201,
          { "set-cookie": sessionCookie(token) },
        );
      }
      if (method === "POST" && action === "logout") {
        destroySession(request);
        return json({ ok: true }, 200, { "set-cookie": clearSessionCookie() });
      }
    }

    if (segments[0] === "session" && method === "GET") {
      const user = currentUser(request);
      if (!user) return json({ user: null }, 200);
      return json({
        user: publicUser(user),
        profile: getProfile(user.id),
        restrictions: getRestrictions(user.id),
        isDemo: user.is_demo === 1,
      });
    }

    /* ---------------- profile ---------------- */
    if (segments[0] === "profile" && method === "PUT") {
      const user = requireUser(request);
      const body = await readBody(request);
      const patch: Partial<Profile> = {};
      const keys: (keyof Profile)[] = [
        "displayName",
        "country",
        "language",
        "household",
        "cookingSkill",
        "cookingTime",
        "budget",
        "eatOutFrequency",
      ];
      for (const key of keys) {
        if (typeof body[key] === "string") (patch as Record<string, unknown>)[key] = body[key];
      }
      for (const key of ["cuisines", "equipment", "goals"] as const) {
        if (Array.isArray(body[key]))
          (patch as Record<string, unknown>)[key] = (body[key] as unknown[]).filter(
            (v) => typeof v === "string",
          );
      }
      if (body["mealRoutine"] && typeof body["mealRoutine"] === "object") {
        patch.mealRoutine = body["mealRoutine"] as Record<string, string>;
      }
      if (typeof body["onboarded"] === "boolean") patch.onboarded = body["onboarded"];
      const profile = saveProfile(user.id, patch);
      return json({ profile, restrictions: getRestrictions(user.id) });
    }

    if (segments[0] === "restrictions") {
      const user = requireUser(request);
      if (method === "POST") {
        const body = await readBody(request);
        const label = str(body["label"]).trim();
        if (!label) throw new HttpError(400, "Add what to avoid");
        const kind = ["allergy", "intolerance", "avoid"].includes(str(body["kind"]))
          ? str(body["kind"])
          : "allergy";
        run(
          "INSERT INTO restrictions (id, user_id, kind, label, notes) VALUES (?, ?, ?, ?, ?)",
          `rs-${crypto.randomUUID()}`,
          user.id,
          kind,
          label,
          str(body["notes"]) || null,
        );
        return json({ restrictions: getRestrictions(user.id) }, 201);
      }
      if (method === "DELETE" && segments[1]) {
        run("DELETE FROM restrictions WHERE id = ? AND user_id = ?", segments[1], user.id);
        return json({ restrictions: getRestrictions(user.id) });
      }
    }

    /* ---------------- catalogue ---------------- */
    if (segments[0] === "catalog" && method === "GET") {
      const user = currentUser(request);
      const restrictions = user ? getRestrictions(user.id) : [];
      const q = normalize(url.searchParams.get("q") ?? "");
      const type = url.searchParams.get("type") ?? "all";
      const category = url.searchParams.get("category") ?? "";
      const mealType = url.searchParams.get("mealType") ?? "";
      const cuisine = url.searchParams.get("cuisine") ?? "";
      const limit = Math.min(num(url.searchParams.get("limit"), 30), 100);

      const dishes = allDishes()
        .filter((dish) => {
          if (category && dish.cuisine.toLowerCase() !== category.toLowerCase()) return false;
          if (mealType && !dish.mealTypes.includes(mealType as MealSlot)) return false;
          if (cuisine && dish.cuisine.toLowerCase() !== cuisine.toLowerCase()) return false;
          if (!q) return true;
          const haystack = normalize(
            [
              dish.name,
              dish.nameAr,
              dish.cuisine,
              ...dish.aliases,
              ...dish.ingredients.map((i) => i.name),
            ].join(" "),
          );
          return haystack.includes(q);
        })
        .map((dish) => withSafety(dish, restrictions));

      const ingredients = all<IngredientRow>("SELECT * FROM ingredients ORDER BY name")
        .map(rowToIngredient)
        .filter((ing) => {
          if (category && ing.category !== category) return false;
          if (!q) return true;
          return normalize([ing.name, ing.nameAr, ...ing.aliases].join(" ")).includes(q);
        });

      const products = all<ProductRow>("SELECT * FROM products ORDER BY brand, name")
        .map(rowToProduct)
        .filter((product) => {
          if (!q) return true;
          return normalize(
            [product.name, product.nameAr, product.brand, product.barcode].join(" "),
          ).includes(q);
        });

      return json({
        dishes: type === "ingredients" || type === "products" ? [] : dishes.slice(0, limit),
        ingredients: type === "dishes" || type === "products" ? [] : ingredients.slice(0, limit),
        products: type === "dishes" || type === "ingredients" ? [] : products.slice(0, limit),
        total: dishes.length + ingredients.length + products.length,
      });
    }

    if (segments[0] === "dishes" && segments[1] && method === "GET") {
      const user = currentUser(request);
      const restrictions = user ? getRestrictions(user.id) : [];
      const dish = dishBySlug(segments[1]);
      if (!dish) throw new HttpError(404, "That recipe is not in the catalogue");
      const lookup = user
        ? pantryLookup(user.id)
        : { names: new Set<string>(), ingredientIds: new Set<string>() };
      const { have, missing } = missingForDish(dish, lookup);
      const favorite = user
        ? Boolean(
            get(
              "SELECT 1 FROM favorites WHERE user_id = ? AND item_type = 'dish' AND item_id = ?",
              user.id,
              dish.id,
            ),
          )
        : false;
      return json({ dish: withSafety(dish, restrictions), have, missing, favorite });
    }

    if (segments[0] === "ingredients" && segments[1] && method === "GET") {
      const row = get<IngredientRow>("SELECT * FROM ingredients WHERE slug = ?", segments[1]);
      if (!row) throw new HttpError(404, "That ingredient is not in the catalogue");
      const ingredient = rowToIngredient(row);
      const dishes = allDishes()
        .filter((dish) => dish.ingredients.some((item) => item.ingredientId === ingredient.id))
        .slice(0, 12);
      const user = currentUser(request);
      const restrictions = user ? getRestrictions(user.id) : [];
      return json({ ingredient, dishes: dishes.map((dish) => withSafety(dish, restrictions)) });
    }

    if (segments[0] === "products" && segments[1] && method === "GET") {
      const productRow = get<ProductRow>(
        "SELECT * FROM products WHERE barcode = ? OR id = ?",
        segments[1],
        segments[1],
      );
      if (!productRow) throw new HttpError(404, "No product matches that barcode");
      return json({ product: rowToProduct(productRow) });
    }

    /* ---------------- pantry ---------------- */
    if (segments[0] === "pantry") {
      const user = requireUser(request);
      if (method === "GET") {
        const items = pantryItems(user.id);
        return json({ items });
      }
      if (method === "POST" && !segments[1]) {
        const body = await readBody(request);
        const ingredientId = str(body["ingredientId"]) || null;
        let name = str(body["name"]).trim();
        let category = str(body["category"], "vegetable") as PantryItem["category"];
        let imageKey = str(body["imageKey"], "produce");
        if (ingredientId) {
          const row = get<IngredientRow>(
            "SELECT * FROM ingredients WHERE id = ? OR slug = ?",
            ingredientId,
            ingredientId,
          );
          if (row) {
            const ing = rowToIngredient(row);
            name = name || ing.name;
            category = ing.category;
            imageKey = ing.imageKey;
          }
        }
        if (!name) throw new HttpError(400, "Add a name for this ingredient");
        const id = `pi-${crypto.randomUUID()}`;
        run(
          `INSERT INTO pantry_items (id, user_id, ingredient_id, name, quantity, unit, location, category, image_key, purchase_date, expiry_date, notes, status, created_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'in-stock', ?)`,
          id,
          user.id,
          ingredientId,
          name,
          num(body["quantity"], 1),
          str(body["unit"], "g"),
          str(body["location"], "pantry"),
          category,
          imageKey,
          str(body["purchaseDate"]) || null,
          str(body["expiryDate"]) || null,
          str(body["notes"]) || null,
          new Date().toISOString(),
        );
        return json({ items: pantryItems(user.id) }, 201);
      }
      if (method === "PATCH" && segments[1]) {
        const body = await readBody(request);
        const existing = get<PantryRow>(
          "SELECT * FROM pantry_items WHERE id = ? AND user_id = ?",
          segments[1],
          user.id,
        );
        if (!existing) throw new HttpError(404, "That pantry item no longer exists");
        run(
          `UPDATE pantry_items SET name = ?, quantity = ?, unit = ?, location = ?, category = ?, expiry_date = ?, purchase_date = ?, notes = ?, status = ? WHERE id = ? AND user_id = ?`,
          str(body["name"], existing.name),
          num(body["quantity"], existing.quantity),
          str(body["unit"], existing.unit),
          str(body["location"], existing.location),
          str(body["category"], existing.category),
          "expiryDate" in body ? str(body["expiryDate"]) || null : existing.expiry_date,
          "purchaseDate" in body ? str(body["purchaseDate"]) || null : existing.purchase_date,
          "notes" in body ? str(body["notes"]) || null : existing.notes,
          str(body["status"], existing.status),
          existing.id,
          user.id,
        );
        return json({ items: pantryItems(user.id) });
      }
      if (method === "DELETE" && segments[1]) {
        run("DELETE FROM pantry_items WHERE id = ? AND user_id = ?", segments[1], user.id);
        return json({ items: pantryItems(user.id) });
      }
      if (method === "POST" && segments[1] && segments[2] === "consume") {
        const existing = get<PantryRow>(
          "SELECT * FROM pantry_items WHERE id = ? AND user_id = ?",
          segments[1],
          user.id,
        );
        if (!existing) throw new HttpError(404, "That pantry item no longer exists");
        const remaining = Math.max(
          0,
          existing.quantity - num((await readBody(request))["quantity"], existing.quantity),
        );
        run(
          "UPDATE pantry_items SET quantity = ?, status = ? WHERE id = ? AND user_id = ?",
          remaining,
          remaining === 0 ? "finished" : existing.status,
          existing.id,
          user.id,
        );
        return json({ items: pantryItems(user.id) });
      }
    }

    /* ---------------- cook with what you have ---------------- */
    if (segments[0] === "cook" && method === "GET") {
      const user = requireUser(request);
      const profile = getProfile(user.id);
      const matches = cookMatches(user.id, getRestrictions(user.id), profile);
      return json({
        matches: matches.slice(0, Math.min(num(url.searchParams.get("limit"), 12), 30)),
      });
    }

    /* ---------------- meal plan ---------------- */
    if (segments[0] === "plan") {
      const user = requireUser(request);
      const restrictions = getRestrictions(user.id);
      if (method === "GET" && segments[1] === "suggestions") {
        const slot = (url.searchParams.get("slot") ?? "lunch") as MealSlot;
        const date = url.searchParams.get("date") ?? today();
        return json({
          suggestions: suggestionsFor(user.id, slot, restrictions, getProfile(user.id), date, 10),
        });
      }
      if (method === "GET") {
        const from = url.searchParams.get("from") ?? today();
        const to = url.searchParams.get("to") ?? addDays(from, 29);
        return json({ meals: planMeals(user.id, from, to, restrictions) });
      }
      if (method === "POST" && segments[1] === "generate") {
        const body = await readBody(request);
        const from = str(body["from"]) || today();
        const days = Math.min(num(body["days"], 7), 30);
        const created = generatePlan(user.id, restrictions, getProfile(user.id), from, days);
        return json({
          created,
          meals: planMeals(user.id, from, addDays(from, days - 1), restrictions),
        });
      }
      if (method === "POST" && segments[1] === "meals") {
        const body = await readBody(request);
        const dishId = str(body["dishId"]);
        const dish = dishById(dishId);
        if (!dish) throw new HttpError(400, "Pick a recipe to plan");
        const date = str(body["date"]) || today();
        const slot = str(body["slot"], "lunch");
        const id = `pm-${crypto.randomUUID()}`;
        run(
          "INSERT INTO planned_meals (id, user_id, date, slot, dish_id, servings, status, note, created_at) VALUES (?, ?, ?, ?, ?, ?, 'planned', ?, ?)",
          id,
          user.id,
          date,
          slot,
          dish.id,
          num(body["servings"], 2),
          str(body["note"]) || null,
          new Date().toISOString(),
        );
        return json(
          { meals: planMeals(user.id, addDays(date, -1), addDays(date, 1), restrictions) },
          201,
        );
      }
      if (method === "PATCH" && segments[1] === "meals" && segments[2]) {
        const body = await readBody(request);
        const existing = get<{
          id: string;
          date: string;
          slot: string;
          dish_id: string;
          servings: number;
          status: string;
          note: string | null;
        }>("SELECT * FROM planned_meals WHERE id = ? AND user_id = ?", segments[2], user.id);
        if (!existing) throw new HttpError(404, "That planned meal is no longer here");
        run(
          "UPDATE planned_meals SET date = ?, slot = ?, dish_id = ?, servings = ?, status = ?, note = ? WHERE id = ? AND user_id = ?",
          str(body["date"], existing.date),
          str(body["slot"], existing.slot),
          str(body["dishId"], existing.dish_id),
          num(body["servings"], existing.servings),
          str(body["status"], existing.status),
          "note" in body ? str(body["note"]) || null : existing.note,
          existing.id,
          user.id,
        );
        return json({
          meals: planMeals(
            user.id,
            addDays(existing.date, -1),
            addDays(existing.date, 1),
            restrictions,
          ),
        });
      }
      if (method === "DELETE" && segments[1] === "meals" && segments[2]) {
        run("DELETE FROM planned_meals WHERE id = ? AND user_id = ?", segments[2], user.id);
        return json({ ok: true });
      }
    }

    /* ---------------- shopping ---------------- */
    if (segments[0] === "shopping") {
      const user = requireUser(request);
      if (method === "GET") {
        return json({ lists: listsFor(user.id) });
      }
      if (method === "POST" && segments[1] === "lists") {
        const body = await readBody(request);
        const id = `sl-${crypto.randomUUID()}`;
        run(
          "INSERT INTO shopping_lists (id, user_id, name, created_at) VALUES (?, ?, ?, ?)",
          id,
          user.id,
          str(body["name"], "Shopping list"),
          new Date().toISOString(),
        );
        return json({ lists: listsFor(user.id) }, 201);
      }
      if (method === "DELETE" && segments[1] === "lists" && segments[2]) {
        run("DELETE FROM shopping_items WHERE list_id = ? AND user_id = ?", segments[2], user.id);
        run("DELETE FROM shopping_lists WHERE id = ? AND user_id = ?", segments[2], user.id);
        return json({ lists: listsFor(user.id) });
      }
      if (method === "POST" && segments[1] === "items") {
        const body = await readBody(request);
        const listId = ensureList(user.id, str(body["listId"]) || null);
        addShoppingItem(user.id, listId, {
          name: str(body["name"]).trim(),
          quantity: num(body["quantity"], 1),
          unit: str(body["unit"], "g"),
          category: str(body["category"], "Other"),
          ingredientId: str(body["ingredientId"]) || null,
        });
        return json({ lists: listsFor(user.id) }, 201);
      }
      if (method === "PATCH" && segments[1] === "items" && segments[2]) {
        const body = await readBody(request);
        const existing = get<{
          id: string;
          name: string;
          quantity: number;
          unit: string;
          checked: number;
        }>("SELECT * FROM shopping_items WHERE id = ? AND user_id = ?", segments[2], user.id);
        if (!existing) throw new HttpError(404, "That item is no longer on the list");
        run(
          "UPDATE shopping_items SET checked = ?, name = ?, quantity = ?, unit = ? WHERE id = ? AND user_id = ?",
          "checked" in body ? (bool(body["checked"]) ? 1 : 0) : existing.checked,
          str(body["name"], existing.name),
          num(body["quantity"], existing.quantity),
          str(body["unit"], existing.unit),
          existing.id,
          user.id,
        );
        return json({ lists: listsFor(user.id) });
      }
      if (method === "DELETE" && segments[1] === "items" && segments[2]) {
        run("DELETE FROM shopping_items WHERE id = ? AND user_id = ?", segments[2], user.id);
        return json({ lists: listsFor(user.id) });
      }
      if (method === "POST" && segments[1] === "from-dish") {
        const body = await readBody(request);
        const dish = dishById(str(body["dishId"])) ?? dishBySlug(str(body["dishId"]));
        if (!dish) throw new HttpError(400, "Pick a recipe first");
        const servings = num(body["servings"], dish.servings);
        const factor = servings / dish.servings;
        const listId = ensureList(user.id, str(body["listId"]) || null);
        const lookup = pantryLookup(user.id);
        const { missing } = missingForDish(dish, lookup);
        const added: string[] = [];
        for (const item of missing) {
          const ingredient = get<IngredientRow>(
            "SELECT * FROM ingredients WHERE name = ?",
            item.name,
          );
          addShoppingItem(user.id, listId, {
            name: item.name,
            quantity: Math.max(1, Math.round(item.quantity * factor)),
            unit: item.unit,
            category: ingredient ? categoryLabel(ingredient.category) : "Other",
            ingredientId: ingredient?.id ?? null,
          });
          added.push(item.name);
        }
        return json({ lists: listsFor(user.id), added });
      }
      if (method === "POST" && segments[1] === "from-plan") {
        const body = await readBody(request);
        const from = str(body["from"]) || today();
        const to = str(body["to"]) || addDays(from, 6);
        const listId = ensureList(user.id, str(body["listId"]) || null);
        const meals = planMeals(user.id, from, to, getRestrictions(user.id));
        const added = new Set<string>();
        for (const meal of meals) {
          for (const item of meal.missing) {
            const ingredient = get<IngredientRow>(
              "SELECT * FROM ingredients WHERE name = ?",
              item.name,
            );
            addShoppingItem(user.id, listId, {
              name: item.name,
              quantity: Math.max(
                1,
                Math.round(item.quantity * (meal.servings / meal.dish.servings)),
              ),
              unit: item.unit,
              category: ingredient ? categoryLabel(ingredient.category) : "Other",
              ingredientId: ingredient?.id ?? null,
            });
            added.add(item.name);
          }
        }
        return json({ lists: listsFor(user.id), added: [...added] });
      }
    }

    /* ---------------- scan ---------------- */
    if (segments[0] === "scan") {
      const user = requireUser(request);
      const restrictions = getRestrictions(user.id);
      if (method === "POST" && segments[1] === "analyze") {
        const body = await readBody(request);
        const kind = str(body["kind"], "photo");
        const query = normalize(str(body["query"]));
        const barcode = str(body["barcode"]).trim();

        if (kind === "barcode") {
          const productRow = barcode
            ? get<ProductRow>("SELECT * FROM products WHERE barcode = ?", barcode)
            : undefined;
          const product = productRow ? rowToProduct(productRow) : undefined;
          const result: ScanResultPayload = product
            ? {
                kind: "barcode",
                mode: "identified",
                message: `Found a product record for barcode ${barcode}.`,
                candidates: [],
                product,
                extracted: product.nutritionPerServing,
                disclaimer:
                  product.verification === "sample"
                    ? "This is a sample catalogue record, not a live barcode database. Check the package label before relying on it."
                    : "Values come from the product label record. Check the package for the latest version.",
              }
            : {
                kind: "barcode",
                mode: "not-found",
                message: barcode
                  ? "No product matches that barcode in the catalogue yet."
                  : "Enter the barcode printed under the barcode bars.",
                candidates: [],
                product: null,
                extracted: null,
                disclaimer:
                  "Barcode lookup is not connected to a live product database, so unknown barcodes need manual entry or a label scan.",
              };
          return json({ result });
        }

        if (kind === "label") {
          const result: ScanResultPayload = {
            kind: "label",
            mode: "manual",
            message:
              "Automatic label reading (OCR) is not configured on this deployment. Type the values from the label and Caloryn will store them as label data needing confirmation.",
            candidates: [],
            product: null,
            extracted: null,
            disclaimer:
              "Values you enter are treated as label data. Keep the original label photo with the record so you can check it later.",
          };
          return json({ result });
        }

        const visionConfigured = Boolean(process.env["OPENAI_API_KEY"]);
        const candidates = (query ? cookSearch(query) : []).slice(0, 4);
        const result: ScanResultPayload = {
          kind: "photo",
          mode: visionConfigured ? "identified" : "manual",
          message: visionConfigured
            ? "Review these possible matches before saving."
            : "Automatic photo recognition needs a vision service key, which is not configured here. Pick the closest dish below, or search for it — nothing is guessed for you.",
          candidates: candidates.map((dish, index) => ({
            dish: withSafety(dish, restrictions),
            confidence: Math.max(35, 80 - index * 12),
            why: "Matches your search words and the Lebanese catalogue",
          })),
          product: null,
          extracted: null,
          disclaimer:
            "A photo cannot reveal exact weight, hidden oils, sauces or the full recipe. Treat every photo-based value as an estimate and correct anything you know better.",
        };
        return json({ result });
      }
      if (method === "POST" && segments[1] === "save") {
        const body = await readBody(request);
        const dishId = str(body["dishId"]);
        const title = str(body["title"]).trim();
        if (!title) throw new HttpError(400, "Give this entry a name");
        const dish = dishId ? dishById(dishId) : undefined;
        const nutrition = dish?.nutritionPerServing ?? null;
        const now = new Date().toISOString();
        const scanId = `sc-${crypto.randomUUID()}`;
        run(
          "INSERT INTO scans (id, user_id, kind, mode, title, dish_id, product_id, corrections, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)",
          scanId,
          user.id,
          str(body["kind"], "photo"),
          str(body["mode"], "manual"),
          title,
          dish?.id ?? null,
          str(body["productId"]) || null,
          JSON.stringify(body["corrections"] ?? {}),
          now,
        );
        run(
          "INSERT INTO journal_entries (id, user_id, date, slot, title, dish_id, image_key, note, nutrition, source, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'scan', ?)",
          `je-${crypto.randomUUID()}`,
          user.id,
          str(body["date"]) || today(),
          str(body["slot"], "lunch"),
          title,
          dish?.id ?? null,
          dish?.imageKey ?? "bowl",
          str(body["note"]) || null,
          nutrition ? JSON.stringify(nutrition) : null,
          now,
        );
        return json({ ok: true, scanId }, 201);
      }
      if (method === "GET" && segments[1] === "history") {
        return json({
          scans: all(
            "SELECT id, kind, mode, title, dish_id AS dishId, product_id AS productId, created_at AS createdAt FROM scans WHERE user_id = ? ORDER BY created_at DESC LIMIT 20",
            user.id,
          ),
        });
      }
    }

    /* ---------------- assistant ---------------- */
    if (segments[0] === "assistant" && method === "POST") {
      const user = requireUser(request);
      const body = await readBody(request);
      const message = str(body["message"]).trim();
      if (!message) throw new HttpError(400, "Ask a question to get started");
      const reply = answerAssistant({
        message,
        profile: getProfile(user.id),
        restrictions: getRestrictions(user.id),
        pantry: pantryItems(user.id),
        dishes: allDishes(),
        cookMatches: cookMatches(user.id, getRestrictions(user.id), getProfile(user.id)),
        plan: planMeals(user.id, today(), addDays(today(), 6), getRestrictions(user.id)),
        dishBySlug: (slug) => dishBySlug(slug),
      });
      return json({ reply });
    }

    /* ---------------- favorites ---------------- */
    if (segments[0] === "favorites") {
      const user = requireUser(request);
      if (method === "GET") {
        const rows = all<{ item_type: string; item_id: string; created_at: string }>(
          "SELECT item_type, item_id, created_at FROM favorites WHERE user_id = ? ORDER BY created_at DESC",
          user.id,
        );
        const restrictions = getRestrictions(user.id);
        return json({
          dishes: rows
            .filter((row) => row.item_type === "dish")
            .map((row) => dishById(row.item_id))
            .filter((dish): dish is Dish => Boolean(dish))
            .map((dish) => withSafety(dish, restrictions)),
          products: rows
            .filter((row) => row.item_type === "product")
            .map((row) => {
              const productRow = get<ProductRow>(
                "SELECT * FROM products WHERE id = ?",
                row.item_id,
              );
              return productRow ? rowToProduct(productRow) : undefined;
            })
            .filter((product): product is Product => Boolean(product)),
        });
      }
      if (method === "POST") {
        const body = await readBody(request);
        run(
          "INSERT OR IGNORE INTO favorites (user_id, item_type, item_id, created_at) VALUES (?, ?, ?, ?)",
          user.id,
          str(body["itemType"], "dish"),
          str(body["itemId"]),
          new Date().toISOString(),
        );
        return json({ ok: true }, 201);
      }
      if (method === "DELETE") {
        run(
          "DELETE FROM favorites WHERE user_id = ? AND item_type = ? AND item_id = ?",
          user.id,
          url.searchParams.get("type") ?? "dish",
          url.searchParams.get("id") ?? "",
        );
        return json({ ok: true });
      }
    }

    /* ---------------- journal ---------------- */
    if (segments[0] === "journal") {
      const user = requireUser(request);
      if (method === "GET") {
        const rows = all<{
          id: string;
          date: string;
          slot: MealSlot;
          title: string;
          dish_id: string | null;
          image_key: string;
          note: string | null;
          nutrition: string | null;
          source: JournalEntry["source"];
          created_at: string;
        }>(
          "SELECT * FROM journal_entries WHERE user_id = ? ORDER BY date DESC, created_at DESC LIMIT 60",
          user.id,
        );
        return json({
          entries: rows.map<JournalEntry>((row) => ({
            id: row.id,
            date: row.date,
            slot: row.slot,
            title: row.title,
            dishId: row.dish_id,
            imageKey: row.image_key,
            note: row.note,
            nutrition: parseJson(row.nutrition, null),
            source: row.source,
            createdAt: row.created_at,
          })),
        });
      }
      if (method === "POST") {
        const body = await readBody(request);
        const title = str(body["title"]).trim();
        if (!title) throw new HttpError(400, "Add what you ate");
        const dish = str(body["dishId"]) ? dishById(str(body["dishId"])) : undefined;
        run(
          "INSERT INTO journal_entries (id, user_id, date, slot, title, dish_id, image_key, note, nutrition, source, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
          `je-${crypto.randomUUID()}`,
          user.id,
          str(body["date"]) || today(),
          str(body["slot"], "lunch"),
          title,
          dish?.id ?? null,
          dish?.imageKey ?? str(body["imageKey"], "bowl"),
          str(body["note"]) || null,
          dish?.nutritionPerServing ? JSON.stringify(dish.nutritionPerServing) : null,
          str(body["source"], "manual"),
          new Date().toISOString(),
        );
        return json({ ok: true }, 201);
      }
      if (method === "DELETE" && segments[1]) {
        run("DELETE FROM journal_entries WHERE id = ? AND user_id = ?", segments[1], user.id);
        return json({ ok: true });
      }
    }

    /* ---------------- notifications ---------------- */
    if (segments[0] === "notifications") {
      const user = requireUser(request);
      if (method === "GET") {
        return json({ notifications: notificationsFor(user.id) });
      }
      if (method === "POST" && segments[1] === "read") {
        const body = await readBody(request);
        const id = str(body["id"]);
        if (id) run("UPDATE notifications SET read = 1 WHERE id = ? AND user_id = ?", id, user.id);
        else run("UPDATE notifications SET read = 1 WHERE user_id = ?", user.id);
        return json({ notifications: notificationsFor(user.id) });
      }
    }

    /* ---------------- feedback ---------------- */
    if (segments[0] === "feedback" && method === "POST") {
      const user = currentUser(request);
      const body = await readBody(request);
      const message = str(body["message"]).trim();
      if (!message) throw new HttpError(400, "Add a message so we know what to fix");
      run(
        "INSERT INTO feedback (id, user_id, topic, message, created_at) VALUES (?, ?, ?, ?, ?)",
        `fb-${crypto.randomUUID()}`,
        user?.id ?? null,
        str(body["topic"], "general"),
        message,
        new Date().toISOString(),
      );
      return json({ ok: true }, 201);
    }

    /* ---------------- account ---------------- */
    if (segments[0] === "account") {
      const user = requireUser(request);
      if (method === "GET" && segments[1] === "export") {
        return json({
          exportedAt: new Date().toISOString(),
          user: { id: user.id, email: user.email, name: user.name, createdAt: user.created_at },
          profile: getProfile(user.id),
          restrictions: getRestrictions(user.id),
          pantry: pantryItems(user.id),
          plan: planMeals(
            user.id,
            addDays(today(), -365),
            addDays(today(), 365),
            getRestrictions(user.id),
          ),
          shopping: listsFor(user.id),
          notifications: notificationsFor(user.id),
        });
      }
      if (method === "DELETE") {
        const tables = [
          "pantry_items",
          "planned_meals",
          "shopping_items",
          "shopping_lists",
          "favorites",
          "journal_entries",
          "scans",
          "notifications",
          "restrictions",
          "profiles",
          "sessions",
        ];
        for (const table of tables) run(`DELETE FROM ${table} WHERE user_id = ?`, user.id);
        run("UPDATE feedback SET user_id = NULL WHERE user_id = ?", user.id);
        run("DELETE FROM users WHERE id = ?", user.id);
        return json({ ok: true }, 200, { "set-cookie": clearSessionCookie() });
      }
    }

    /* ---------------- health ---------------- */
    if (segments[0] === "health") {
      getDb();
      return json({ ok: true, time: new Date().toISOString() });
    }

    throw new HttpError(404, "Unknown endpoint");
  } catch (error) {
    if (error instanceof HttpError) return json({ error: error.message }, error.status);
    const status = (error as { status?: number }).status;
    if (status === 401) return json({ error: (error as Error).message }, 401);
    console.error("API error", error);
    return json({ error: "Something went wrong on our side. Try again." }, 500);
  }
}

function cookSearch(query: string): Dish[] {
  const normalized = normalize(query);
  return allDishes().filter((dish) => {
    const haystack = normalize(
      [dish.name, dish.nameAr, ...dish.aliases, ...dish.ingredients.map((i) => i.name)].join(" "),
    );
    return haystack.includes(normalized);
  });
}

function categoryLabel(category: string): string {
  const labels: Record<string, string> = {
    vegetable: "Produce",
    fruit: "Produce",
    grain: "Grains & starches",
    legume: "Legumes",
    dairy: "Dairy",
    egg: "Dairy",
    meat: "Meat & fish",
    poultry: "Meat & fish",
    fish: "Meat & fish",
    "herb-spice": "Spices & herbs",
    "nuts-seeds": "Nuts & seeds",
    "oil-condiment": "Pantry staples",
    bakery: "Bakery",
    beverage: "Drinks",
    sweet: "Sweets",
  };
  return labels[category] ?? "Other";
}

export { SLOT_LABELS, MEAL_SLOTS };
