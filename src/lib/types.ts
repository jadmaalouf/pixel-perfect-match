export type AllergenTag =
  | "gluten"
  | "dairy"
  | "egg"
  | "nuts"
  | "peanut"
  | "sesame"
  | "fish"
  | "shellfish"
  | "soy";

export const ALLERGEN_LABELS: Record<AllergenTag, string> = {
  gluten: "Gluten",
  dairy: "Dairy",
  egg: "Egg",
  nuts: "Tree nuts",
  peanut: "Peanut",
  sesame: "Sesame",
  fish: "Fish",
  shellfish: "Shellfish",
  soy: "Soy",
};

export type IngredientCategory =
  | "vegetable"
  | "fruit"
  | "grain"
  | "legume"
  | "dairy"
  | "egg"
  | "meat"
  | "poultry"
  | "fish"
  | "herb-spice"
  | "nuts-seeds"
  | "oil-condiment"
  | "bakery"
  | "beverage"
  | "sweet";

export const CATEGORY_LABELS: Record<IngredientCategory, string> = {
  vegetable: "Vegetables",
  fruit: "Fruit",
  grain: "Grains & starches",
  legume: "Legumes",
  dairy: "Dairy",
  egg: "Eggs",
  meat: "Meat",
  poultry: "Poultry",
  fish: "Fish & seafood",
  "herb-spice": "Herbs & spices",
  "nuts-seeds": "Nuts & seeds",
  "oil-condiment": "Oils & condiments",
  bakery: "Bakery",
  beverage: "Drinks",
  sweet: "Sweets",
};

export type MealSlot = "breakfast" | "lunch" | "dinner" | "snack" | "drink";

export const MEAL_SLOTS: MealSlot[] = ["breakfast", "lunch", "dinner", "snack", "drink"];

export const SLOT_LABELS: Record<MealSlot, string> = {
  breakfast: "Breakfast",
  lunch: "Lunch",
  dinner: "Dinner",
  snack: "Snack",
  drink: "Drink",
};

export type Verification = "seed" | "approximate" | "label" | "sample";

export interface Nutrition {
  energyKcal: number;
  proteinG: number;
  carbsG: number;
  fatG: number;
  fiberG?: number | null;
  sugarG?: number | null;
  sodiumMg?: number | null;
}

export interface Ingredient {
  id: string;
  slug: string;
  name: string;
  nameAr: string;
  aliases: string[];
  category: IngredientCategory;
  imageKey: string;
  allergens: AllergenTag[];
  nutritionPer100g: Nutrition | null;
  nutritionSource: string;
  verification: Verification;
  storageTip?: string | null;
}

export interface DishIngredient {
  ingredientId: string;
  name: string;
  quantity: number;
  unit: string;
  optional?: boolean;
}

export interface DishStep {
  n: number;
  text: string;
}

export interface Substitution {
  ingredient: string;
  alternatives: string[];
}

export interface Dish {
  id: string;
  slug: string;
  name: string;
  nameAr: string;
  aliases: string[];
  cuisine: string;
  mealTypes: MealSlot[];
  description: string;
  prepMinutes: number;
  cookMinutes: number;
  difficulty: "easy" | "medium" | "advanced";
  servings: number;
  imageKey: string;
  ingredients: DishIngredient[];
  steps: DishStep[];
  allergens: AllergenTag[];
  substitutions: Substitution[];
  nutritionPerServing: Nutrition | null;
  nutritionSource: string;
  verification: Verification;
  traditional?: boolean;
}

export interface Product {
  id: string;
  barcode: string;
  brand: string;
  name: string;
  nameAr: string;
  packageSize: string;
  servingSize: string;
  ingredientsText: string;
  allergens: AllergenTag[];
  nutritionPerServing: Nutrition | null;
  source: string;
  verification: Verification;
  lastVerified: string;
  imageKey: string;
}

export interface SafetyInfo {
  safe: boolean;
  matchedAllergens: AllergenTag[];
  unknown: boolean;
  warnings: string[];
}

export interface DishWithSafety extends Dish {
  safety: SafetyInfo;
}

export interface PantryItem {
  id: string;
  ingredientId: string | null;
  name: string;
  nameAr?: string | null;
  quantity: number;
  unit: string;
  location: "fridge" | "freezer" | "pantry" | "other";
  category: IngredientCategory;
  imageKey: string;
  purchaseDate: string | null;
  expiryDate: string | null;
  notes: string | null;
  status: "in-stock" | "low" | "finished";
  createdAt: string;
}

export interface PlannedMeal {
  id: string;
  date: string;
  slot: MealSlot;
  servings: number;
  status: "planned" | "prepared" | "skipped";
  note: string | null;
  dish: DishWithSafety;
  missing: MissingIngredient[];
  haveCount: number;
  reason: string;
}

export interface PlanDay {
  date: string;
  meals: PlannedMeal[];
}

export interface ShoppingItem {
  id: string;
  listId: string;
  name: string;
  quantity: number;
  unit: string;
  category: string;
  checked: boolean;
  ingredientId: string | null;
  note: string | null;
}

export interface ShoppingList {
  id: string;
  name: string;
  createdAt: string;
  items: ShoppingItem[];
}

export interface Restriction {
  id: string;
  kind: "allergy" | "intolerance" | "avoid";
  label: string;
  notes: string | null;
}

export interface Profile {
  displayName: string;
  country: string;
  language: string;
  household: string;
  cookingSkill: string;
  cuisines: string[];
  mealRoutine: Record<string, string>;
  cookingTime: string;
  equipment: string[];
  budget: string;
  eatOutFrequency: string;
  goals: string[];
  onboarded: boolean;
}

export interface User {
  id: string;
  email: string;
  name: string;
  createdAt: string;
}

export interface SessionPayload {
  user: User;
  profile: Profile;
  restrictions: Restriction[];
  isDemo: boolean;
}

export interface MissingIngredient {
  name: string;
  quantity: number;
  unit: string;
}

export interface CookMatch {
  dish: DishWithSafety;
  have: string[];
  missing: MissingIngredient[];
  matchPercent: number;
  reason: string;
}

export interface JournalEntry {
  id: string;
  date: string;
  slot: MealSlot;
  title: string;
  dishId: string | null;
  imageKey: string;
  note: string | null;
  nutrition: Nutrition | null;
  source: "manual" | "scan" | "plan" | "recipe";
  createdAt: string;
}

export interface AppNotification {
  id: string;
  kind: "expiry" | "plan" | "system" | "tip";
  title: string;
  body: string;
  read: boolean;
  createdAt: string;
  href: string | null;
}

export interface ScanResultPayload {
  kind: "photo" | "barcode" | "label";
  mode: "identified" | "manual" | "not-found";
  message: string;
  candidates: { dish: DishWithSafety; confidence: number; why: string }[];
  product: Product | null;
  extracted: Partial<Nutrition> | null;
  disclaimer: string;
}

export interface AssistantReply {
  reply: string;
  chips: string[];
  sources: string[];
  safety: string[];
  dishes: DishWithSafety[];
}
