import { DatabaseSync } from "node:sqlite";
import { mkdirSync } from "node:fs";
import { join } from "node:path";

import type {
  AllergenTag,
  Dish,
  DishIngredient,
  Ingredient,
  Nutrition,
  Product,
} from "@/lib/types";
import { SEED_INGREDIENTS } from "./seed-ingredients";
import { SEED_DISHES } from "./seed-dishes";
import { SEED_PRODUCTS } from "./seed-products";

const DATA_DIR = process.env["CALORYN_DATA_DIR"] || "/data";
const DB_FILE = join(DATA_DIR, "caloryn.db");
const SEED_VERSION = "1";

let db: DatabaseSync | undefined;

function connect(): DatabaseSync {
  if (db) return db;
  mkdirSync(DATA_DIR, { recursive: true });
  const instance = new DatabaseSync(DB_FILE);
  instance.exec("PRAGMA journal_mode = WAL;");
  instance.exec("PRAGMA foreign_keys = ON;");
  migrate(instance);
  seed(instance);
  db = instance;
  return instance;
}

function migrate(instance: DatabaseSync) {
  instance.exec(`
    CREATE TABLE IF NOT EXISTS meta (key TEXT PRIMARY KEY, value TEXT NOT NULL);

    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      email TEXT UNIQUE NOT NULL,
      name TEXT NOT NULL,
      password_hash TEXT NOT NULL,
      is_demo INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS sessions (
      token TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      expires_at TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS profiles (
      user_id TEXT PRIMARY KEY,
      data TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS restrictions (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      kind TEXT NOT NULL,
      label TEXT NOT NULL,
      notes TEXT
    );
    CREATE TABLE IF NOT EXISTS ingredients (
      id TEXT PRIMARY KEY,
      slug TEXT UNIQUE NOT NULL,
      name TEXT NOT NULL,
      name_ar TEXT NOT NULL,
      aliases TEXT NOT NULL,
      category TEXT NOT NULL,
      image_key TEXT NOT NULL,
      allergens TEXT NOT NULL,
      nutrition TEXT,
      nutrition_source TEXT NOT NULL,
      verification TEXT NOT NULL,
      storage_tip TEXT
    );
    CREATE TABLE IF NOT EXISTS dishes (
      id TEXT PRIMARY KEY,
      slug TEXT UNIQUE NOT NULL,
      name TEXT NOT NULL,
      name_ar TEXT NOT NULL,
      aliases TEXT NOT NULL,
      cuisine TEXT NOT NULL,
      meal_types TEXT NOT NULL,
      description TEXT NOT NULL,
      prep_minutes INTEGER NOT NULL,
      cook_minutes INTEGER NOT NULL,
      difficulty TEXT NOT NULL,
      servings INTEGER NOT NULL,
      image_key TEXT NOT NULL,
      ingredients TEXT NOT NULL,
      steps TEXT NOT NULL,
      allergens TEXT NOT NULL,
      substitutions TEXT NOT NULL,
      nutrition TEXT,
      nutrition_source TEXT NOT NULL,
      verification TEXT NOT NULL,
      traditional INTEGER NOT NULL DEFAULT 0
    );
    CREATE TABLE IF NOT EXISTS products (
      id TEXT PRIMARY KEY,
      barcode TEXT UNIQUE NOT NULL,
      brand TEXT NOT NULL,
      name TEXT NOT NULL,
      name_ar TEXT NOT NULL,
      package_size TEXT NOT NULL,
      serving_size TEXT NOT NULL,
      ingredients_text TEXT NOT NULL,
      allergens TEXT NOT NULL,
      nutrition TEXT,
      source TEXT NOT NULL,
      verification TEXT NOT NULL,
      last_verified TEXT NOT NULL,
      image_key TEXT NOT NULL,
      user_id TEXT
    );
    CREATE TABLE IF NOT EXISTS pantry_items (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      ingredient_id TEXT,
      name TEXT NOT NULL,
      quantity REAL NOT NULL,
      unit TEXT NOT NULL,
      location TEXT NOT NULL,
      category TEXT NOT NULL,
      image_key TEXT NOT NULL,
      purchase_date TEXT,
      expiry_date TEXT,
      notes TEXT,
      status TEXT NOT NULL DEFAULT 'in-stock',
      created_at TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS planned_meals (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      date TEXT NOT NULL,
      slot TEXT NOT NULL,
      dish_id TEXT NOT NULL,
      servings REAL NOT NULL DEFAULT 2,
      status TEXT NOT NULL DEFAULT 'planned',
      note TEXT,
      created_at TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS shopping_lists (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      name TEXT NOT NULL,
      created_at TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS shopping_items (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      list_id TEXT NOT NULL,
      name TEXT NOT NULL,
      quantity REAL NOT NULL,
      unit TEXT NOT NULL,
      category TEXT NOT NULL,
      checked INTEGER NOT NULL DEFAULT 0,
      ingredient_id TEXT,
      note TEXT
    );
    CREATE TABLE IF NOT EXISTS favorites (
      user_id TEXT NOT NULL,
      item_type TEXT NOT NULL,
      item_id TEXT NOT NULL,
      created_at TEXT NOT NULL,
      PRIMARY KEY (user_id, item_type, item_id)
    );
    CREATE TABLE IF NOT EXISTS journal_entries (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      date TEXT NOT NULL,
      slot TEXT NOT NULL,
      title TEXT NOT NULL,
      dish_id TEXT,
      image_key TEXT NOT NULL,
      note TEXT,
      nutrition TEXT,
      source TEXT NOT NULL,
      created_at TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS scans (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      kind TEXT NOT NULL,
      mode TEXT NOT NULL,
      title TEXT NOT NULL,
      dish_id TEXT,
      product_id TEXT,
      corrections TEXT,
      created_at TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS notifications (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      kind TEXT NOT NULL,
      title TEXT NOT NULL,
      body TEXT NOT NULL,
      read INTEGER NOT NULL DEFAULT 0,
      href TEXT,
      created_at TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS feedback (
      id TEXT PRIMARY KEY,
      user_id TEXT,
      topic TEXT NOT NULL,
      message TEXT NOT NULL,
      created_at TEXT NOT NULL
    );
    CREATE INDEX IF NOT EXISTS idx_pantry_user ON pantry_items(user_id);
    CREATE INDEX IF NOT EXISTS idx_meals_user_date ON planned_meals(user_id, date);
    CREATE INDEX IF NOT EXISTS idx_journal_user ON journal_entries(user_id, date);
  `);
}

