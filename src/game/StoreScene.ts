import * as THREE from "three";
import { GameAudio } from "./audio";
import { PLACEMENTS, SPAWN, STORE, type Placement } from "./layout";
import { buildProxy, disposeProxyCaches, type Proxy } from "./meshFactory";
import { getProduct } from "./products";
import {
  buildCart,
  buildCounter,
  buildHand,
  buildRoom,
  buildShelves,
  disposeTextCache,
  type Collider,
} from "./storeProps";

export type SceneSettings = {
  sensitivity: number;
  reduceMotion: boolean;
  muted: boolean;
};

export type CartLineInput = { productId: string; qty: number };
export type ListLineInput = { productId: string; qty: number };

export type SceneCallbacks = {
  onSelect: (productId: string | null) => void;
  onPickupCommitted: (productId: string) => void;
  onPaperTap: () => void;
  onNearCheckout: (near: boolean) => void;
  onScanProgress: (scanned: number, total: number) => void;
  onScanComplete: () => void;
  onNotice: (message: string) => void;
};

type Facing = { group: THREE.Group; placement: Placement; size: THREE.Vector3 };

type Pickup = {
  productId: string;
  mesh: THREE.Group;
  phase: "toHand" | "toCart";
  t: number;
  from: THREE.Vector3;
  spin: number;
};

type CheckoutRun = {
  queue: string[];
  index: number;
  phase: "lift" | "scan" | "bag";
  t: number;
  mesh: THREE.Group | null;
  scanned: number;
  from: THREE.Vector3;
};

const HAND_DURATION = 0.34;
const CHECKOUT_PHASE = 0.26;
const BASKET_RENDER_LIMIT = 14;

