import { PRODUCTS, getProduct, type Product } from "./products";

export type CartLine = { productId: string; qty: number };
export type ListLine = { productId: string; qty: number };

export type ReceiptLine = {
  productId: string;
  name: string;
  qty: number;
  unitCents: number;
  lineCents: number;
};

export type Receipt = {
  id: string;
  createdAt: number;
  lines: ReceiptLine[];
  totalCents: number;
  units: number;
};

export type SessionState = {
  cart: CartLine[];
  list: ListLine[] | null;
  receipt: Receipt | null;
};

export type SessionAction =
  | { type: "add"; productId: string }
  | { type: "setQty"; productId: string; qty: number }
  | { type: "setList"; list: ListLine[] | null }
  | { type: "clearCart" }
  | { type: "clearSession" }
  | { type: "complete"; receipt: Receipt }
  | { type: "restore"; state: SessionState };

export const emptySession: SessionState = { cart: [], list: null, receipt: null };

const STORAGE_KEY = "lss.session.v1";

export function maxQty(productId: string): number {
  return getProduct(productId)?.shelfStock ?? 0;
}

export function qtyInCart(cart: CartLine[], productId: string): number {
  return cart.find((line) => line.productId === productId)?.qty ?? 0;
}

export function sessionReducer(state: SessionState, action: SessionAction): SessionState {
  switch (action.type) {
    case "add": {
      const limit = maxQty(action.productId);
      const current = qtyInCart(state.cart, action.productId);
      if (current >= limit) return state;
      const cart = state.cart.map((line) =>
        line.productId === action.productId ? { ...line, qty: line.qty + 1 } : line,
      );
      if (current === 0) cart.push({ productId: action.productId, qty: 1 });
      return { ...state, cart };
    }
    case "setQty": {
      const limit = maxQty(action.productId);
      const qty = Math.max(0, Math.min(action.qty, limit));
      if (qty === 0) {
        return { ...state, cart: state.cart.filter((line) => line.productId !== action.productId) };
      }
      const exists = state.cart.some((line) => line.productId === action.productId);
      const cart = exists
        ? state.cart.map((line) => (line.productId === action.productId ? { ...line, qty } : line))
        : [...state.cart, { productId: action.productId, qty }];
      return { ...state, cart };
    }
    case "setList":
      return { ...state, list: action.list };
    case "clearCart":
      return { ...state, cart: [] };
    case "clearSession":
      return { ...emptySession };
    case "complete":
      return { ...state, cart: [], receipt: action.receipt };
    case "restore":
      return action.state;
    default:
      return state;
  }
}

export function cartSubtotal(cart: CartLine[]): number {
  return cart.reduce((total, line) => {
    const product = getProduct(line.productId);
    return product ? total + product.demoPriceCents * line.qty : total;
  }, 0);
}

export function cartUnits(cart: CartLine[]): number {
  return cart.reduce((total, line) => total + line.qty, 0);
}

export function buildReceipt(cart: CartLine[]): Receipt {
  const lines: ReceiptLine[] = cart.flatMap((line) => {
    const product = getProduct(line.productId);
    if (!product) return [];
    return [
      {
        productId: product.id,
        name: product.name,
        qty: line.qty,
        unitCents: product.demoPriceCents,
        lineCents: product.demoPriceCents * line.qty,
      },
    ];
  });
  const totalCents = lines.reduce((total, line) => total + line.lineCents, 0);
  return {
    id: `DEMO-${Date.now().toString(36).toUpperCase()}`,
    createdAt: Date.now(),
    lines,
    totalCents,
    units: lines.reduce((total, line) => total + line.qty, 0),
  };
}

export type ListProgressLine = {
  productId: string;
  product: Product;
  want: number;
  have: number;
  done: boolean;
};

export function listProgress(list: ListLine[] | null, cart: CartLine[]): ListProgressLine[] {
  if (!list) return [];
  return list.flatMap((line) => {
    const product = getProduct(line.productId);
    if (!product) return [];
    const have = qtyInCart(cart, line.productId);
    return [{ productId: line.productId, product, want: line.qty, have, done: have >= line.qty }];
  });
}

function isCartLine(value: unknown): value is CartLine {
  if (typeof value !== "object" || value === null) return false;
  const line = value as Partial<CartLine>;
  return typeof line.productId === "string" && typeof line.qty === "number" && line.qty > 0;
}

export function sanitizeSession(value: unknown): SessionState | null {
  if (typeof value !== "object" || value === null) return null;
  const raw = value as Partial<SessionState>;
  const cart = Array.isArray(raw.cart) ? raw.cart.filter(isCartLine) : [];
  const list = Array.isArray(raw.list) ? raw.list.filter(isCartLine) : null;
  const receipt =
    raw.receipt && typeof raw.receipt === "object" && Array.isArray(raw.receipt.lines)
      ? (raw.receipt as Receipt)
      : null;
  return {
    cart: cart.filter((line) => Boolean(getProduct(line.productId))),
    list: list ? list.filter((line) => Boolean(getProduct(line.productId))) : null,
    receipt,
  };
}

export function loadSession(): SessionState | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    return sanitizeSession(JSON.parse(raw));
  } catch {
    return null;
  }
}

export function saveSession(state: SessionState): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Storage can be unavailable (private mode); the session then stays in memory only.
  }
}

export type ListPreset = { id: string; label: string; note: string; items: ListLine[] };

export const LIST_PRESETS: ListPreset[] = [
  {
    id: "breakfast",
    label: "Breakfast basics",
    note: "Dairy, eggs, bread and jam",
    items: [
      { productId: "P006", qty: 1 },
      { productId: "P012", qty: 1 },
      { productId: "P019", qty: 1 },
      { productId: "P033", qty: 1 },
      { productId: "P004", qty: 1 },
    ],
  },
  {
    id: "dinner",
    label: "Weeknight dinner",
    note: "Chicken, rice, spices and salad",
    items: [
      { productId: "P014", qty: 1 },
      { productId: "P021", qty: 1 },
      { productId: "P037", qty: 1 },
      { productId: "P002", qty: 1 },
      { productId: "P001", qty: 1 },
      { productId: "P028", qty: 1 },
    ],
  },
  {
    id: "snacks",
    label: "Snack run",
    note: "Chips, wafers, nuts and juice",
    items: [
      { productId: "P044", qty: 2 },
      { productId: "P042", qty: 1 },
      { productId: "P046", qty: 1 },
      { productId: "P049", qty: 1 },
      { productId: "P050", qty: 1 },
    ],
  },
];

export const ALL_PRODUCTS = PRODUCTS;

/** Short label for the list button, e.g. "3/5 on list". */
export function listSummary(list: ListLine[] | null, cart: CartLine[]): string {
  if (!list || list.length === 0) return "No list";
  const done = listProgress(list, cart).filter((line) => line.done).length;
  return `${done}/${list.length} on list`;
}
