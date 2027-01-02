import * as THREE from "three";
import { RUNS, STORE, type Run } from "./layout";
import { solidMaterial } from "./meshFactory";

export type Collider = { minX: number; maxX: number; minZ: number; maxZ: number };

const textCache = new Map<string, THREE.CanvasTexture>();

export function textTexture(
  text: string,
  options: {
    width?: number;
    height?: number;
    background?: string;
    color?: string;
    size?: number;
    sub?: string;
  } = {},
): THREE.CanvasTexture {
  const width = options.width ?? 512;
  const height = options.height ?? 128;
  const key = `${text}|${width}|${height}|${options.background ?? ""}|${options.color ?? ""}|${options.size ?? ""}|${options.sub ?? ""}`;
  const found = textCache.get(key);
  if (found) return found;

  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (ctx) {
    ctx.fillStyle = options.background ?? "#f5f5f1";
    ctx.fillRect(0, 0, width, height);
    ctx.fillStyle = options.color ?? "#1c1d1a";
    const size = options.size ?? Math.round(height * 0.42);
    ctx.font = `600 ${size}px system-ui, -apple-system, "Segoe UI", sans-serif`;
    ctx.textBaseline = "middle";
    ctx.fillText(text, height * 0.22, options.sub ? height * 0.4 : height / 2);
    if (options.sub) {
      ctx.fillStyle = "#6b6d66";
      ctx.font = `400 ${Math.round(size * 0.55)}px system-ui, sans-serif`;
      ctx.fillText(options.sub, height * 0.22, height * 0.74);
    }
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 2;
  textCache.set(key, texture);
  return texture;
}

function floorTexture(): THREE.CanvasTexture {
  const found = textCache.get("floor");
  if (found) return found;
  const canvas = document.createElement("canvas");
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext("2d");
  if (ctx) {
    ctx.fillStyle = "#dededa";
    ctx.fillRect(0, 0, 128, 128);
    ctx.strokeStyle = "#cfcfca";
    ctx.lineWidth = 3;
    ctx.strokeRect(1.5, 1.5, 125, 125);
    ctx.fillStyle = "rgba(255,255,255,0.35)";
    ctx.fillRect(6, 6, 116, 20);
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(8, 24);
  textCache.set("floor", texture);
  return texture;
}

function shadowTexture(): THREE.CanvasTexture {
  const found = textCache.get("shadow");
  if (found) return found;
  const canvas = document.createElement("canvas");
  canvas.width = 64;
  canvas.height = 64;
  const ctx = canvas.getContext("2d");
  if (ctx) {
    const gradient = ctx.createRadialGradient(32, 32, 2, 32, 32, 32);
    gradient.addColorStop(0, "rgba(0,0,0,0.34)");
    gradient.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, 64, 64);
  }
  const texture = new THREE.CanvasTexture(canvas);
  textCache.set("shadow", texture);
  return texture;
}

export function contactShadow(width: number, depth: number): THREE.Mesh {
  const mesh = new THREE.Mesh(
    new THREE.PlaneGeometry(width, depth),
    new THREE.MeshBasicMaterial({ map: shadowTexture(), transparent: true, depthWrite: false }),
  );
  mesh.rotation.x = -Math.PI / 2;
  return mesh;
}

export function buildRoom(): { group: THREE.Group; colliders: Collider[] } {
  const group = new THREE.Group();
  const width = STORE.wallHalfWidth * 2;
  const length = STORE.entranceZ - STORE.farZ;

  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(width, length),
    new THREE.MeshStandardMaterial({ map: floorTexture(), roughness: 0.85, metalness: 0 }),
  );
  floor.rotation.x = -Math.PI / 2;
  floor.position.set(0, 0, (STORE.entranceZ + STORE.farZ) / 2);
  group.add(floor);

  const ceiling = new THREE.Mesh(
    new THREE.PlaneGeometry(width, length),
    new THREE.MeshStandardMaterial({ color: "#f4f4f0", roughness: 0.95 }),
  );
  ceiling.rotation.x = Math.PI / 2;
  ceiling.position.set(0, STORE.ceiling, floor.position.z);
  group.add(ceiling);

  const wallMaterial = solidMaterial("#efeeea", 0.9, 0);
  const wallHeight = STORE.ceiling;

  const leftWall = new THREE.Mesh(new THREE.BoxGeometry(0.1, wallHeight, length), wallMaterial);
  leftWall.position.set(-STORE.wallHalfWidth, wallHeight / 2, floor.position.z);
  group.add(leftWall);

  const rightWall = leftWall.clone();
  rightWall.position.x = STORE.wallHalfWidth;
  group.add(rightWall);

  const farWall = new THREE.Mesh(new THREE.BoxGeometry(width, wallHeight, 0.1), wallMaterial);
  farWall.position.set(0, wallHeight / 2, STORE.farZ);
  group.add(farWall);

  const backWall = new THREE.Mesh(new THREE.BoxGeometry(width, wallHeight, 0.1), wallMaterial);
  backWall.position.set(0, wallHeight / 2, STORE.entranceZ);
  group.add(backWall);

  // Entrance doorway: a bright opening in the back wall.
  const doorway = new THREE.Mesh(
    new THREE.PlaneGeometry(1.9, 2.35),
    new THREE.MeshStandardMaterial({
      color: "#dfe6e4",
      emissive: "#cfd8d4",
      emissiveIntensity: 0.35,
    }),
  );
  doorway.position.set(0, 1.18, STORE.entranceZ - 0.06);
  doorway.rotation.y = Math.PI;
  group.add(doorway);

  const entranceSign = new THREE.Mesh(
    new THREE.PlaneGeometry(3.2, 0.6),
    new THREE.MeshBasicMaterial({
      map: textTexture("LEBANESE SUPERMARKET", {
        width: 1024,
        height: 160,
        background: "#14150f",
        color: "#f4f4ee",
        size: 62,
      }),
    }),
  );
  entranceSign.position.set(0, 2.72, STORE.entranceZ - 0.08);
  entranceSign.rotation.y = Math.PI;
  group.add(entranceSign);

  const exitSign = new THREE.Mesh(
    new THREE.PlaneGeometry(1.5, 0.34),
    new THREE.MeshBasicMaterial({
      map: textTexture("CHECKOUT  ·  EXIT", {
        width: 640,
        height: 140,
        background: "#c8f135",
        color: "#14150f",
        size: 54,
      }),
    }),
  );
  exitSign.position.set(0, 2.62, STORE.farZ + 0.09);
  group.add(exitSign);

  // Ceiling light panels.
  const panelMaterial = new THREE.MeshBasicMaterial({ color: "#ffffff" });
  for (let i = 0; i < 6; i += 1) {
    const panel = new THREE.Mesh(new THREE.PlaneGeometry(0.7, 2.2), panelMaterial);
    panel.rotation.x = Math.PI / 2;
    panel.position.set(i % 2 === 0 ? -1.1 : 1.1, STORE.ceiling - 0.02, -1.6 - i * 3.2);
    group.add(panel);
  }

  const colliders: Collider[] = [
    {
      minX: -STORE.wallHalfWidth,
      maxX: STORE.wallHalfWidth,
      minZ: STORE.entranceZ - 0.2,
      maxZ: STORE.entranceZ + 1,
    },
    {
      minX: -STORE.wallHalfWidth,
      maxX: STORE.wallHalfWidth,
      minZ: STORE.farZ - 1,
      maxZ: STORE.farZ + 0.2,
    },
  ];

  return { group, colliders };
}