/* ------------------------------------------------------------------ */
/* Catalogue seeding                                                   */
/* ------------------------------------------------------------------ */

const UNIT_GRAMS: Record<string, number> = {
  g: 1,
  kg: 1000,
  ml: 1,
  l: 1000,
  tbsp: 15,
  tsp: 5,
  cup: 200,
  slice: 30,
  bunch: 30,
  clove: 3,
  piece: 100,
};

export function unitToGrams(unit: string, quantity: number, pieceGrams?: number | null): number {
  const base = UNIT_GRAMS[unit] ?? 1;
  if (unit === "piece") return (pieceGrams ?? 100) * quantity;
  return base * quantity;
}

function scaleNutrition(n: Nutrition, factor: number): Nutrition {
  return {
    energyKcal: Math.round(n.energyKcal * factor),
    proteinG: Math.round(n.proteinG * factor * 10) / 10,
    carbsG: Math.round(n.carbsG * factor * 10) / 10,
    fatG: Math.round(n.fatG * factor * 10) / 10,
    fiberG: n.fiberG == null ? null : Math.round(n.fiberG * factor * 10) / 10,
    sugarG: n.sugarG == null ? null : Math.round(n.sugarG * factor * 10) / 10,
    sodiumMg: n.sodiumMg == null ? null : Math.round(n.sodiumMg * factor),
  };
}