function qtyOf(lines: CartLineInput[], productId: string): number {
  return lines.find((line) => line.productId === productId)?.qty ?? 0;
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

function ease(t: number): number {
  return t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2;
}

export class StoreScene {
  private readonly canvas: HTMLCanvasElement;
  private readonly callbacks: SceneCallbacks;
  private settings: SceneSettings;
  private readonly audio = new GameAudio();

  private readonly renderer: THREE.WebGLRenderer;
  private readonly scene = new THREE.Scene();
  private readonly camera: THREE.PerspectiveCamera;
  private readonly root = new THREE.Group();
  private readonly raycaster = new THREE.Raycaster();
  private readonly pointerNdc = new THREE.Vector2();

  private readonly facings = new Map<string, Facing[]>();
  private readonly colliders: Collider[] = [];

  private readonly cart: { group: THREE.Group; basketAnchor: THREE.Vector3; basketFloor: number };
  private readonly basketItems = new THREE.Group();
  private readonly hand: { group: THREE.Group; grip: THREE.Vector3 };
  private readonly paper: THREE.Mesh;
  private readonly paperCanvas: HTMLCanvasElement;
  private readonly paperTexture: THREE.CanvasTexture;
  private readonly highlight: THREE.LineSegments;

  private readonly scannerTop: THREE.Vector3;
  private readonly bagTop: THREE.Vector3;
  private readonly counterTop: THREE.Vector3;

  private readonly player: {
    x: number;
    z: number;
    yaw: number;
    pitch: number;
    vx: number;
    vz: number;
  } = { x: SPAWN.x, z: SPAWN.z, yaw: SPAWN.yaw, pitch: 0, vx: 0, vz: 0 };
  private readonly keys = new Set<string>();
  private readonly move = { x: 0, y: 0 };

  private pointerDown = false;
  private pointerId: number | null = null;
  private pointerLastX = 0;
  private pointerLastY = 0;
  private pointerTravel = 0;
  private pointerStart = 0;

  private cartLines: CartLineInput[] = [];
  private listLines: ListLineInput[] | null = null;

  private selectedId: string | null = null;
  private tapHoldId: string | null = null;
  private tapHoldUntil = 0;
  private pickup: Pickup | null = null;
  private checkout: CheckoutRun | null = null;
  private nearCheckout = false;

  private frame = 0;
  private lastTime = 0;
  private elapsed = 0;
  private selectionClock = 0;
  private running = true;
  private disposed = false;
  private enabled = true;

  private readonly onKeyDown = (event: KeyboardEvent) => this.handleKeyDown(event);
  private readonly onKeyUp = (event: KeyboardEvent) => {
    this.keys.delete(event.key.toLowerCase());
  };
  private readonly onPointerDown = (event: PointerEvent) => this.handlePointerDown(event);
  private readonly onPointerMove = (event: PointerEvent) => this.handlePointerMove(event);
  private readonly onPointerUp = (event: PointerEvent) => this.handlePointerUp(event);
  private readonly onVisibility = () => {
    this.running = !document.hidden;
    this.lastTime = 0;
  };
  private readonly onResize = () => this.resize();

  constructor(canvas: HTMLCanvasElement, callbacks: SceneCallbacks, settings: SceneSettings) {
    this.canvas = canvas;
    this.callbacks = callbacks;
    this.settings = settings;
    this.audio.setMuted(settings.muted);

    this.renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      powerPreference: "high-performance",
    });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;

    this.scene.background = new THREE.Color("#eeece6");
    this.scene.fog = new THREE.Fog("#eeece6", 22, 40);

    this.camera = new THREE.PerspectiveCamera(68, 1, 0.06, 60);
    this.camera.rotation.order = "YXZ";
    this.scene.add(this.camera);

    const hemisphere = new THREE.HemisphereLight(0xffffff, 0xc8c6bd, 1.15);
    this.scene.add(hemisphere);
    const key = new THREE.DirectionalLight(0xffffff, 0.85);
    key.position.set(2.6, 6.4, 2);
    this.scene.add(key);
    const fill = new THREE.DirectionalLight(0xfff6e8, 0.35);
    fill.position.set(-3, 4, -8);
    this.scene.add(fill);

    this.scene.add(this.root);

    const room = buildRoom();
    this.root.add(room.group);
    this.colliders.push(...room.colliders);

    const shelves = buildShelves();
    this.root.add(shelves.group);
    this.colliders.push(...shelves.colliders);

    const counter = buildCounter();
    this.root.add(counter.group);
    this.colliders.push(...counter.colliders);
    this.scannerTop = counter.scannerTop;
    this.bagTop = counter.bagTop;
    this.counterTop = counter.counterTop;

    this.buildFacings();

    this.cart = buildCart();
    this.cart.group.add(this.basketItems);
    this.basketItems.position.copy(this.cart.basketAnchor);
    this.root.add(this.cart.group);

    this.hand = buildHand();
    this.hand.group.visible = false;
    this.hand.group.position.set(0.24, -0.3, -0.52);
    this.hand.group.rotation.set(0.1, -0.25, 0.15);
    this.camera.add(this.hand.group);

    this.paperCanvas = document.createElement("canvas");
    this.paperCanvas.width = 256;
    this.paperCanvas.height = 336;
    this.paperTexture = new THREE.CanvasTexture(this.paperCanvas);
    this.paperTexture.colorSpace = THREE.SRGBColorSpace;
    this.paper = new THREE.Mesh(
      new THREE.PlaneGeometry(0.26, 0.34),
      new THREE.MeshBasicMaterial({ map: this.paperTexture, transparent: true }),
    );
    this.paper.position.set(0.29, -0.22, -0.6);
    this.paper.rotation.set(0.08, -0.36, 0.05);
    this.paper.visible = false;
    this.camera.add(this.paper);

    this.highlight = new THREE.LineSegments(
      new THREE.EdgesGeometry(new THREE.BoxGeometry(1, 1, 1)),
      new THREE.LineBasicMaterial({ color: 0xc8f135, transparent: true, opacity: 0.95 }),
    );
    this.highlight.visible = false;
    this.root.add(this.highlight);

    this.camera.position.set(this.player.x, STORE.playerEye, this.player.z);
    this.camera.rotation.set(0, this.player.yaw, 0);

    window.addEventListener("keydown", this.onKeyDown);
    window.addEventListener("keyup", this.onKeyUp);
    document.addEventListener("visibilitychange", this.onVisibility);
    canvas.addEventListener("pointerdown", this.onPointerDown);
    canvas.addEventListener("pointermove", this.onPointerMove);
    canvas.addEventListener("pointerup", this.onPointerUp);
    canvas.addEventListener("pointercancel", this.onPointerUp);

    this.resize();
    if (typeof ResizeObserver !== "undefined" && canvas.parentElement) {
      this.resizeObserver = new ResizeObserver(() => this.resize());
      this.resizeObserver.observe(canvas.parentElement);
    }

    this.lastTime = performance.now();
    this.frame = requestAnimationFrame(this.loop);
  }

  private resizeObserver: ResizeObserver | null = null;

  private buildFacings(): void {
    for (const placement of PLACEMENTS) {
      const proxy: Proxy = buildProxy(placement.product);
      const group = new THREE.Group();
      group.add(proxy.group);
      group.position.set(placement.x, placement.y, placement.z);
      group.rotation.y = placement.rotationY;
      group.traverse((child) => {
        child.userData["productId"] = placement.product.id;
      });
      this.root.add(group);

      const list = this.facings.get(placement.product.id) ?? [];
      list.push({ group, placement, size: proxy.size });
      this.facings.set(placement.product.id, list);
    }
  }

  private resize(): void {
    const parent = this.canvas.parentElement;
    const width = parent?.clientWidth || this.canvas.clientWidth || 1;
    const height = parent?.clientHeight || this.canvas.clientHeight || 1;
    this.renderer.setSize(width, height, false);
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
  }

  setSettings(settings: SceneSettings): void {
    this.settings = settings;
    this.audio.setMuted(settings.muted);
  }

  /** Freezes movement and look input while a dialog owns the screen. */
  setEnabled(enabled: boolean): void {
    this.enabled = enabled;
    if (!enabled) {
      this.keys.clear();
      this.move.x = 0;
      this.move.y = 0;
      this.pointerDown = false;
      this.pointerId = null;
    }
  }

  setCart(lines: CartLineInput[]): void {
    this.cartLines = lines.map((line) => ({ productId: line.productId, qty: line.qty }));
    this.syncFacings();
    this.rebuildBasket();
    this.redrawPaper();
  }

  setList(lines: ListLineInput[] | null): void {
    this.listLines = lines;
    this.paper.visible = Boolean(lines && lines.length > 0);
    this.redrawPaper();
  }

  setMoveVector(x: number, y: number): void {
    this.move.x = clamp(x, -1, 1);
    this.move.y = clamp(y, -1, 1);
  }

  interact(): boolean {
    if (!this.selectedId) return false;
    return this.requestPickup(this.selectedId);
  }

  requestPickup(productId: string): boolean {
    if (this.disposed) return false;
    if (this.checkout) {
      this.callbacks.onNotice("Finish or cancel the checkout first.");
      return false;
    }
    if (this.pickup) return false;

    const product = getProduct(productId);
    const list = this.facings.get(productId);
    if (!product || !list) return false;

    const qty = qtyOf(this.cartLines, productId);
    if (qty >= product.shelfStock) {
      this.callbacks.onNotice("That facing is empty — the shelf stock is a demo limit.");
      return false;
    }
    const index = list.length - qty - 1;
    const entry = list[index];
    if (!entry) return false;

    const world = new THREE.Vector3();
    entry.group.getWorldPosition(world);
    if (world.distanceTo(this.camera.position) > STORE.reach + 0.7) {
      this.callbacks.onNotice("Move closer to that shelf to pick it up.");
      return false;
    }

    const proxy = buildProxy(product);
    const flying = new THREE.Group();
    flying.add(proxy.group);
    flying.position.copy(world);
    flying.rotation.y = entry.placement.rotationY;
    this.root.add(flying);

    this.pickup = {
      productId,
      mesh: flying,
      phase: "toHand",
      t: 0,
      from: world.clone(),
      spin: entry.placement.rotationY,
    };
    this.hand.group.visible = true;
    this.audio.pick();
    this.tapHoldId = null;
    this.syncFacings();
    return true;
  }

  beginCheckout(): boolean {
    if (this.checkout) return false;
    const queue: string[] = [];
    for (const line of this.cartLines) {
      for (let i = 0; i < line.qty; i += 1) queue.push(line.productId);
    }
    if (queue.length === 0) return false;

    this.pickup = null;
    this.hand.group.visible = false;
    this.checkout = {
      queue: queue.slice(0, 40),
      index: 0,
      phase: "lift",
      t: 0,
      mesh: null,
      scanned: 0,
      from: new THREE.Vector3(),
    };
    this.callbacks.onScanProgress(0, this.checkout.queue.length);
    this.spawnCheckoutUnit();
    return true;
  }

  skipCheckout(): void {
    if (!this.checkout) return;
    this.removeCheckoutMesh();
    const total = this.checkout.queue.length;
    this.checkout = null;
    this.callbacks.onScanProgress(total, total);
    this.callbacks.onScanComplete();
  }

  cancelCheckout(): void {
    if (!this.checkout) return;
    this.removeCheckoutMesh();
    this.checkout = null;
    this.callbacks.onScanProgress(0, 0);
  }

  private removeCheckoutMesh(): void {
    if (this.checkout?.mesh) {
      this.root.remove(this.checkout.mesh);
      this.checkout.mesh = null;
    }
  }

  private spawnCheckoutUnit(): void {
    const run = this.checkout;
    if (!run) return;
    const productId = run.queue[run.index];
    if (!productId) return;
    const product = getProduct(productId);
    if (!product) return;

    const proxy = buildProxy(product);
    const group = new THREE.Group();
    group.add(proxy.group);
    group.position.copy(this.basketWorld());
    group.position.y += 0.05;
    this.root.add(group);
    run.mesh = group;
    run.phase = "lift";
    run.t = 0;
    run.from = group.position.clone();
  }

  private basketWorld(): THREE.Vector3 {
    const anchor = new THREE.Vector3();
    this.basketItems.getWorldPosition(anchor);
    return anchor;
  }

  private syncFacings(): void {
    this.facings.forEach((list, productId) => {
      const qty = qtyOf(this.cartLines, productId);
      const flying = this.pickup?.productId === productId ? 1 : 0;
      const visible = Math.max(0, list.length - qty - flying);
      list.forEach((entry, index) => {
        entry.group.visible = index < visible;
      });
    });
    this.updateHighlight();
  }

  private updateHighlight(): void {
    if (!this.selectedId) {
      this.highlight.visible = false;
      return;
    }
    const list = this.facings.get(this.selectedId);
    if (!list) {
      this.highlight.visible = false;
      return;
    }
    const qty = qtyOf(this.cartLines, this.selectedId);
    const entry = list[list.length - qty - 1];
    if (!entry || !entry.group.visible) {
      this.highlight.visible = false;
      return;
    }
    this.highlight.visible = true;
    this.highlight.position.set(
      entry.placement.x,
      entry.placement.y + entry.size.y / 2,
      entry.placement.z,
    );
    this.highlight.scale.set(entry.size.x * 1.2, entry.size.y * 1.2, entry.size.z * 1.2);
  }

  private rebuildBasket(): void {
    this.basketItems.clear();
    let rendered = 0;
    for (const line of this.cartLines) {
      const product = getProduct(line.productId);
      if (!product) continue;
      for (let i = 0; i < line.qty && rendered < BASKET_RENDER_LIMIT; i += 1) {
        const proxy = buildProxy(product);
        const group = new THREE.Group();
        group.add(proxy.group);
        const column = rendered % 3;
        const row = Math.floor(rendered / 3) % 2;
        const layer = Math.floor(rendered / 6);
        group.position.set(-0.15 + column * 0.15, 0.02 + layer * 0.17, -0.16 + row * 0.16);
        group.rotation.y = (rendered % 4) * 0.35;
        group.scale.setScalar(0.78);
        this.basketItems.add(group);
        rendered += 1;
      }
    }
  }

  private redrawPaper(): void {
    const ctx = this.paperCanvas.getContext("2d");
    if (!ctx) return;
    const width = this.paperCanvas.width;
    const height = this.paperCanvas.height;

    ctx.fillStyle = "#fbfaf3";
    ctx.fillRect(0, 0, width, height);
    ctx.fillStyle = "#eceadd";
    ctx.fillRect(0, 0, width, 34);
    ctx.strokeStyle = "#d8d5c6";
    ctx.lineWidth = 3;
    ctx.strokeRect(1.5, 1.5, width - 3, height - 3);

    ctx.fillStyle = "#1d1e1a";
    ctx.font = "600 15px system-ui, sans-serif";
    ctx.fillText("SHOPPING LIST", 14, 23);

    const lines = this.listLines ?? [];
    if (lines.length === 0) {
      ctx.fillStyle = "#8a8b82";
      ctx.font = "14px system-ui, sans-serif";
      ctx.fillText("No practice list", 14, 64);
    }

    let y = 62;
    for (const line of lines.slice(0, 8)) {
      const product = getProduct(line.productId);
      if (!product) continue;
      const have = qtyOf(this.cartLines, line.productId);
      const done = have >= line.qty;

      ctx.strokeStyle = done ? "#4f7d31" : "#9a9b91";
      ctx.lineWidth = 2;
      ctx.strokeRect(14, y - 12, 15, 15);
      if (done) {
        ctx.beginPath();
        ctx.moveTo(17, y - 4);
        ctx.lineTo(21, y);
        ctx.lineTo(27, y - 10);
        ctx.strokeStyle = "#4f7d31";
        ctx.lineWidth = 2.5;
        ctx.stroke();
      }

      ctx.fillStyle = done ? "#8f9088" : "#22231e";
      ctx.font = "13px system-ui, sans-serif";
      const label = product.name.length > 26 ? `${product.name.slice(0, 25)}…` : product.name;
      ctx.fillText(label, 38, y);
      ctx.fillStyle = "#6b6c63";
      ctx.fillText(`${have}/${line.qty}`, width - 46, y);
      y += 30;
    }

    ctx.fillStyle = "#9a9b91";
    ctx.font = "12px system-ui, sans-serif";
    ctx.fillText("tap the paper to enlarge", 14, height - 14);

    this.paperTexture.needsUpdate = true;
  }

  private handleKeyDown(event: KeyboardEvent): void {
    if (!this.enabled) return;
    if (event.metaKey || event.ctrlKey || event.altKey) return;
    const target = event.target as HTMLElement | null;
    const tag = target?.tagName;
    if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT" || target?.isContentEditable)
      return;

    const key = event.key.toLowerCase();
    if (["w", "a", "s", "d", "arrowup", "arrowdown", "arrowleft", "arrowright"].includes(key)) {
      this.keys.add(key);
      event.preventDefault();
      return;
    }
    if (key === "e" || key === "enter") {
      this.interact();
      return;
    }
    if (key === "l") {
      this.callbacks.onPaperTap();
    }
  }

  private handlePointerDown(event: PointerEvent): void {
    if (!this.enabled) return;
    this.pointerDown = true;
    this.pointerId = event.pointerId;
    this.pointerLastX = event.clientX;
    this.pointerLastY = event.clientY;
    this.pointerTravel = 0;
    this.pointerStart = performance.now();
    try {
      this.canvas.setPointerCapture?.(event.pointerId);
    } catch {
      // Some browsers refuse capture for synthetic or already-released pointers.
    }
    this.audio.resume();
  }

  private handlePointerMove(event: PointerEvent): void {
    if (!this.pointerDown || event.pointerId !== this.pointerId) return;
    const dx = event.clientX - this.pointerLastX;
    const dy = event.clientY - this.pointerLastY;
    this.pointerLastX = event.clientX;
    this.pointerLastY = event.clientY;
    this.pointerTravel += Math.abs(dx) + Math.abs(dy);

    const sensitivity = this.settings.sensitivity;
    this.player.yaw -= dx * 0.0032 * sensitivity;
    this.player.pitch = clamp(this.player.pitch - dy * 0.0026 * sensitivity, -1.15, 1.15);
  }

  private handlePointerUp(event: PointerEvent): void {
    if (!this.pointerDown) return;
    const travel = this.pointerTravel;
    const duration = performance.now() - this.pointerStart;
    this.pointerDown = false;
    this.pointerId = null;
    if (travel < 10 && duration < 450) this.tap(event.clientX, event.clientY);
  }

  private tap(clientX: number, clientY: number): void {
    const rect = this.canvas.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) return;
    this.pointerNdc.set(
      ((clientX - rect.left) / rect.width) * 2 - 1,
      -((clientY - rect.top) / rect.height) * 2 + 1,
    );
    this.raycaster.setFromCamera(this.pointerNdc, this.camera);

    if (this.paper.visible && this.raycaster.intersectObject(this.paper, false).length > 0) {
      this.callbacks.onPaperTap();
      return;
    }

    const hits = this.raycaster.intersectObjects(this.root.children, true);
    for (const hit of hits) {
      if (hit.distance > STORE.reach) break;
      const id = this.productIdOf(hit.object);
      if (id) {
        this.setSelected(id);
        // Keep the tapped product selected for a moment so the crosshair
        // raycast cannot snatch the card away before the player reacts.
        this.tapHoldId = id;
        this.tapHoldUntil = performance.now() + 3000;
        return;
      }
    }
    this.tapHoldId = null;
    this.setSelected(null);
  }

  private productIdOf(object: THREE.Object3D): string | null {
    let node: THREE.Object3D | null = object;
    while (node) {
      const id = node.userData["productId"];
      if (typeof id === "string") return id;
      node = node.parent;
    }
    return null;
  }

  private setSelected(productId: string | null): void {
    if (this.selectedId === productId) return;
    this.selectedId = productId;
    this.updateHighlight();
    this.callbacks.onSelect(productId);
  }

  private updateSelection(): void {
    if (this.tapHoldId) {
      const stillSelected = this.selectedId === this.tapHoldId;
      if (stillSelected && performance.now() < this.tapHoldUntil) return;
      this.tapHoldId = null;
    }
    this.raycaster.setFromCamera(new THREE.Vector2(0, 0), this.camera);
    const hits = this.raycaster.intersectObjects(this.root.children, true);
    let found: string | null = null;
    for (const hit of hits) {
      if (hit.distance > STORE.reach) break;
      const id = this.productIdOf(hit.object);
      if (id) {
        found = id;
        break;
      }
    }
    this.setSelected(found);
  }

  private resolveCollisions(x: number, z: number): { x: number; z: number } {
    const radius = STORE.playerRadius;
    let px = x;
    let pz = z;
    for (const collider of this.colliders) {
      if (
        px > collider.minX - radius &&
        px < collider.maxX + radius &&
        pz > collider.minZ - radius &&
        pz < collider.maxZ + radius
      ) {
        const overlapX = Math.min(px - (collider.minX - radius), collider.maxX + radius - px);
        const overlapZ = Math.min(pz - (collider.minZ - radius), collider.maxZ + radius - pz);
        if (overlapX < overlapZ) {
          px += px < (collider.minX + collider.maxX) / 2 ? -overlapX : overlapX;
        } else {
          pz += pz < (collider.minZ + collider.maxZ) / 2 ? -overlapZ : overlapZ;
        }
      }
    }
    return {
      x: clamp(px, -STORE.wallHalfWidth + 0.45, STORE.wallHalfWidth - 0.45),
      z: clamp(pz, STORE.farZ + 0.75, STORE.entranceZ - 0.55),
    };
  }

  private updateMovement(dt: number): void {
    let strafe = this.move.x;
    let forward = -this.move.y;
    if (this.keys.has("a") || this.keys.has("arrowleft")) strafe -= 1;
    if (this.keys.has("d") || this.keys.has("arrowright")) strafe += 1;
    if (this.keys.has("w") || this.keys.has("arrowup")) forward += 1;
    if (this.keys.has("s") || this.keys.has("arrowdown")) forward -= 1;

    const length = Math.hypot(strafe, forward);
    if (length > 1) {
      strafe /= length;
      forward /= length;
    }
    if (!this.enabled) {
      strafe = 0;
      forward = 0;
    }

    const speed = 2.4;
    const sin = Math.sin(this.player.yaw);
    const cos = Math.cos(this.player.yaw);
    const targetVx = (-sin * forward + cos * strafe) * speed;
    const targetVz = (-cos * forward - sin * strafe) * speed;
    const blend = 1 - Math.exp(-dt * 12);
    this.player.vx += (targetVx - this.player.vx) * blend;
    this.player.vz += (targetVz - this.player.vz) * blend;

    const next = this.resolveCollisions(
      this.player.x + this.player.vx * dt,
      this.player.z + this.player.vz * dt,
    );
    if (next.x === this.player.x) this.player.vx = 0;
    if (next.z === this.player.z) this.player.vz = 0;
    this.player.x = next.x;
    this.player.z = next.z;

    const moving = Math.hypot(this.player.vx, this.player.vz) > 0.25;
    const bob = moving && !this.settings.reduceMotion ? Math.sin(this.elapsed * 9) * 0.014 : 0;
    this.camera.position.set(this.player.x, STORE.playerEye + bob, this.player.z);
    this.camera.rotation.set(this.player.pitch, this.player.yaw, 0);

    const cartTarget = new THREE.Vector3(
      this.player.x - Math.sin(this.player.yaw) * 0.86,
      0,
      this.player.z - Math.cos(this.player.yaw) * 0.86,
    );
    this.cart.group.position.lerp(cartTarget, 1 - Math.exp(-dt * 11));
    this.cart.group.rotation.y = this.player.yaw + Math.PI;
    this.cart.group.position.y =
      moving && !this.settings.reduceMotion ? Math.sin(this.elapsed * 18) * 0.004 : 0;

    const near = Math.hypot(this.player.x - 0, this.player.z - STORE.counterZ) < 2.9;
    if (near !== this.nearCheckout) {
      this.nearCheckout = near;
      this.callbacks.onNearCheckout(near);
    }
  }

  private updatePickup(dt: number): void {
    const pickup = this.pickup;
    if (!pickup) return;

    const scale = this.settings.reduceMotion ? 0.4 : 1;
    pickup.t += dt / (HAND_DURATION * scale);

    const handWorld = new THREE.Vector3();
    this.hand.group.getWorldPosition(handWorld);
    const cartWorld = this.basketWorld();

    if (pickup.phase === "toHand") {
      const t = clamp(pickup.t, 0, 1);
      const target = handWorld.clone().add(new THREE.Vector3(0, 0.03, 0));
      pickup.mesh.position.lerpVectors(pickup.from, target, ease(t));
      pickup.mesh.rotation.y = THREE.MathUtils.lerp(
        pickup.spin,
        this.player.yaw + Math.PI,
        ease(t),
      );
      pickup.mesh.rotation.x = -0.35 * ease(t);
      if (t >= 1) {
        pickup.phase = "toCart";
        pickup.t = 0;
        pickup.from = pickup.mesh.position.clone();
      }
      return;
    }

    const t = clamp(pickup.t, 0, 1);
    pickup.mesh.position.lerpVectors(pickup.from, cartWorld, ease(t));
    pickup.mesh.rotation.x = -0.35 * (1 - ease(t));
    pickup.mesh.rotation.y += dt * 2;
    if (t >= 1) {
      this.root.remove(pickup.mesh);
      this.pickup = null;
      this.hand.group.visible = false;
      this.audio.drop();
      this.callbacks.onPickupCommitted(pickup.productId);
    }
  }

  private updateCheckout(dt: number): void {
    const run = this.checkout;
    if (!run || !run.mesh) return;

    const scale = this.settings.reduceMotion ? 0.45 : 1;
    run.t += dt / (CHECKOUT_PHASE * scale);
    const t = clamp(run.t, 0, 1);

    const slot = run.index % 3;
    const counterSpot = this.counterTop.clone().add(new THREE.Vector3(slot * 0.32, 0, 0));
    const scannerSpot = this.scannerTop.clone().add(new THREE.Vector3(0, 0.02, 0));
    const bagSpot = this.bagTop.clone().add(new THREE.Vector3((run.index % 2) * 0.18, 0, 0));

    if (run.phase === "lift") {
      run.mesh.position.lerpVectors(run.from, counterSpot, ease(t));
      if (t >= 1) {
        run.phase = "scan";
        run.t = 0;
      }
      return;
    }

    if (run.phase === "scan") {
      const start = counterSpot;
      run.mesh.position.lerpVectors(start, scannerSpot, ease(t));
      run.mesh.rotation.y += dt * 4;
      if (t >= 1) {
        this.audio.scan();
        run.scanned += 1;
        this.callbacks.onScanProgress(run.scanned, run.queue.length);
        run.phase = "bag";
        run.t = 0;
      }
      return;
    }

    run.mesh.position.lerpVectors(scannerSpot, bagSpot, ease(t));
    if (t >= 1) {
      this.root.remove(run.mesh);
      run.mesh = null;
      run.index += 1;
      if (run.index >= run.queue.length) {
        this.checkout = null;
        this.callbacks.onScanComplete();
      } else {
        this.spawnCheckoutUnit();
      }
    }
  }

  private loop = (time: number): void => {
    if (this.disposed) return;
    this.frame = requestAnimationFrame(this.loop);
    if (!this.running) return;

    const dt = this.lastTime === 0 ? 0 : Math.min((time - this.lastTime) / 1000, 0.05);
    this.lastTime = time;
    this.elapsed += dt;

    this.updateMovement(dt);
    this.updatePickup(dt);
    this.updateCheckout(dt);

    this.selectionClock += dt;
    if (this.selectionClock > 0.12) {
      this.selectionClock = 0;
      this.updateSelection();
    }

    if (this.highlight.visible) {
      const pulse = 0.7 + Math.sin(this.elapsed * 4) * 0.25;
      (this.highlight.material as THREE.LineBasicMaterial).opacity = pulse;
    }

    this.renderer.render(this.scene, this.camera);
  };

  dispose(): void {
    if (this.disposed) return;
    this.disposed = true;
    cancelAnimationFrame(this.frame);

    window.removeEventListener("keydown", this.onKeyDown);
    window.removeEventListener("keyup", this.onKeyUp);
    document.removeEventListener("visibilitychange", this.onVisibility);
    this.canvas.removeEventListener("pointerdown", this.onPointerDown);
    this.canvas.removeEventListener("pointermove", this.onPointerMove);
    this.canvas.removeEventListener("pointerup", this.onPointerUp);
    this.canvas.removeEventListener("pointercancel", this.onPointerUp);
    this.resizeObserver?.disconnect();

    this.scene.traverse((object) => {
      const mesh = object as THREE.Mesh;
      if (mesh.geometry) mesh.geometry.dispose();
      const material = mesh.material;
      if (Array.isArray(material)) material.forEach((item) => item.dispose());
      else if (material) material.dispose();
    });

    this.renderer.dispose();
    this.audio.dispose();
    disposeProxyCaches();
    disposeTextCache();
  }
}