function shelfFrame(run: Run): { group: THREE.Group; colliders: Collider[] } {
  const group = new THREE.Group();
  const isLeft = run.side === "left";
  const centerX = isLeft ? -STORE.shelfCenterX : STORE.shelfCenterX;
  const length = Math.abs(run.zStart - run.zEnd);
  const centerZ = (run.zStart + run.zEnd) / 2;
  const depth = STORE.shelfDepth;
  const height = run.kind === "bin" ? 1.15 : STORE.shelfHeight;

  const frameMaterial = solidMaterial(run.kind === "fridge" ? "#d7dcdf" : "#dcdcd6", 0.6, 0.15);
  const shelfMaterial = solidMaterial("#c9cdc9", 0.7, 0.08);

  const plinth = new THREE.Mesh(
    new THREE.BoxGeometry(depth, 0.14, length),
    solidMaterial("#b6b7b1", 0.8),
  );
  plinth.position.set(centerX, 0.07, centerZ);
  group.add(plinth);

  const back = new THREE.Mesh(new THREE.BoxGeometry(0.05, height, length), frameMaterial);
  back.position.set(centerX + (isLeft ? -depth / 2 : depth / 2), height / 2, centerZ);
  group.add(back);

  for (const y of run.levels) {
    const plank = new THREE.Mesh(
      new THREE.BoxGeometry(depth - 0.04, 0.035, length - 0.04),
      shelfMaterial,
    );
    plank.position.set(centerX, y - 0.018, centerZ);
    group.add(plank);
  }

  const top = new THREE.Mesh(new THREE.BoxGeometry(depth, 0.06, length), frameMaterial);
  top.position.set(centerX, height, centerZ);
  group.add(top);

  for (const z of [run.zStart, run.zEnd]) {
    const panel = new THREE.Mesh(new THREE.BoxGeometry(depth, height, 0.04), frameMaterial);
    panel.position.set(centerX, height / 2, z);
    group.add(panel);
  }

  if (run.kind === "bin") {
    // Wooden produce crates on two tiers.
    const crateMaterial = solidMaterial("#cbb38c", 0.85, 0);
    for (const y of run.levels) {
      const crate = new THREE.Mesh(
        new THREE.BoxGeometry(depth - 0.08, 0.16, length - 0.1),
        crateMaterial,
      );
      crate.position.set(centerX, y - 0.08, centerZ);
      group.add(crate);
      const rim = new THREE.Mesh(
        new THREE.BoxGeometry(depth - 0.02, 0.04, length - 0.04),
        solidMaterial("#b9a179", 0.85, 0),
      );
      rim.position.set(centerX, y - 0.02, centerZ);
      group.add(rim);
    }
  }

  if (run.kind === "fridge") {
    const glass = new THREE.Mesh(
      new THREE.PlaneGeometry(length - 0.1, height - 0.2),
      new THREE.MeshPhysicalMaterial({
        color: "#eaf2f4",
        transparent: true,
        opacity: 0.16,
        roughness: 0.1,
        metalness: 0,
        side: THREE.DoubleSide,
      }),
    );
    glass.rotation.y = Math.PI / 2;
    glass.position.set(centerX + (isLeft ? depth / 2 : -depth / 2), height / 2, centerZ);
    group.add(glass);

    const handle = new THREE.Mesh(
      new THREE.CylinderGeometry(0.015, 0.015, 0.5, 8),
      solidMaterial("#8f9499", 0.4, 0.5),
    );
    handle.position.set(
      centerX + (isLeft ? depth / 2 + 0.03 : -depth / 2 - 0.03),
      1.15,
      centerZ + length / 2 - 0.2,
    );
    group.add(handle);
  }

  const sign = new THREE.Mesh(
    new THREE.PlaneGeometry(Math.min(length - 0.2, 2.6), 0.3),
    new THREE.MeshBasicMaterial({
      map: textTexture(run.category.toUpperCase(), {
        width: 768,
        height: 96,
        background: "#14150f",
        color: "#f6f6f0",
        size: 44,
      }),
    }),
  );
  sign.rotation.y = isLeft ? Math.PI / 2 : -Math.PI / 2;
  sign.position.set(
    centerX + (isLeft ? depth / 2 + 0.01 : -depth / 2 - 0.01),
    height + 0.24,
    centerZ,
  );
  group.add(sign);

  const shadow = contactShadow(depth + 0.5, length + 0.4);
  shadow.position.set(centerX, 0.012, centerZ);
  group.add(shadow);

  const collider: Collider = {
    minX: Math.min(centerX - depth / 2, centerX + depth / 2),
    maxX: Math.max(centerX - depth / 2, centerX + depth / 2),
    minZ: Math.min(run.zStart, run.zEnd),
    maxZ: Math.max(run.zStart, run.zEnd),
  };

  return { group, colliders: [collider] };
}

