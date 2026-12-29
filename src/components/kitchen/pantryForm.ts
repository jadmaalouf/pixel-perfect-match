import { CATEGORY_LABELS, type IngredientCategory, type PantryItem } from "@/lib/types";

/** Form shape and options for the add/edit pantry item screen. */

export const PANTRY_UNITS = ["g", "kg", "ml", "l", "piece", "tbsp", "tsp", "cup", "bunch"];

export const PANTRY_LOCATIONS: { value: PantryItem["location"]; label: string }[] = [
  { value: "fridge", label: "Fridge" },
  { value: "freezer", label: "Freezer" },
  { value: "pantry", label: "Pantry" },
  { value: "other", label: "Other" },
];

export const PANTRY_CATEGORIES = Object.entries(CATEGORY_LABELS) as [IngredientCategory, string][];

export interface PantryFormState {
  ingredientId: string | null;
  name: string;
  category: IngredientCategory;
  imageKey: string;
  quantity: string;
  unit: string;
  location: PantryItem["location"];
  purchaseDate: string;
  expiryDate: string;
  notes: string;
}

export const EMPTY_PANTRY_FORM: PantryFormState = {
  ingredientId: null,
  name: "",
  category: "vegetable",
  imageKey: "produce",
  quantity: "1",
  unit: "g",
  location: "pantry",
  purchaseDate: "",
  expiryDate: "",
  notes: "",
};

export function pantryFormFromItem(item: PantryItem): PantryFormState {
  return {
    ingredientId: item.ingredientId,
    name: item.name,
    category: item.category,
    imageKey: item.imageKey,
    quantity: String(item.quantity),
    unit: item.unit,
    location: item.location,
    purchaseDate: item.purchaseDate ?? "",
    expiryDate: item.expiryDate ?? "",
    notes: item.notes ?? "",
  };
}
