import type {
  AssistantReply,
  AppNotification,
  CookMatch,
  Dish,
  DishWithSafety,
  Ingredient,
  JournalEntry,
  MealSlot,
  PantryItem,
  PlannedMeal,
  Product,
  Profile,
  Restriction,
  ScanResultPayload,
  SessionPayload,
  ShoppingList,
} from "@/lib/types";

export class ApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(`/api${path}`, {
    credentials: "same-origin",
    headers: { "content-type": "application/json" },
    ...init,
  });
  const text = await response.text();
  const data = text ? (JSON.parse(text) as unknown) : {};
  if (!response.ok) {
    const message =
      typeof data === "object" && data !== null && "error" in data
        ? String((data as { error: unknown }).error)
        : "Something went wrong. Try again.";
    throw new ApiError(message, response.status);
  }
  return data as T;
}

const body = (value: unknown) => JSON.stringify(value);

/* ---------------- auth ---------------- */
export const api = {
  session: () =>
    request<{ user: SessionPayload["user"] | null } & Partial<SessionPayload>>("/session"),
  login: (email: string, password: string) =>
    request<SessionPayload>("/auth/login", { method: "POST", body: body({ email, password }) }),
  register: (email: string, password: string, name: string) =>
    request<SessionPayload>("/auth/register", {
      method: "POST",
      body: body({ email, password, name }),
    }),
  demo: () => request<SessionPayload>("/auth/demo", { method: "POST", body: body({}) }),
  logout: () => request<{ ok: boolean }>("/auth/logout", { method: "POST", body: body({}) }),

  /* ---------------- profile ---------------- */
  updateProfile: (patch: Partial<Profile>) =>
    request<{ profile: Profile; restrictions: Restriction[] }>("/profile", {
      method: "PUT",
      body: body(patch),
    }),
  addRestriction: (restriction: Pick<Restriction, "kind" | "label"> & { notes?: string }) =>
    request<{ restrictions: Restriction[] }>("/restrictions", {
      method: "POST",
      body: body(restriction),
    }),
  removeRestriction: (id: string) =>
    request<{ restrictions: Restriction[] }>(`/restrictions/${id}`, { method: "DELETE" }),

  /* ---------------- catalogue ---------------- */
  catalog: (params: {
    q?: string;
    type?: string;
    category?: string;
    mealType?: string;
    cuisine?: string;
  }) => {
    const search = new URLSearchParams();
    Object.entries(params).forEach(([key, value]) => {
      if (value) search.set(key, value);
    });
    return request<{
      dishes: DishWithSafety[];
      ingredients: Ingredient[];
      products: Product[];
      total: number;
    }>(`/catalog?${search.toString()}`);
  },
  dish: (slug: string) =>
    request<{
      dish: DishWithSafety;
      have: string[];
      missing: { name: string; quantity: number; unit: string }[];
      favorite: boolean;
    }>(`/dishes/${slug}`),
  ingredient: (slug: string) =>
    request<{ ingredient: Ingredient; dishes: DishWithSafety[] }>(`/ingredients/${slug}`),
  product: (barcode: string) =>
    request<{ product: Product }>(`/products/${encodeURIComponent(barcode)}`),

  /* ---------------- pantry ---------------- */
  pantry: () => request<{ items: PantryItem[] }>("/pantry"),
  addPantry: (item: Partial<PantryItem> & { name: string }) =>
    request<{ items: PantryItem[] }>("/pantry", { method: "POST", body: body(item) }),
  updatePantry: (id: string, patch: Partial<PantryItem>) =>
    request<{ items: PantryItem[] }>(`/pantry/${id}`, { method: "PATCH", body: body(patch) }),
  deletePantry: (id: string) =>
    request<{ items: PantryItem[] }>(`/pantry/${id}`, { method: "DELETE" }),
  consumePantry: (id: string, quantity: number) =>
    request<{ items: PantryItem[] }>(`/pantry/${id}/consume`, {
      method: "POST",
      body: body({ quantity }),
    }),

  /* ---------------- cook ---------------- */
  cook: () => request<{ matches: CookMatch[] }>("/cook"),

  /* ---------------- plan ---------------- */
  plan: (from: string, to: string) =>
    request<{ meals: PlannedMeal[] }>(`/plan?from=${from}&to=${to}`),
  suggestions: (slot: MealSlot, date: string) =>
    request<{
      suggestions: {
        dish: DishWithSafety;
        reason: string;
        missing: { name: string; quantity: number; unit: string }[];
      }[];
    }>(`/plan/suggestions?slot=${slot}&date=${date}`),
  addMeal: (payload: {
    date: string;
    slot: MealSlot;
    dishId: string;
    servings?: number;
    note?: string;
  }) => request<{ meals: PlannedMeal[] }>("/plan/meals", { method: "POST", body: body(payload) }),
  updateMeal: (
    id: string,
    patch: {
      date?: string;
      slot?: MealSlot;
      dishId?: string;
      servings?: number;
      status?: string;
      note?: string;
    },
  ) =>
    request<{ meals: PlannedMeal[] }>(`/plan/meals/${id}`, { method: "PATCH", body: body(patch) }),
  deleteMeal: (id: string) => request<{ ok: boolean }>(`/plan/meals/${id}`, { method: "DELETE" }),
  generatePlan: (from: string, days: number) =>
    request<{ created: number; meals: PlannedMeal[] }>("/plan/generate", {
      method: "POST",
      body: body({ from, days }),
    }),

  /* ---------------- shopping ---------------- */
  shopping: () => request<{ lists: ShoppingList[] }>("/shopping"),
  createList: (name: string) =>
    request<{ lists: ShoppingList[] }>("/shopping/lists", { method: "POST", body: body({ name }) }),
  deleteList: (id: string) =>
    request<{ lists: ShoppingList[] }>(`/shopping/lists/${id}`, { method: "DELETE" }),
  addShoppingItem: (item: {
    name: string;
    quantity?: number;
    unit?: string;
    category?: string;
    listId?: string;
  }) => request<{ lists: ShoppingList[] }>("/shopping/items", { method: "POST", body: body(item) }),
  updateShoppingItem: (
    id: string,
    patch: { checked?: boolean; name?: string; quantity?: number; unit?: string },
  ) =>
    request<{ lists: ShoppingList[] }>(`/shopping/items/${id}`, {
      method: "PATCH",
      body: body(patch),
    }),
  deleteShoppingItem: (id: string) =>
    request<{ lists: ShoppingList[] }>(`/shopping/items/${id}`, { method: "DELETE" }),
  addFromDish: (dishId: string, servings: number) =>
    request<{ lists: ShoppingList[]; added: string[] }>("/shopping/from-dish", {
      method: "POST",
      body: body({ dishId, servings }),
    }),
  addFromPlan: (from: string, to: string) =>
    request<{ lists: ShoppingList[]; added: string[] }>("/shopping/from-plan", {
      method: "POST",
      body: body({ from, to }),
    }),

  /* ---------------- scan ---------------- */
  analyze: (payload: { kind: "photo" | "barcode" | "label"; query?: string; barcode?: string }) =>
    request<{ result: ScanResultPayload }>("/scan/analyze", {
      method: "POST",
      body: body(payload),
    }),
  saveScan: (payload: {
    kind: "photo" | "barcode" | "label";
    mode: string;
    title: string;
    dishId?: string;
    productId?: string;
    date?: string;
    slot?: MealSlot;
    note?: string;
    corrections?: Record<string, unknown>;
  }) =>
    request<{ ok: boolean; scanId: string }>("/scan/save", { method: "POST", body: body(payload) }),
  scanHistory: () =>
    request<{
      scans: {
        id: string;
        kind: string;
        mode: string;
        title: string;
        dishId: string | null;
        createdAt: string;
      }[];
    }>("/scan/history"),

  /* ---------------- assistant ---------------- */
  assistant: (message: string) =>
    request<{ reply: AssistantReply }>("/assistant", { method: "POST", body: body({ message }) }),

  /* ---------------- favorites ---------------- */
  favorites: () => request<{ dishes: DishWithSafety[]; products: Product[] }>("/favorites"),
  addFavorite: (itemType: "dish" | "product", itemId: string) =>
    request<{ ok: boolean }>("/favorites", { method: "POST", body: body({ itemType, itemId }) }),
  removeFavorite: (itemType: "dish" | "product", itemId: string) =>
    request<{ ok: boolean }>(`/favorites?type=${itemType}&id=${itemId}`, { method: "DELETE" }),

  /* ---------------- journal ---------------- */
  journal: () => request<{ entries: JournalEntry[] }>("/journal"),
  addJournal: (entry: {
    title: string;
    slot?: MealSlot;
    date?: string;
    note?: string;
    dishId?: string;
    source?: string;
  }) => request<{ ok: boolean }>("/journal", { method: "POST", body: body(entry) }),
  deleteJournal: (id: string) => request<{ ok: boolean }>(`/journal/${id}`, { method: "DELETE" }),

  /* ---------------- notifications ---------------- */
  notifications: () => request<{ notifications: AppNotification[] }>("/notifications"),
  markRead: (id?: string) =>
    request<{ notifications: AppNotification[] }>("/notifications/read", {
      method: "POST",
      body: body(id ? { id } : {}),
    }),

  /* ---------------- feedback & account ---------------- */
  feedback: (topic: string, message: string) =>
    request<{ ok: boolean }>("/feedback", { method: "POST", body: body({ topic, message }) }),
  exportAccount: () => request<Record<string, unknown>>("/account/export"),
  deleteAccount: () => request<{ ok: boolean }>("/account", { method: "DELETE" }),
};

export type { Dish };