export function buildShelves(): { group: THREE.Group; colliders: Collider[] } {
  const group = new THREE.Group();
  const colliders: Collider[] = [];
  for (const run of RUNS) {
    const built = shelfFrame(run);
    group.add(built.group);
    colliders.push(...built.colliders);
  }
  return { group, colliders };
}

export function buildCounter(): {
  group: THREE.Group;
  colliders: Collider[];
  scannerTop: THREE.Vector3;
  bagTop: THREE.Vector3;
  counterTop: THREE.Vector3;
} {
  const group = new THREE.Group();
  const counterTopY = 0.95;
  const width = 4.2;

  const top = new THREE.Mesh(
    new THREE.BoxGeometry(width, 0.07, 0.9),
    solidMaterial("#e8e7e1", 0.5, 0.08),
  );
  top.position.set(0, counterTopY, STORE.counterZ);
  group.add(top);

  const front = new THREE.Mesh(
    new THREE.BoxGeometry(width, counterTopY, 0.08),
    solidMaterial("#cfd2cc", 0.75),
  );
  front.position.set(0, counterTopY / 2, STORE.counterZ - 0.45);
  group.add(front);

  const scanner = new THREE.Mesh(
    new THREE.BoxGeometry(0.34, 0.09, 0.28),
    solidMaterial("#2b2d2a", 0.5, 0.2),
  );
  scanner.position.set(STORE.scannerX, counterTopY + 0.08, STORE.counterZ);
  group.add(scanner);

  const laser = new THREE.Mesh(
    new THREE.BoxGeometry(0.02, 0.005, 0.24),
    new THREE.MeshBasicMaterial({ color: "#ff3b30" }),
  );
  laser.position.set(STORE.scannerX, counterTopY + 0.13, STORE.counterZ);
  group.add(laser);

  const registerBody = new THREE.Mesh(
    new THREE.BoxGeometry(0.36, 0.12, 0.3),
    solidMaterial("#d9dbd6", 0.6),
  );
  registerBody.position.set(1.35, counterTopY + 0.09, STORE.counterZ);
  group.add(registerBody);

  const screen = new THREE.Mesh(
    new THREE.PlaneGeometry(0.3, 0.2),
    new THREE.MeshBasicMaterial({
      map: textTexture("DEMO TILL", {
        width: 320,
        height: 200,
        background: "#12140f",
        color: "#c8f135",
        size: 44,
      }),
    }),
  );
  screen.position.set(1.35, counterTopY + 0.32, STORE.counterZ + 0.16);
  screen.rotation.x = -0.35;
  group.add(screen);

  const pole = new THREE.Mesh(
    new THREE.CylinderGeometry(0.012, 0.012, 0.18, 8),
    solidMaterial("#8f9499", 0.4, 0.4),
  );
  pole.position.set(1.35, counterTopY + 0.2, STORE.counterZ);
  group.add(pole);

  const bagging = new THREE.Mesh(
    new THREE.BoxGeometry(0.7, 0.04, 0.6),
    solidMaterial("#c9ccc6", 0.8),
  );
  bagging.position.set(STORE.bagX, counterTopY + 0.05, STORE.counterZ + 0.05);
  group.add(bagging);

  // Cashier: an original, deliberately simple stylised figure behind the till.
  const cashier = new THREE.Group();
  const torso = new THREE.Mesh(
    new THREE.CapsuleGeometry(0.19, 0.5, 4, 10),
    solidMaterial("#3f6f5a", 0.8),
  );
  torso.position.y = 1.02;
  cashier.add(torso);
  const head = new THREE.Mesh(
    new THREE.SphereGeometry(0.13, 14, 12),
    solidMaterial("#d8b593", 0.75),
  );
  head.position.y = 1.52;
  cashier.add(head);
  const apron = new THREE.Mesh(
    new THREE.BoxGeometry(0.28, 0.4, 0.04),
    solidMaterial("#eceae2", 0.85),
  );
  apron.position.set(0, 1.0, 0.19);
  cashier.add(apron);
  const hair = new THREE.Mesh(
    new THREE.SphereGeometry(0.135, 12, 10, 0, Math.PI * 2, 0, Math.PI / 2),
    solidMaterial("#2c2620", 0.9),
  );
  hair.position.y = 1.56;
  cashier.add(hair);
  cashier.position.set(-1.55, 0, STORE.counterZ - 0.62);
  cashier.rotation.y = 0.2;
  group.add(cashier);

  const shadow = contactShadow(5, 1.6);
  shadow.position.set(0, 0.012, STORE.counterZ);
  group.add(shadow);

  const colliders: Collider[] = [
    {
      minX: -width / 2,
      maxX: width / 2,
      minZ: STORE.counterZ - 0.5,
      maxZ: STORE.counterZ + 0.5,
    },
  ];

  return {
    group,
    colliders,
    scannerTop: new THREE.Vector3(STORE.scannerX, counterTopY + 0.16, STORE.counterZ),
    bagTop: new THREE.Vector3(STORE.bagX, counterTopY + 0.09, STORE.counterZ + 0.05),
    counterTop: new THREE.Vector3(-1.1, counterTopY + 0.06, STORE.counterZ + 0.1),
  };
}

