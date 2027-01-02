import * as THREE from "three";
import { KIND_LABEL } from "./kinds";
import type { Product } from "./products";

/**
 * Procedural, original proxy geometry for every SKU template.
 *
 * Nothing here reproduces manufacturer packaging: each proxy is neutral
 * geometry plus a generated placeholder label carrying only the SKU id, the
 * generic product type and the pack size when the reference name has one.
 */

export type Proxy = {
  group: THREE.Group;
  size: THREE.Vector3;
};

const geometryCache = new Map<string, THREE.BufferGeometry>();
const materialCache = new Map<string, THREE.MeshStandardMaterial>();
const labelCache = new Map<string, THREE.CanvasTexture>();
const labelMaterialCache = new Map<string, THREE.MeshStandardMaterial>();

function geometry<T extends THREE.BufferGeometry>(key: string, build: () => T): T {
  const found = geometryCache.get(key);
  if (found) return found as T;
  const made = build();
  geometryCache.set(key, made);
  return made;
}

export function solidMaterial(
  color: string,
  roughness = 0.62,
  metalness = 0.04,
): THREE.MeshStandardMaterial {
  const key = `${color}|${roughness}|${metalness}`;
  const found = materialCache.get(key);
  if (found) return found;
  const made = new THREE.MeshStandardMaterial({ color, roughness, metalness });
  materialCache.set(key, made);
  return made;
}

function shade(hex: string, amount: number): string {
  const color = new THREE.Color(hex);
  color.offsetHSL(0, 0, amount);
  return `#${color.getHexString()}`;
}

