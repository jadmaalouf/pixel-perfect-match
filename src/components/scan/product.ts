import {
  ALLERGEN_LABELS,
  type AllergenTag,
  type Nutrition,
  type Product,
  type Verification,
} from "@/lib/types";

const ALLERGEN_KEYS = Object.keys(ALLERGEN_LABELS) as AllergenTag[];
const VERIFICATIONS: Verification[] = ["seed", "approximate", "label", "sample"];

type Raw = Record<string, unknown>;

const isRecord = (value: unknown): value is Raw =>
  typeof value === "object" && value !== null && !Array.isArray(value);

function pick(raw: Raw, camel: string, snake: string): unknown {
  return raw[camel] ?? raw[snake];
}

function asString(value: unknown, fallback = ""): string {
  return typeof value === "string" && value.trim() ? value.trim() : fallback;
}

function asNumber(value: unknown): number | null {
  const parsed = typeof value === "string" ? Number(value) : value;
  return typeof parsed === "number" && Number.isFinite(parsed) ? parsed : null;
}

function parseJson(value: unknown): unknown {
  if (typeof value !== "string") return value;
  try {
    return JSON.parse(value) as unknown;
  } catch {
    return null;
  }
}

function toAllergens(value: unknown): AllergenTag[] {
  const parsed = parseJson(value);
  if (!Array.isArray(parsed)) return [];
  return parsed.filter(
    (item): item is AllergenTag =>
      typeof item === "string" && (ALLERGEN_KEYS as string[]).includes(item),
  );
}

function toNutrition(value: unknown): Nutrition | null {
  const parsed = parseJson(value);
  if (!isRecord(parsed)) return null;
  const energy = asNumber(parsed["energyKcal"]);
  const protein = asNumber(parsed["proteinG"]);
  const carbs = asNumber(parsed["carbsG"]);
  const fat = asNumber(parsed["fatG"]);
  if (energy === null || protein === null || carbs === null || fat === null) return null;

  const nutrition: Nutrition = { energyKcal: energy, proteinG: protein, carbsG: carbs, fatG: fat };
  const fiber = asNumber(parsed["fiberG"]);
  const sugar = asNumber(parsed["sugarG"]);
  const sodium = asNumber(parsed["sodiumMg"]);
  if (fiber !== null) nutrition.fiberG = fiber;
  if (sugar !== null) nutrition.sugarG = sugar;
  if (sodium !== null) nutrition.sodiumMg = sodium;
  return nutrition;
}

/**
 * The barcode lookup answers with a catalogue record that may be shaped either
 * as the typed `Product` or as the raw stored row. Normalise both so the card
 * never renders blanks or crashes on a string where an array is expected.
 */
export function normalizeProduct(value: unknown): Product | null {
  if (!isRecord(value)) return null;
  const name = asString(value["name"]);
  if (!name) return null;

  const rawVerification = asString(value["verification"], "approximate");
  const verification = (VERIFICATIONS as string[]).includes(rawVerification)
    ? (rawVerification as Verification)
    : "approximate";

  return {
    id: asString(value["id"], "product"),
    barcode: asString(value["barcode"]),
    brand: asString(value["brand"], "Unknown brand"),
    name,
    nameAr: asString(pick(value, "nameAr", "name_ar")),
    packageSize: asString(pick(value, "packageSize", "package_size"), "Package size not recorded"),
    servingSize: asString(pick(value, "servingSize", "serving_size"), "1 serving"),
    ingredientsText: asString(pick(value, "ingredientsText", "ingredients_text")),
    allergens: toAllergens(value["allergens"]),
    nutritionPerServing: toNutrition(pick(value, "nutritionPerServing", "nutrition")),
    source: asString(value["source"], "Catalogue record"),
    verification,
    lastVerified: asString(pick(value, "lastVerified", "last_verified"), "not recorded"),
    imageKey: asString(pick(value, "imageKey", "image_key"), "produce"),
  };
}