export function buildCart(): {
  group: THREE.Group;
  basketAnchor: THREE.Vector3;
  basketFloor: number;
} {
  const group = new THREE.Group();
  const metal = solidMaterial("#9aa0a3", 0.45, 0.55);
  const dark = solidMaterial("#5d6367", 0.7, 0.2);

  const basketFloor = 0.62;
  const basketWidth = 0.5;
  const basketDepth = 0.66;
  const basketHeight = 0.36;

  const bottom = new THREE.Mesh(new THREE.BoxGeometry(basketWidth, 0.02, basketDepth), metal);
  bottom.position.y = basketFloor;
  group.add(bottom);

  const walls: [number, number, number, number, number][] = [
    [basketWidth, 0.02, basketHeight, 0, basketDepth / 2],
    [basketWidth, 0.02, basketHeight, 0, -basketDepth / 2],
    [0.02, basketWidth, basketHeight, basketWidth / 2, 0],
    [0.02, basketWidth, basketHeight, -basketWidth / 2, 0],
  ];
  for (const [sx, sz, height, x, z] of walls) {
    const wall = new THREE.Mesh(new THREE.BoxGeometry(sx, height, sz), metal);
    wall.position.set(x, basketFloor + height / 2, z);
    group.add(wall);
  }

  // Wire lines give the basket a little structure without extra cost.
  for (let i = -1; i <= 1; i += 1) {
    const wire = new THREE.Mesh(new THREE.BoxGeometry(basketWidth, 0.012, 0.012), dark);
    wire.position.set(0, basketFloor + basketHeight - 0.02, i * 0.2);
    group.add(wire);
  }

  const handleBar = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.46, 8), dark);
  handleBar.rotation.z = Math.PI / 2;
  handleBar.position.set(0, basketFloor + 0.52, -basketDepth / 2 - 0.04);
  group.add(handleBar);

  for (const x of [-0.19, 0.19]) {
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.4, 0.02), dark);
    arm.position.set(x, basketFloor + 0.32, -basketDepth / 2 - 0.03);
    group.add(arm);
  }

  const wheelGeometry = new THREE.CylinderGeometry(0.05, 0.05, 0.03, 10);
  const wheelPositions: [number, number][] = [
    [-0.22, -0.28],
    [0.22, -0.28],
    [-0.22, 0.28],
    [0.22, 0.28],
  ];
  for (const [x, z] of wheelPositions) {
    const wheel = new THREE.Mesh(wheelGeometry, dark);
    wheel.rotation.z = Math.PI / 2;
    wheel.position.set(x, 0.05, z);
    group.add(wheel);
  }

  const shadow = contactShadow(1, 1.1);
  shadow.position.y = 0.02;
  group.add(shadow);

  return {
    group,
    basketAnchor: new THREE.Vector3(0, basketFloor + 0.03, 0),
    basketFloor,
  };
}

export function buildHand(): { group: THREE.Group; grip: THREE.Vector3 } {
  const group = new THREE.Group();
  const skin = solidMaterial("#d3a680", 0.85, 0);
  const sleeve = solidMaterial("#3d5f52", 0.9, 0);

  const palm = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.13, 0.05), skin);
  group.add(palm);

  for (let i = 0; i < 4; i += 1) {
    const finger = new THREE.Mesh(new THREE.CapsuleGeometry(0.014, 0.07, 3, 6), skin);
    finger.position.set(-0.038 + i * 0.025, 0.085, 0);
    finger.rotation.x = -0.35;
    group.add(finger);
  }

  const thumb = new THREE.Mesh(new THREE.CapsuleGeometry(0.016, 0.05, 3, 6), skin);
  thumb.position.set(-0.065, -0.01, 0.02);
  thumb.rotation.z = 0.7;
  group.add(thumb);

  const cuff = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.09, 0.06), sleeve);
  cuff.position.y = -0.13;
  group.add(cuff);

  return { group, grip: new THREE.Vector3(0, 0.02, 0.05) };
}

export function disposeTextCache(): void {
  textCache.forEach((texture) => texture.dispose());
  textCache.clear();
}
