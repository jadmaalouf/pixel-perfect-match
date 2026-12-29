import type { DatabaseSync } from "node:sqlite";

// Categories are a starting taxonomy. Products and delivery zones are clearly flagged demo
// records that the owner can remove from the admin studio in one action.
const CATEGORIES: [string, string, string][] = [
  ["Cement & Blocks", "إسمنت وبلوك", "Ciment et parpaings"],
  ["Steel & Metal", "حديد ومعادن", "Acier et métaux"],
  ["Tiles & Flooring", "بلاط وأرضيات", "Carrelage et sols"],
  ["Wood & Boards", "خشب وألواح", "Bois et panneaux"],
  ["Paints & Finishing", "دهانات وتشطيب", "Peintures et finitions"],
  ["Plumbing", "أدوات صحية", "Plomberie"],
  ["Electrical Accessories", "لوازم كهربائية", "Accessoires électriques"],
  ["Hardware & Safety", "خردوات وسلامة", "Quincaillerie et sécurité"],
];

type Demo = {
  sku: string;
  category: number;
  name: [string, string, string];
  unit: string;
  price: number;
  min: number;
  stock: number;
  tiers?: [number, number][];
  specs: [string, string][];
  toOrder?: boolean;
};

const PRODUCTS: Demo[] = [
  {
    sku: "DEMO-CEM-50",
    category: 1,
    name: ["Portland cement, 50 kg bag", "إسمنت بورتلاندي ٥٠ كغ", "Ciment Portland, sac 50 kg"],
    unit: "bag",
    price: 650,
    min: 1,
    stock: 1200,
    tiers: [
      [50, 620],
      [200, 590],
    ],
    specs: [["Bag weight", "50 kg"]],
  },
  {
    sku: "DEMO-BLK-15",
    category: 1,
    name: ["Hollow concrete block 15 cm", "بلوك إسمنتي مفرغ ١٥ سم", "Parpaing creux 15 cm"],
    unit: "piece",
    price: 85,
    min: 10,
    stock: 8000,
    tiers: [
      [500, 78],
      [2000, 72],
    ],
    specs: [["Size", "40 × 20 × 15 cm"]],
  },
  {
    sku: "DEMO-STL-12",
    category: 2,
    name: ["Steel rebar 12 mm", "حديد تسليح ١٢ ملم", "Fer à béton 12 mm"],
    unit: "ton",
    price: 72000,
    min: 1,
    stock: 40,
    specs: [["Diameter", "12 mm"]],
  },
  {
    sku: "DEMO-TIL-6060",
    category: 3,
    name: ["Porcelain floor tile 60×60", "بلاط بورسلان ٦٠×٦٠", "Grès cérame 60×60"],
    unit: "box",
    price: 1850,
    min: 1,
    stock: 340,
    tiers: [[40, 1720]],
    specs: [
      ["Coverage per box", "1.44 m²"],
      ["Pieces per box", "4"],
    ],
  },
  {
    sku: "DEMO-PLY-18",
    category: 4,
    name: ["Plywood board 18 mm", "لوح أبلكاش ١٨ ملم", "Contreplaqué 18 mm"],
    unit: "piece",
    price: 3200,
    min: 1,
    stock: 90,
    specs: [
      ["Size", "244 × 122 cm"],
      ["Thickness", "18 mm"],
    ],
  },
  {
    sku: "DEMO-PNT-18",
    category: 5,
    name: [
      "Interior wall paint, white, 18 L",
      "دهان داخلي أبيض ١٨ ليتر",
      "Peinture intérieure blanche 18 L",
    ],
    unit: "piece",
    price: 4500,
    min: 1,
    stock: 60,
    tiers: [[10, 4200]],
    specs: [
      ["Volume", "18 L"],
      ["Coverage", "10 m² per litre per coat"],
    ],
  },
  {
    sku: "DEMO-PVC-110",
    category: 6,
    name: ["PVC drain pipe 110 mm, 3 m", "أنبوب تصريف ١١٠ ملم ٣ م", "Tube PVC 110 mm, 3 m"],
    unit: "piece",
    price: 780,
    min: 1,
    stock: 220,
    specs: [
      ["Diameter", "110 mm"],
      ["Length", "3 m"],
    ],
  },
  {
    sku: "DEMO-CBL-BOX",
    category: 7,
    name: ["Flush wall box", "علبة كهرباء جدارية", "Boîte d’encastrement"],
    unit: "piece",
    price: 40,
    min: 10,
    stock: 1500,
    specs: [["Shape", "Round"]],
  },
  {
    sku: "DEMO-HLM-01",
    category: 8,
    name: ["Safety helmet", "خوذة سلامة", "Casque de chantier"],
    unit: "piece",
    price: 900,
    min: 1,
    stock: 0,
    toOrder: true,
    specs: [["Colour", "Yellow"]],
  },
];

export function seed(db: DatabaseSync) {
  if (db.prepare("SELECT 1 FROM settings WHERE key = 'seeded'").get()) return;
  const at = new Date().toISOString();
  const category = db.prepare("INSERT INTO categories (name) VALUES (?)");
  for (const [en, ar, fr] of CATEGORIES) category.run(JSON.stringify({ en, ar, fr }));

  const product = db.prepare(
    `INSERT INTO products (sku, category_id, brand, name, description, unit, price_cents, min_qty, step, stock, to_order, tiers, specs, images, status, demo, created_at)
     VALUES (?, ?, 'Demo brand', ?, ?, ?, ?, ?, 1, ?, ?, ?, ?, '[]', 'published', 1, ?)`,
  );
  for (const p of PRODUCTS) {
    const [en, ar, fr] = p.name;
    product.run(
      p.sku,
      p.category,
      JSON.stringify({ en, ar, fr }),
      JSON.stringify({
        en: "Demo listing for testing. Not a real offer.",
        ar: "منتج تجريبي للاختبار وليس عرضاً حقيقياً.",
        fr: "Article de démonstration, pas une offre réelle.",
      }),
      p.unit,
      p.price,
      p.min,
      p.stock,
      p.toOrder ? 1 : 0,
      JSON.stringify((p.tiers ?? []).map(([minQty, priceCents]) => ({ minQty, priceCents }))),
      JSON.stringify(p.specs.map(([label, value]) => ({ label, value }))),
      at,
    );
  }

  const zone = db.prepare("INSERT INTO zones (name, fee_cents, demo) VALUES (?, ?, 1)");
  zone.run("Beirut (demo fee)", 1500);
  zone.run("Mount Lebanon (demo fee)", 2500);
  db.prepare("INSERT INTO settings (key, value) VALUES ('seeded', '1')").run();
}