export function labelTexture(product: Product): THREE.CanvasTexture {
  const found = labelCache.get(product.id);
  if (found) return found;

  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 160;
  const ctx = canvas.getContext("2d");
  if (ctx) {
    ctx.fillStyle = "#f7f7f3";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.strokeStyle = product.tint;
    ctx.lineWidth = 10;
    ctx.strokeRect(5, 5, canvas.width - 10, canvas.height - 10);
    ctx.fillStyle = product.tint;
    ctx.fillRect(5, 5, canvas.width - 10, 30);

    ctx.fillStyle = "#12130f";
    ctx.font = "bold 20px system-ui, sans-serif";
    ctx.fillText(product.id, 16, 28);

    ctx.fillStyle = "#1d1e1a";
    ctx.font = "bold 30px system-ui, sans-serif";
    const type = KIND_LABEL[product.kind] ?? "Grocery";
    ctx.fillText(type.slice(0, 16), 16, 78);

    ctx.fillStyle = "#5b5d55";
    ctx.font = "22px system-ui, sans-serif";
    if (product.packNote) ctx.fillText(product.packNote, 16, 112);
    ctx.font = "16px system-ui, sans-serif";
    ctx.fillText("proxy label", 16, 142);
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 2;
  labelCache.set(product.id, texture);
  return texture;
}

function labelMaterial(product: Product, roughness = 0.72): THREE.MeshStandardMaterial {
  const key = `${product.id}|${roughness}`;
  const found = labelMaterialCache.get(key);
  if (found) return found;
  const made = new THREE.MeshStandardMaterial({
    map: labelTexture(product),
    roughness,
    metalness: 0,
  });
  labelMaterialCache.set(key, made);
  return made;
}

function boxWithLabel(
  product: Product,
  width: number,
  height: number,
  depth: number,
  bodyColor: string,
  labelInset = 0.92,
): THREE.Mesh {
  const body = solidMaterial(bodyColor);
  const front = labelMaterial(product);
  const mesh = new THREE.Mesh(
    geometry(`box|${width}|${height}|${depth}`, () => new THREE.BoxGeometry(width, height, depth)),
    [body, body, body, body, front, body],
  );
  mesh.userData["labelInset"] = labelInset;
  return mesh;
}

function cylinderWithLabel(
  product: Product,
  radius: number,
  height: number,
  bodyColor: string,
  segments = 16,
): THREE.Mesh {
  const side = labelMaterial(product, 0.6);
  const cap = solidMaterial(bodyColor);
  const mesh = new THREE.Mesh(
    geometry(
      `cyl|${radius}|${height}|${segments}`,
      () => new THREE.CylinderGeometry(radius, radius, height, segments),
    ),
    [side, cap, cap],
  );
  return mesh;
}

function addMesh(group: THREE.Group, mesh: THREE.Mesh, x = 0, y = 0, z = 0): THREE.Mesh {
  mesh.position.set(x, y, z);
  group.add(mesh);
  return mesh;
}

function produceGroup(product: Product): Proxy {
  const group = new THREE.Group();

  switch (product.kind) {
    case "cucumber": {
      const geo = geometry("cucumber", () => new THREE.CapsuleGeometry(0.024, 0.2, 4, 10));
      for (let i = 0; i < 2; i += 1) {
        const mesh = new THREE.Mesh(geo, solidMaterial(shade("#4f7d31", i * 0.03)));
        mesh.rotation.z = Math.PI / 2;
        mesh.rotation.y = i * 0.5;
        addMesh(group, mesh, 0, 0.026, -0.03 + i * 0.06);
      }
      return { group, size: new THREE.Vector3(0.26, 0.05, 0.1) };
    }
    case "tomato": {
      const geo = geometry("tomato", () => new THREE.SphereGeometry(0.034, 12, 10));
      const offsets: [number, number, number][] = [
        [-0.03, 0.034, 0],
        [0.03, 0.034, 0.01],
        [0, 0.034, -0.045],
      ];
      offsets.forEach(([x, y, z], index) => {
        addMesh(group, new THREE.Mesh(geo, solidMaterial(shade("#b8412f", index * 0.02))), x, y, z);
      });
      return { group, size: new THREE.Vector3(0.11, 0.07, 0.12) };
    }
    case "potato": {
      const geo = geometry("potato", () => new THREE.SphereGeometry(0.05, 10, 8));
      for (let i = 0; i < 2; i += 1) {
        const mesh = new THREE.Mesh(geo, solidMaterial(shade("#a2803f", i * 0.03)));
        mesh.scale.set(1.1, 0.68, 0.85);
        mesh.rotation.y = i;
        addMesh(group, mesh, -0.035 + i * 0.07, 0.032, 0);
      }
      return { group, size: new THREE.Vector3(0.14, 0.06, 0.09) };
    }
    case "apple": {
      const geo = geometry("apple", () => new THREE.SphereGeometry(0.042, 12, 10));
      const mesh = new THREE.Mesh(geo, solidMaterial("#7ea63c"));
      mesh.scale.set(1, 0.92, 1);
      addMesh(group, mesh, 0, 0.04, 0);
      const stem = new THREE.Mesh(
        geometry("apple-stem", () => new THREE.CylinderGeometry(0.004, 0.004, 0.03, 5)),
        solidMaterial("#5c4326"),
      );
      addMesh(group, stem, 0, 0.085, 0);
      return { group, size: new THREE.Vector3(0.085, 0.09, 0.085) };
    }
    default: {
      const geo = geometry("pepper", () => new THREE.SphereGeometry(0.046, 12, 10));
      const mesh = new THREE.Mesh(geo, solidMaterial("#e3c22c"));
      mesh.scale.set(1, 0.88, 0.92);
      addMesh(group, mesh, 0, 0.042, 0);
      const stem = new THREE.Mesh(
        geometry("pepper-stem", () => new THREE.CylinderGeometry(0.008, 0.01, 0.02, 5)),
        solidMaterial("#4c7a33"),
      );
      addMesh(group, stem, 0, 0.086, 0);
      return { group, size: new THREE.Vector3(0.095, 0.1, 0.09) };
    }
  }
}

export function buildProxy(product: Product): Proxy {
  if (product.category === "Fresh produce") return produceGroup(product);

  const group = new THREE.Group();
  const tint = product.tint;

  switch (product.kind) {
    case "tub": {
      const body = cylinderWithLabel(product, 0.062, 0.1, "#e8ecef");
      addMesh(group, body, 0, 0.05, 0);
      const lid = new THREE.Mesh(
        geometry("tub-lid", () => new THREE.CylinderGeometry(0.064, 0.064, 0.014, 18)),
        solidMaterial(tint),
      );
      addMesh(group, lid, 0, 0.107, 0);
      return { group, size: new THREE.Vector3(0.13, 0.12, 0.13) };
    }
    case "cup": {
      const body = new THREE.Mesh(
        geometry("cup", () => new THREE.CylinderGeometry(0.038, 0.03, 0.11, 14)),
        new THREE.MeshStandardMaterial({ map: labelTexture(product), roughness: 0.55 }),
      );
      addMesh(group, body, 0, 0.055, 0);
      const lid = new THREE.Mesh(
        geometry("cup-lid", () => new THREE.CylinderGeometry(0.04, 0.04, 0.012, 14)),
        solidMaterial("#f0f2f4"),
      );
      addMesh(group, lid, 0, 0.116, 0);
      return { group, size: new THREE.Vector3(0.08, 0.12, 0.08) };
    }
    case "flatpack": {
      addMesh(group, boxWithLabel(product, 0.16, 0.045, 0.11, "#eef1f2"), 0, 0.0225, 0);
      return { group, size: new THREE.Vector3(0.16, 0.045, 0.11) };
    }
    case "eggCarton": {
      addMesh(group, boxWithLabel(product, 0.29, 0.055, 0.12, "#cfd6c9"), 0, 0.0275, 0);
      const bump = geometry(
        "egg-bump",
        () => new THREE.SphereGeometry(0.017, 8, 6, 0, Math.PI * 2, 0, Math.PI / 2),
      );
      for (let i = 0; i < 6; i += 1) {
        const mesh = new THREE.Mesh(bump, solidMaterial("#dfe5da"));
        addMesh(group, mesh, -0.11 + i * 0.044, 0.055, 0);
      }
      return { group, size: new THREE.Vector3(0.29, 0.075, 0.12) };
    }
    case "wholeBird": {
      addMesh(group, boxWithLabel(product, 0.27, 0.09, 0.17, "#f2e7dc"), 0, 0.045, 0);
      return { group, size: new THREE.Vector3(0.27, 0.09, 0.17) };
    }
    case "tray": {
      addMesh(group, boxWithLabel(product, 0.21, 0.045, 0.14, "#f6efe6"), 0, 0.0225, 0);
      return { group, size: new THREE.Vector3(0.21, 0.045, 0.14) };
    }
    case "breadBag": {
      const body = boxWithLabel(product, 0.3, 0.075, 0.15, "#e9d9bd");
      addMesh(group, body, 0, 0.0375, 0);
      const tie = new THREE.Mesh(
        geometry("bread-tie", () => new THREE.CylinderGeometry(0.006, 0.006, 0.02, 6)),
        solidMaterial("#c2a06a"),
      );
      addMesh(group, tie, 0.155, 0.045, 0);
      return { group, size: new THREE.Vector3(0.33, 0.08, 0.15) };
    }
    case "sack": {
      addMesh(group, boxWithLabel(product, 0.26, 0.4, 0.13, "#e4e0d4"), 0, 0.2, 0);
      const fold = new THREE.Mesh(
        geometry("sack-fold", () => new THREE.BoxGeometry(0.24, 0.04, 0.11)),
        solidMaterial("#d3cfc1"),
      );
      addMesh(group, fold, 0, 0.42, 0);
      return { group, size: new THREE.Vector3(0.26, 0.44, 0.13) };
    }
    case "boxTall": {
      addMesh(group, boxWithLabel(product, 0.19, 0.27, 0.06, "#eeeae0"), 0, 0.135, 0);
      return { group, size: new THREE.Vector3(0.19, 0.27, 0.06) };
    }
    case "can": {
      addMesh(group, cylinderWithLabel(product, 0.037, 0.11, "#c9cdd1"), 0, 0.055, 0);
      return { group, size: new THREE.Vector3(0.075, 0.11, 0.075) };
    }
    case "jar": {
      addMesh(group, cylinderWithLabel(product, 0.047, 0.125, "#d8d2c2"), 0, 0.0625, 0);
      const lid = new THREE.Mesh(
        geometry("jar-lid", () => new THREE.CylinderGeometry(0.049, 0.049, 0.018, 16)),
        solidMaterial(tint),
      );
      addMesh(group, lid, 0, 0.134, 0);
      return { group, size: new THREE.Vector3(0.1, 0.145, 0.1) };
    }
    case "bottle": {
      addMesh(group, cylinderWithLabel(product, 0.036, 0.2, "#dfe6e2"), 0, 0.1, 0);
      const shoulder = new THREE.Mesh(
        geometry("bottle-shoulder", () => new THREE.CylinderGeometry(0.016, 0.036, 0.05, 14)),
        solidMaterial("#dfe6e2"),
      );
      addMesh(group, shoulder, 0, 0.225, 0);
      const cap = new THREE.Mesh(
        geometry("bottle-cap", () => new THREE.CylinderGeometry(0.018, 0.018, 0.022, 12)),
        solidMaterial(tint),
      );
      addMesh(group, cap, 0, 0.261, 0);
      return { group, size: new THREE.Vector3(0.075, 0.275, 0.075) };
    }
    case "sachet": {
      addMesh(group, boxWithLabel(product, 0.085, 0.13, 0.018, "#f0ece2"), 0, 0.065, 0);
      return { group, size: new THREE.Vector3(0.085, 0.13, 0.018) };
    }
    case "multipack": {
      addMesh(group, boxWithLabel(product, 0.16, 0.2, 0.05, "#f2e8d6"), 0, 0.1, 0);
      return { group, size: new THREE.Vector3(0.16, 0.2, 0.05) };
    }
    case "wrapper": {
      addMesh(group, boxWithLabel(product, 0.13, 0.045, 0.03, "#f6ead2"), 0, 0.0225, 0);
      return { group, size: new THREE.Vector3(0.13, 0.045, 0.03) };
    }
    case "bag": {
      const body = boxWithLabel(product, 0.15, 0.22, 0.06, "#f4e7cf");
      body.scale.set(1, 1, 1);
      addMesh(group, body, 0, 0.11, 0);
      return { group, size: new THREE.Vector3(0.15, 0.22, 0.06) };
    }
    case "pyramid": {
      const body = new THREE.Mesh(
        geometry("pyramid", () => new THREE.ConeGeometry(0.05, 0.13, 4)),
        new THREE.MeshStandardMaterial({ map: labelTexture(product), roughness: 0.6 }),
      );
      addMesh(group, body, 0, 0.065, 0);
      return { group, size: new THREE.Vector3(0.1, 0.13, 0.1) };
    }
    default: {
      addMesh(group, boxWithLabel(product, 0.09, 0.21, 0.09, "#eee8da"), 0, 0.105, 0);
      return { group, size: new THREE.Vector3(0.09, 0.21, 0.09) };
    }
  }
}

/** A neutral proxy used for shelf signage and UI fallbacks. */
export function proxySwatch(product: Product): string {
  return product.tint;
}

export function disposeProxyCaches(): void {
  geometryCache.forEach((item) => item.dispose());
  geometryCache.clear();
  materialCache.forEach((item) => item.dispose());
  materialCache.clear();
  labelMaterialCache.forEach((item) => item.dispose());
  labelMaterialCache.clear();
  labelCache.forEach((item) => item.dispose());
  labelCache.clear();
}
