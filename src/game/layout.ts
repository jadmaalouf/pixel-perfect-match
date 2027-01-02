import type { Category } from "@/data/supermarket/catalog";
import { PRODUCTS, type Product } from "./products";

/**
 * World layout in metres: one straight aisle, shelves left and right,
 * entrance at z = 0 and the checkout counter at the far end.
 */
export const STORE = {
  wallHalfWidth: 3.3,
  aisleHalf: 1.6,
  ceiling: 3,
  entranceZ: 1.2,
  farZ: -21.6,
  shelfCenterX: 2.0,
  shelfDepth: 0.8,
  shelfHeight: 2.1,
  itemX: 1.86,
  binItemX: 1.9,
  counterZ: -19.5,
  scannerX: -0.55,
  bagX: 0.95,
  playerEye: 1.62,
  playerRadius: 0.34,
  reach: 2.7,
} as const;

export type RunKind = "bin" | "fridge" | "shelf";
export type Side = "left" | "right";

export type Run = {
  id: string;
  side: Side;
  category: Category;
  kind: RunKind;
  zStart: number;
  zEnd: number;
  levels: readonly number[];
};

const SHELF_LEVELS = [0.44, 0.96, 1.48, 1.92] as const;
const FRIDGE_LEVELS = [0.4, 0.9, 1.4, 1.86] as const;
const BIN_LEVELS = [0.66, 1.02] as const;

export const RUNS: readonly Run[] = [
  {
    id: "produce",
    side: "left",
    category: "Fresh produce",
    kind: "bin",
    zStart: -1.7,
    zEnd: -5.4,
    levels: BIN_LEVELS,
  },
  {
    id: "dairy",
    side: "left",
    category: "Dairy and eggs",
    kind: "fridge",
    zStart: -5.9,
    zEnd: -9.5,
    levels: FRIDGE_LEVELS,
  },
  {
    id: "poultry",
    side: "left",
    category: "Poultry",
    kind: "fridge",
    zStart: -10,
    zEnd: -13.6,
    levels: FRIDGE_LEVELS,
  },
  {
    id: "bakery",
    side: "left",
    category: "Bread grains and cereals",
    kind: "shelf",
    zStart: -14.1,
    zEnd: -17.9,
    levels: SHELF_LEVELS,
  },
  {
    id: "pantry",
    side: "right",
    category: "Pantry and canned food",
    kind: "shelf",
    zStart: -1.7,
    zEnd: -6.6,
    levels: SHELF_LEVELS,
  },
  {
    id: "spices",
    side: "right",
    category: "Spices",
    kind: "shelf",
    zStart: -7.1,
    zEnd: -9.9,
    levels: SHELF_LEVELS,
  },
  {
    id: "snacks",
    side: "right",
    category: "Snacks and sweets",
    kind: "shelf",
    zStart: -10.4,
    zEnd: -14.1,
    levels: SHELF_LEVELS,
  },
  {
    id: "drinks",
    side: "right",
    category: "Drinks",
    kind: "shelf",
    zStart: -14.6,
    zEnd: -17.9,
    levels: SHELF_LEVELS,
  },
];

export const FACINGS = 2;

export type Placement = {
  product: Product;
  runId: string;
  side: Side;
  /** Centre of the facing, in world space. */
  x: number;
  y: number;
  z: number;
  rotationY: number;
  facing: number;
};

function buildPlacements(): Placement[] {
  const placements: Placement[] = [];

  for (const run of RUNS) {
    const products = PRODUCTS.filter((product) => product.category === run.category);
    const levels = run.levels;
    const perLevel = Math.max(1, Math.ceil(products.length / levels.length));
    const length = Math.abs(run.zStart - run.zEnd) - 0.5;
    const step = length / (perLevel * FACINGS);
    const isLeft = run.side === "left";

    products.forEach((product, index) => {
      const levelIndex = index % levels.length;
      const row = Math.floor(index / levels.length);
      const y = levels[levelIndex] ?? 0.44;

      for (let facing = 0; facing < FACINGS; facing += 1) {
        const slot = row * FACINGS + facing;
        placements.push({
          product,
          runId: run.id,
          side: run.side,
          x: (run.kind === "bin" ? STORE.binItemX : STORE.itemX) * (isLeft ? -1 : 1),
          y,
          z: run.zStart - 0.25 - step * (slot + 0.5),
          rotationY: isLeft ? Math.PI / 2 : -Math.PI / 2,
          facing,
        });
      }
    });
  }

  return placements;
}

export const PLACEMENTS: Placement[] = buildPlacements();

export function placementsFor(productId: string): Placement[] {
  return PLACEMENTS.filter((placement) => placement.product.id === productId);
}

export function runById(id: string): Run | undefined {
  return RUNS.find((run) => run.id === id);
}

/** Player spawn: just inside the entrance, facing down the aisle. */
export const SPAWN = { x: 0, z: -0.2, yaw: 0 } as const;