function addNutrition(a: Nutrition, b: Nutrition): Nutrition {
  return {
    energyKcal: a.energyKcal + b.energyKcal,
    proteinG: Math.round((a.proteinG + b.proteinG) * 10) / 10,
    carbsG: Math.round((a.carbsG + b.carbsG) * 10) / 10,
    fatG: Math.round((a.fatG + b.fatG) * 10) / 10,
    fiberG: Math.round(((a.fiberG ?? 0) + (b.fiberG ?? 0)) * 10) / 10,
    sugarG: Math.round(((a.sugarG ?? 0) + (b.sugarG ?? 0)) * 10) / 10,
    sodiumMg: Math.round((a.sodiumMg ?? 0) + (b.sodiumMg ?? 0)),
  };
}

function seed(instance: DatabaseSync) {
  const row = instance.prepare("SELECT value FROM meta WHERE key = 'seed_version'").get() as
    { value?: string } | undefined;
  if (row?.value === SEED_VERSION) return;

  const ingredients: Ingredient[] = SEED_INGREDIENTS.map((seedItem) => {
    const [energy, protein, carbs, fat, fiber, sugar, sodium] = seedItem.n ?? [0, 0, 0, 0, 0, 0, 0];
    return {
      id: `ing-${seedItem.slug}`,
      slug: seedItem.slug,
      name: seedItem.name,
      nameAr: seedItem.nameAr,
      aliases: seedItem.aliases,
      category: seedItem.category,
      imageKey: seedItem.imageKey,
      allergens: seedItem.allergens ?? [],
      nutritionPer100g: seedItem.n
        ? {
            energyKcal: energy ?? 0,
            proteinG: protein ?? 0,
            carbsG: carbs ?? 0,
            fatG: fat ?? 0,
            fiberG: fiber ?? 0,
            sugarG: sugar ?? 0,
            sodiumMg: sodium ?? 0,
          }
        : null,
      nutritionSource: "Public food composition averages (seed dataset)",
      verification: "approximate",
      storageTip: seedItem.tip ?? null,
    };
  });

  const bySlug = new Map(ingredients.map((ing) => [ing.slug, ing]));

  const dishes: Dish[] = SEED_DISHES.map((seedDish) => {
    const ingredientsWithIds: DishIngredient[] = seedDish.ingredients.map(
      ([slug, quantity, unit, optional]) => {
        const ing = bySlug.get(slug);
        return {
          ingredientId: ing?.id ?? `ing-${slug}`,
          name: ing?.name ?? slug,
          quantity,
          unit,
          ...(optional ? { optional: true } : {}),
        };
      },
    );

    const allergenSet = new Set<AllergenTag>();
    let total: Nutrition = {
      energyKcal: 0,
      proteinG: 0,
      carbsG: 0,
      fatG: 0,
      fiberG: 0,
      sugarG: 0,
      sodiumMg: 0,
    };
    for (const item of ingredientsWithIds) {
      const seedIngredient = SEED_INGREDIENTS.find((s) => `ing-${s.slug}` === item.ingredientId);
      const ing = seedIngredient ? bySlug.get(seedIngredient.slug) : undefined;
      if (!ing) continue;
      ing.allergens.forEach((a) => allergenSet.add(a));
      if (item.optional || !ing.nutritionPer100g) continue;
      const grams = unitToGrams(item.unit, item.quantity, seedIngredient?.pieceGrams);
      total = addNutrition(total, scaleNutrition(ing.nutritionPer100g, grams / 100));
    }

    const perServing = scaleNutrition(total, 1 / seedDish.servings);

    return {
      id: `dish-${seedDish.slug}`,
      slug: seedDish.slug,
      name: seedDish.name,
      nameAr: seedDish.nameAr,
      aliases: seedDish.aliases,
      cuisine: seedDish.cuisine,
      mealTypes: seedDish.mealTypes,
      description: seedDish.description,
      prepMinutes: seedDish.prepMinutes,
      cookMinutes: seedDish.cookMinutes,
      difficulty: seedDish.difficulty,
      servings: seedDish.servings,
      imageKey: seedDish.imageKey,
      ingredients: ingredientsWithIds,
      steps: seedDish.steps.map((text, index) => ({ n: index + 1, text })),
      allergens: [...allergenSet].sort(),
      substitutions: seedDish.substitutions ?? [],
      nutritionPerServing: perServing,
      nutritionSource: "Estimated from seed ingredient data",
      verification: "approximate",
      traditional: seedDish.traditional ?? false,
    };
  });

  const insertIngredient = instance.prepare(
    `INSERT OR REPLACE INTO ingredients (id, slug, name, name_ar, aliases, category, image_key, allergens, nutrition, nutrition_source, verification, storage_tip)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
  );
  const insertDish = instance.prepare(
    `INSERT OR REPLACE INTO dishes (id, slug, name, name_ar, aliases, cuisine, meal_types, description, prep_minutes, cook_minutes, difficulty, servings, image_key, ingredients, steps, allergens, substitutions, nutrition, nutrition_source, verification, traditional)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
  );
  const insertProduct = instance.prepare(
    `INSERT OR REPLACE INTO products (id, barcode, brand, name, name_ar, package_size, serving_size, ingredients_text, allergens, nutrition, source, verification, last_verified, image_key)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
  );

  instance.exec("BEGIN");
  try {
    for (const ing of ingredients) {
      insertIngredient.run(
        ing.id,
        ing.slug,
        ing.name,
        ing.nameAr,
        JSON.stringify(ing.aliases),
        ing.category,
        ing.imageKey,
        JSON.stringify(ing.allergens),
        ing.nutritionPer100g ? JSON.stringify(ing.nutritionPer100g) : null,
        ing.nutritionSource,
        ing.verification,
        ing.storageTip ?? null,
      );
    }
    for (const dish of dishes) {
      insertDish.run(
        dish.id,
        dish.slug,
        dish.name,
        dish.nameAr,
        JSON.stringify(dish.aliases),
        dish.cuisine,
        JSON.stringify(dish.mealTypes),
        dish.description,
        dish.prepMinutes,
        dish.cookMinutes,
        dish.difficulty,
        dish.servings,
        dish.imageKey,
        JSON.stringify(dish.ingredients),
        JSON.stringify(dish.steps),
        JSON.stringify(dish.allergens),
        JSON.stringify(dish.substitutions),
        dish.nutritionPerServing ? JSON.stringify(dish.nutritionPerServing) : null,
        dish.nutritionSource,
        dish.verification,
        dish.traditional ? 1 : 0,
      );
    }
    for (const product of SEED_PRODUCTS) {
      insertProduct.run(
        product.id,
        product.barcode,
        product.brand,
        product.name,
        product.nameAr,
        product.packageSize,
        product.servingSize,
        product.ingredientsText,
        JSON.stringify(product.allergens),
        product.nutritionPerServing ? JSON.stringify(product.nutritionPerServing) : null,
        product.source,
        product.verification,
        product.lastVerified,
        product.imageKey,
      );
    }
    instance
      .prepare("INSERT OR REPLACE INTO meta (key, value) VALUES ('seed_version', ?)")
      .run(SEED_VERSION);
    instance.exec("COMMIT");
  } catch (error) {
    instance.exec("ROLLBACK");
    throw error;
  }
}

/* ------------------------------------------------------------------ */
/* Query helpers                                                       */
/* ------------------------------------------------------------------ */

export function getDb(): DatabaseSync {
  return connect();
}

export function all<T>(sql: string, ...params: (string | number | null)[]): T[] {
  return getDb()
    .prepare(sql)
    .all(...params) as unknown as T[];
}

export function get<T>(sql: string, ...params: (string | number | null)[]): T | undefined {
  return getDb()
    .prepare(sql)
    .get(...params) as unknown as T | undefined;
}

export function run(sql: string, ...params: (string | number | null)[]): void {
  getDb()
    .prepare(sql)
    .run(...params);
}

export interface IngredientRow {
  id: string;
  slug: string;
  name: string;
  name_ar: string;
  aliases: string;
  category: string;
  image_key: string;
  allergens: string;
  nutrition: string | null;
  nutrition_source: string;
  verification: string;
  storage_tip: string | null;
}

export interface DishRow {
  id: string;
  slug: string;
  name: string;
  name_ar: string;
  aliases: string;
  cuisine: string;
  meal_types: string;
  description: string;
  prep_minutes: number;
  cook_minutes: number;
  difficulty: string;
  servings: number;
  image_key: string;
  ingredients: string;
  steps: string;
  allergens: string;
  substitutions: string;
  nutrition: string | null;
  nutrition_source: string;
  verification: string;
  traditional: number;
}

export function parseJson<T>(value: string | null, fallback: T): T {
  if (!value) return fallback;
  try {
    return JSON.parse(value) as T;
  } catch {
    return fallback;
  }
}

export function rowToIngredient(row: IngredientRow): Ingredient {
  return {
    id: row.id,
    slug: row.slug,
    name: row.name,
    nameAr: row.name_ar,
    aliases: parseJson<string[]>(row.aliases, []),
    category: row.category as Ingredient["category"],
    imageKey: row.image_key,
    allergens: parseJson<AllergenTag[]>(row.allergens, []),
    nutritionPer100g: parseJson<Nutrition | null>(row.nutrition, null),
    nutritionSource: row.nutrition_source,
    verification: row.verification as Ingredient["verification"],
    storageTip: row.storage_tip,
  };
}

export interface ProductRow {
  id: string;
  barcode: string;
  brand: string;
  name: string;
  name_ar: string;
  package_size: string;
  serving_size: string;
  ingredients_text: string;
  allergens: string;
  nutrition: string | null;
  source: string;
  verification: string;
  last_verified: string;
  image_key: string;
}

export function rowToProduct(row: ProductRow): Product {
  return {
    id: row.id,
    barcode: row.barcode,
    brand: row.brand,
    name: row.name,
    nameAr: row.name_ar,
    packageSize: row.package_size,
    servingSize: row.serving_size,
    ingredientsText: row.ingredients_text,
    allergens: parseJson<AllergenTag[]>(row.allergens, []),
    nutritionPerServing: parseJson<Nutrition | null>(row.nutrition, null),
    source: row.source,
    verification: row.verification as Product["verification"],
    lastVerified: row.last_verified,
    imageKey: row.image_key,
  };
}

export function rowToDish(row: DishRow): Dish {
  return {
    id: row.id,
    slug: row.slug,
    name: row.name,
    nameAr: row.name_ar,
    aliases: parseJson<string[]>(row.aliases, []),
    cuisine: row.cuisine,
    mealTypes: parseJson<Dish["mealTypes"]>(row.meal_types, []),
    description: row.description,
    prepMinutes: row.prep_minutes,
    cookMinutes: row.cook_minutes,
    difficulty: row.difficulty as Dish["difficulty"],
    servings: row.servings,
    imageKey: row.image_key,
    ingredients: parseJson<DishIngredient[]>(row.ingredients, []),
    steps: parseJson<Dish["steps"]>(row.steps, []),
    allergens: parseJson<AllergenTag[]>(row.allergens, []),
    substitutions: parseJson<Dish["substitutions"]>(row.substitutions, []),
    nutritionPerServing: parseJson<Nutrition | null>(row.nutrition, null),
    nutritionSource: row.nutrition_source,
    verification: row.verification as Dish["verification"],
    traditional: row.traditional === 1,
  };
}
