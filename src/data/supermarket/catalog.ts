// Generated from Supermarket_Product_3D_Manifest.json (supplied reference pack).
// Reference facts only: identities, suggested geometry/materials and photo links.
// Demo prices, stock and shelf placements live in src/game/products.ts instead.

export type ReferencePhoto = {
  role: string;
  imageUrl: string;
  sourcePage: string;
  description: string;
};

export type CatalogEntry = {
  id: string;
  name: string;
  category: string;
  fixture: string;
  template: string;
  material: string;
  variantNote: string;
  assetStatus: string;
  dimensionsM: string | null;
  barcode: string | null;
  photos: ReferencePhoto[];
};

export const CATEGORIES = [
  "Fresh produce",
  "Dairy and eggs",
  "Poultry",
  "Bread grains and cereals",
  "Pantry and canned food",
  "Spices",
  "Snacks and sweets",
  "Drinks",
] as const;

export type Category = (typeof CATEGORIES)[number];

export const CATALOG: CatalogEntry[] = [
  {
    id: "P001",
    name: "Cucumbers",
    category: "Fresh produce",
    fixture: "Left aisle: produce bins",
    template: "organic cucumber",
    material: "green organic surface, subtle bumps",
    variantNote:
      "Front/primary visual reference. Confirm real dimensions, barcode, and unpictured label surfaces before production.",
    assetStatus: "reference_only_no_3d_model_created",
    dimensionsM: null,
    barcode: null,
    photos: [
      {
        role: "primary",
        imageUrl:
          "https://d145dj1pf6foch.cloudfront.net/catalog/product/cache/6e2b65635d989aca0c9c17976a13dc90/1/0/109603-v001-1_4.jpg",
        sourcePage: "https://www.spinneyslebanon.com/default/loose-cucumber-per-kg.html",
        description: "Loose cucumber",
      },
    ],
  },
  {
    id: "P002",
    name: "Tomatoes",
    category: "Fresh produce",
    fixture: "Left aisle: produce bins",
    template: "organic tomato cluster",
    material: "smooth red organic skin; optional vine for pictured variant",
    variantNote:
      "A cherry-vine tomato photo is used as the initial visual reference for fresh tomatoes.",
    assetStatus: "reference_only_no_3d_model_created",
    dimensionsM: null,
    barcode: null,
    photos: [
      {
        role: "primary",
        imageUrl:
          "https://d145dj1pf6foch.cloudfront.net/catalog/product/cache/985525750af30144eb836fa47dbe8f82/4/3/438308-v001-1.jpg",
        sourcePage: "https://www.spinneyslebanon.com/default/tomato-cherry-vine-honing-tomt.html",
        description: "Cherry Vine Tomatoes",
      },
    ],
  },
  {
    id: "P003",
    name: "Potatoes",
    category: "Fresh produce",
    fixture: "Left aisle: produce bins",
    template: "organic potato",
    material: "irregular tuber, earthy matte skin",
    variantNote:
      "Front/primary visual reference. Confirm real dimensions, barcode, and unpictured label surfaces before production.",
    assetStatus: "reference_only_no_3d_model_created",
    dimensionsM: null,
    barcode: null,
    photos: [
      {
        role: "primary",
        imageUrl:
          "https://d145dj1pf6foch.cloudfront.net/catalog/product/cache/985525750af30144eb836fa47dbe8f82/2/4/248156-v001-1.jpg",
        sourcePage: "https://www.spinneyslebanon.com/default/potato-agria-loose-248156-v001.html",
        description: "Loose Agria Potatoes",
      },
    ],
  },
  {
    id: "P004",
    name: "Granny Smith apples",
    category: "Fresh produce",
    fixture: "Left aisle: produce bins",
    template: "organic apple",
    material: "green waxy skin with stem and dimple",
    variantNote:
      "Front/primary visual reference. Confirm real dimensions, barcode, and unpictured label surfaces before production.",
    assetStatus: "reference_only_no_3d_model_created",
    dimensionsM: null,
    barcode: null,
    photos: [
      {
        role: "primary",
        imageUrl:
          "https://d145dj1pf6foch.cloudfront.net/catalog/product/cache/6bd18471927b681163290e82d5556ffd/1/0/109015-v001-1.jpg",
        sourcePage: "https://www.spinneyslebanon.com/ajaltoun/apple-granny-smith-local-per-kg.html",
        description: "Local Granny Smith apples",
      },
    ],
  },
  {
    id: "P005",
    name: "Yellow bell peppers",
    category: "Fresh produce",
    fixture: "Left aisle: produce bins",
    template: "organic bell pepper",
    material: "yellow smooth lobed pepper and green stem",
    variantNote:
      "Front/primary visual reference. Confirm real dimensions, barcode, and unpictured label surfaces before production.",
    assetStatus: "reference_only_no_3d_model_created",
    dimensionsM: null,
    barcode: null,
    photos: [
      {
        role: "primary",
        imageUrl:
          "https://d145dj1pf6foch.cloudfront.net/catalog/product/cache/6e2b65635d989aca0c9c17976a13dc90/1/0/109732-v001-1_3.jpg",
        sourcePage: "https://www.spinneyslebanon.com/yellow-capsicum-local-per-kg.html",
        description: "Local yellow capsicum",
      },
    ],
  },
  {
    id: "P006",
    name: "Taanayel Labneh Baladi 500 g",
    category: "Dairy and eggs",
    fixture: "Left aisle: chilled dairy and egg display",
    template: "lidded tub",
    material: "opaque or semi-matte food-grade plastic, snap lid",
    variantNote:
      "Front/primary visual reference. Confirm real dimensions, barcode, and unpictured label surfaces before production.",
    assetStatus: "reference_only_no_3d_model_created",
    dimensionsM: null,
    barcode: null,
    photos: [
      {
        role: "primary",
        imageUrl:
          "https://d145dj1pf6foch.cloudfront.net/catalog/product/cache/985525750af30144eb836fa47dbe8f82/1/4/142839-v001-1_2.jpg",
        sourcePage: "https://www.spinneyslebanon.com/taanayel-les-fermes-labneh-baladieh-500g.html",
        description: "Taanayel Les Fermes Labneh Baladieh 500g",
      },
      {
        role: "alternate",
        imageUrl:
          "https://d145dj1pf6foch.cloudfront.net/catalog/product/cache/dc1b602c7afcdb464abcc2496ba75b94/1/4/142839-v001-2_1.jpg",
        sourcePage: "https://www.spinneyslebanon.com/taanayel-les-fermes-labneh-baladieh-500g.html",
        description: "Taanayel Les Fermes Labneh Baladieh 500g",
      },
    ],
  },
  {
    id: "P007",
    name: "Taanayel Laban Premium 1 kg",
    category: "Dairy and eggs",
    fixture: "Left aisle: chilled dairy and egg display",
    template: "lidded tub or bucket",
    material: "smooth plastic container and lid, handle only if reference confirms",
    variantNote:
      "Front/primary visual reference. Confirm real dimensions, barcode, and unpictured label surfaces before production.",
    assetStatus: "reference_only_no_3d_model_created",
    dimensionsM: null,
    barcode: null,
    photos: [
      {
        role: "primary",
        imageUrl:
          "https://d145dj1pf6foch.cloudfront.net/catalog/product/cache/985525750af30144eb836fa47dbe8f82/5/2/522748-v001-1.jpg",
        sourcePage:
          "https://www.spinneyslebanon.com/default/fermes-tenaayel-laban-premium-1kg.html",
        description: "Taanayel Les Fermes Laban Premium",
      },
      {
        role: "alternate",
        imageUrl:
          "https://d145dj1pf6foch.cloudfront.net/catalog/product/cache/985525750af30144eb836fa47dbe8f82/5/2/522748-v001-2.jpg",
        sourcePage:
          "https://www.spinneyslebanon.com/default/fermes-tenaayel-laban-premium-1kg.html",
        description: "Taanayel Les Fermes Laban Premium",
      },
    ],
  },
  {
    id: "P008",
    name: "Taanayel Ayran 250 ml",
    category: "Dairy and eggs",
    fixture: "Left aisle: chilled dairy and egg display",
    template: "small drink cup or bottle",
    material: "plastic cup/bottle with sealed lid, confirm exact package",
    variantNote:
      "Front/primary visual reference. Confirm real dimensions, barcode, and unpictured label surfaces before production.",
    assetStatus: "reference_only_no_3d_model_created",
    dimensionsM: null,
    barcode: null,
    photos: [
      {
        role: "primary",
        imageUrl:
          "https://d145dj1pf6foch.cloudfront.net/catalog/product/cache/dc1b602c7afcdb464abcc2496ba75b94/1/3/134550-v001-1_2.jpg",
        sourcePage: "https://www.spinneyslebanon.com/taanayel-les-fermes-ayran-250ml.html",
        description: "Taanayel Les Fermes Ayran Bottle",
      },
      {
        role: "alternate",
        imageUrl:
          "https://d145dj1pf6foch.cloudfront.net/catalog/product/cache/985525750af30144eb836fa47dbe8f82/1/3/134550-v001-2_1.jpg",
        sourcePage: "https://www.spinneyslebanon.com/default/taanayel-les-fermes-ayran-250ml.html",
        description: "Taanayel Les Fermes Ayran 250ml Bottle",
      },
    ],
  },
  {
    id: "P009",
    name: "Dairy Khoury Labneh 400 g",
    category: "Dairy and eggs",
    fixture: "Left aisle: chilled dairy and egg display",
    template: "lidded tub",
    material: "opaque plastic container and snap lid",
    variantNote:
      "Front/primary visual reference. Confirm real dimensions, barcode, and unpictured label surfaces before production.",
    assetStatus: "reference_only_no_3d_model_created",
    dimensionsM: null,
    barcode: null,
    photos: [
      {
        role: "primary",
        imageUrl:
          "https://d145dj1pf6foch.cloudfront.net/catalog/product/cache/985525750af30144eb836fa47dbe8f82/3/1/315405-V001.jpg",
        sourcePage: "https://www.spinneyslebanon.com/khoury-dairy-labneh-400g.html",
        description: "Khoury Dairy Labneh 400g",
      },
      {
        role: "alternate",
        imageUrl:
          "https://d145dj1pf6foch.cloudfront.net/catalog/product/cache/dc1b602c7afcdb464abcc2496ba75b94/3/1/315405-V001_2.jpg",
        sourcePage: "https://www.spinneyslebanon.com/khoury-dairy-labneh-400g.html",
        description: "Khoury Dairy Labneh 400g",
      },
    ],
  },
  {
    id: "P010",
    name: "Min El Dayaa Halloum",
    category: "Dairy and eggs",
    fixture: "Left aisle: chilled dairy and egg display",
    template: "cheese package",
    material: "sealed flexible film or tub; inspect actual pack",
    variantNote:
      "Front/primary visual reference. Confirm real dimensions, barcode, and unpictured label surfaces before production.",
    assetStatus: "reference_only_no_3d_model_created",
    dimensionsM: null,
    barcode: null,
    photos: [
      {
        role: "primary",
        imageUrl:
          "https://d145dj1pf6foch.cloudfront.net/catalog/product/cache/985525750af30144eb836fa47dbe8f82/5/6/562412-v001-1.jpg",
        sourcePage:
          "https://www.spinneyslebanon.com/default/halloum-cheese-full-fat-562412-v001.html",
        description: "Min El Dayaa Full-Fat Halloumi Cheese",
      },
    ],
  },
  {
    id: "P011",
    name: "Min El Dayaa Akkawi",
    category: "Dairy and eggs",
    fixture: "Left aisle: chilled dairy and egg display",
    template: "cheese package",
    material: "sealed film or tub, confirm sold-by-weight variant",
    variantNote: "The retailer lists cheese by weight. Confirm the final sellable package.",
    assetStatus: "reference_only_no_3d_model_created",
    dimensionsM: null,
    barcode: null,
    photos: [
      {
        role: "primary",
        imageUrl:
          "https://d145dj1pf6foch.cloudfront.net/catalog/product/cache/6e2b65635d989aca0c9c17976a13dc90/5/6/562420-v001-1.jpg",
        sourcePage: "https://www.spinneyslebanon.com/default/akkawi-cheese-562420-v001.html",
        description: "Min El Dayaa Akkawi cheese",
      },
    ],
  },
  {
    id: "P012",
    name: "Hawa Chicken Brown Eggs 15 eggs",
    category: "Dairy and eggs",
    fixture: "Left aisle: chilled dairy and egg display",
    template: "egg carton",
    material: "molded pulp or plastic egg tray and closure, confirm exact format",
    variantNote:
      "Front/primary visual reference. Confirm real dimensions, barcode, and unpictured label surfaces before production.",
    assetStatus: "reference_only_no_3d_model_created",
    dimensionsM: null,
    barcode: null,
    photos: [
      {
        role: "primary",
        imageUrl:
          "https://cdn.mafrservices.com/sys-master-root/hde/h7a/9299969802270/10317_main.jpg?im=Resize%3D480",
        sourcePage:
          "https://www.carrefourlebanon.com/maflbn/en/brown-eggs/hawa-red-eggs-15/p/10317",
        description: "Hawa Chicken Brown Eggs Pack",
      },
      {
        role: "alternate",
        imageUrl:
          "https://d145dj1pf6foch.cloudfront.net/catalog/product/cache/985525750af30144eb836fa47dbe8f82/1/4/142462-v001-1_1.jpg",
        sourcePage: "https://www.spinneyslebanon.com/default/hawa-chicken-15-brown-eggs.html",
        description: "HAWA Chicken Brown Fresh Eggs",
      },
    ],
  },
  {
    id: "P013",
    name: "Tanmia Whole Chicken",
    category: "Poultry",
    fixture: "Left aisle: refrigerated packaged-poultry display",
    template: "wrapped whole-poultry pack",
    material: "sealed food-grade retail wrap or bag; packaged appearance only",
    variantNote: "Sold by kilogram in the retailer listing. Confirm actual packaging and weight.",
    assetStatus: "reference_only_no_3d_model_created",
    dimensionsM: null,
    barcode: null,
    photos: [
      {
        role: "primary",
        imageUrl:
          "https://d145dj1pf6foch.cloudfront.net/catalog/product/cache/6e2b65635d989aca0c9c17976a13dc90/1/3/134378-v001-1.jpg",
        sourcePage: "https://www.spinneyslebanon.com/tanmia-whole-chicken-per-kg.html",
        description: "Tanmia whole chicken",
      },
    ],
  },
  {
    id: "P014",
    name: "Tanmia Chicken Wings 650 g",
    category: "Poultry",
    fixture: "Left aisle: refrigerated packaged-poultry display",
    template: "sealed poultry tray",
    material: "opaque tray, transparent stretch/sealing film, packaged appearance only",
    variantNote:
      "Front/primary visual reference. Confirm real dimensions, barcode, and unpictured label surfaces before production.",
    assetStatus: "reference_only_no_3d_model_created",
    dimensionsM: null,
    barcode: null,
    photos: [
      {
        role: "primary",
        imageUrl:
          "https://d145dj1pf6foch.cloudfront.net/catalog/product/cache/6e2b65635d989aca0c9c17976a13dc90/2/7/274199-v001-1_1.jpg",
        sourcePage: "https://www.spinneyslebanon.com/default/tanmia-chicken-wings-650g.html",
        description: "Tanmia chicken wings",
      },
    ],
  },
  {
    id: "P015",
    name: "Tanmia Chicken Thigh Fillet 650 g",
    category: "Poultry",
    fixture: "Left aisle: refrigerated packaged-poultry display",
    template: "sealed poultry tray",
    material: "opaque tray, transparent sealing film, packaged appearance only",
    variantNote:
      "Front/primary visual reference. Confirm real dimensions, barcode, and unpictured label surfaces before production.",
    assetStatus: "reference_only_no_3d_model_created",
    dimensionsM: null,
    barcode: null,
    photos: [
      {
        role: "primary",
        imageUrl:
          "https://d145dj1pf6foch.cloudfront.net/catalog/product/cache/6e2b65635d989aca0c9c17976a13dc90/2/7/274200-v001-1_12.jpg",
        sourcePage: "https://www.spinneyslebanon.com/default/chicken-thigh-filet.html",
        description: "Tanmia chicken thigh filet",
      },
    ],
  },
  {
    id: "P016",
    name: "Tanmia Chicken Drumsticks 650 g",
    category: "Poultry",
    fixture: "Left aisle: refrigerated packaged-poultry display",
    template: "sealed poultry tray",
    material: "opaque tray, transparent sealing film, packaged appearance only",
    variantNote:
      "Front/primary visual reference. Confirm real dimensions, barcode, and unpictured label surfaces before production.",
    assetStatus: "reference_only_no_3d_model_created",
    dimensionsM: null,
    barcode: null,
    photos: [
      {
        role: "primary",
        imageUrl:
          "https://d145dj1pf6foch.cloudfront.net/catalog/product/cache/985525750af30144eb836fa47dbe8f82/2/7/274197-v001-1_1_1.jpg",
        sourcePage: "https://www.spinneyslebanon.com/default/chicken-drumsticks-274197-v001.html",
        description: "Tanmia Chicken Drumsticks Packaging",
      },
    ],
  },
  {
    id: "P017",
    name: "Tanmia Chicken Fillet Halves 650 g",
    category: "Poultry",
    fixture: "Left aisle: refrigerated packaged-poultry display",
    template: "sealed poultry tray",
    material: "opaque tray, transparent sealing film, packaged appearance only",
    variantNote:
      "Retailer title lists 650 g, while description mentions 700 g. Verify the actual package before modeling.",
    assetStatus: "reference_only_no_3d_model_created",
    dimensionsM: null,
    barcode: null,
    photos: [
      {
        role: "primary",
        imageUrl:
          "https://d145dj1pf6foch.cloudfront.net/catalog/product/cache/6e2b65635d989aca0c9c17976a13dc90/2/7/274195-v001-1_1_1.jpg",
        sourcePage: "https://www.spinneyslebanon.com/default/tanmia-chicken-filet-halves-700g.html",
        description: "Tanmia chicken filet halves",
      },
    ],
  },
  {
    id: "P018",
    name: "Tanmia Chicken Escalope 500 g",
    category: "Poultry",
    fixture: "Left aisle: refrigerated packaged-poultry display",
    template: "sealed poultry tray",
    material: "tray and sealed film, packaged appearance only",
    variantNote:
      "Front/primary visual reference. Confirm real dimensions, barcode, and unpictured label surfaces before production.",
    assetStatus: "reference_only_no_3d_model_created",
    dimensionsM: null,
    barcode: null,
    photos: [
      {
        role: "primary",
        imageUrl: "https://tanmia.com/wp-content/uploads/2022/08/Tanmia-chicken-escalope.png",
        sourcePage: "https://tanmia.com/products/frozen-processed/classic-chicken-escalope-500g/",
        description: "Tanmia Classic Chicken Escalope Packaging",
      },
    ],
  },
  {
    id: "P019",
    name: "Pain D'Or White Arabic Bread",
    category: "Bread grains and cereals",
    fixture: "Left aisle: bakery and dry-goods shelf",
    template: "flat bread bag",
    material: "flexible transparent/printed film with folded seams",
    variantNote:
      "The pictured listing is the small white Arabic bread variant; confirm preferred pack size.",
    assetStatus: "reference_only_no_3d_model_created",
    dimensionsM: null,
    barcode: null,
    photos: [
      {
        role: "primary",
        imageUrl:
          "https://d145dj1pf6foch.cloudfront.net/catalog/product/cache/985525750af30144eb836fa47dbe8f82/2/1/218491-v001-1_1.jpg",
        sourcePage:
          "https://www.spinneyslebanon.com/default/catalog/product/view/id/209534/s/arabic-bread/",
        description: "Pain d’Or Small White Arabic Bread",
      },
    ],
  },
  {
    id: "P020",
    name: "Pain D'Or Brown Arabic Bread",
    category: "Bread grains and cereals",
    fixture: "Left aisle: bakery and dry-goods shelf",
    template: "flat bread bag",
    material: "flexible transparent/printed film with folded seams",
    variantNote:
      "Front/primary visual reference. Confirm real dimensions, barcode, and unpictured label surfaces before production.",
    assetStatus: "reference_only_no_3d_model_created",
    dimensionsM: null,
    barcode: null,
    photos: [
      {
        role: "primary",
        imageUrl:
          "https://d145dj1pf6foch.cloudfront.net/catalog/product/cache/6bd18471927b681163290e82d5556ffd/2/1/218492-v001-1.jpg",
        sourcePage: "https://www.spinneyslebanon.com/ajaltoun/brown-arabic-bread.html",
        description: "Pain D'Or brown Arabic bread",
      },
    ],
  },
  {
    id: "P021",
    name: "Chtoura Garden Egyptian Rice 5 kg",
    category: "Bread grains and cereals",
    fixture: "Left aisle: bakery and dry-goods shelf",
    template: "large rice bag",
    material: "flexible woven or laminated bag, filled silhouette, seam",
    variantNote:
      "Front/primary visual reference. Confirm real dimensions, barcode, and unpictured label surfaces before production.",
    assetStatus: "reference_only_no_3d_model_created",
    dimensionsM: null,
    barcode: null,
    photos: [
      {
        role: "primary",
        imageUrl:
          "https://bazarmarkt.com/559931-large_default/%D8%B1%D8%B2_%D8%AD%D8%A8%D8%A9_%D9%85%D8%B5%D8%B1%D9%8A%D8%A9_%D9%81%D8%A7%D8%AE%D8%B1%D8%A9_%D8%AD%D8%AF%D8%A7%D8%A6%D9%82_%D8%B4%D8%AA%D9%88%D8%B1%D8%A9_5000_%D8%BA%D8%B1%D8%A7%D9%85.jpg",
        sourcePage:
          "https://bazarmarkt.com/ar/%D8%A3%D8%B1%D8%B2/64269-%D8%B1%D8%B2_%D8%AD%D8%A8%D8%A9_%D9%85%D8%B5%D8%B1%D9%8A%D8%A9_%D9%81%D8%A7%D8%AE%D8%B1%D8%A9_%D8%AD%D8%AF%D8%A7%D8%A6%D9%82_%D8%B4%D8%AA%D9%88%D8%B1%D8%A9_5000_%D8%BA%D8%B1%D8%A7%D9%85.html",
        description: "Chtoura Garden Premium Egyptian Rice",
      },
    ],
  },
  {
    id: "P022",
    name: "Poppins Corn Flakes 350 g",
    category: "Bread grains and cereals",
    fixture: "Left aisle: bakery and dry-goods shelf",
    template: "cereal box",
    material: "rectangular paperboard carton, folded end flaps",
    variantNote: "Alternative image may show a different packaging-language version.",
    assetStatus: "reference_only_no_3d_model_created",
    dimensionsM: null,
    barcode: null,
    photos: [
      {
        role: "primary",
        imageUrl:
          "https://cdn.mafrservices.com/sys-master-root/h4b/hdc/49612844040222/395692_main.jpg",
        sourcePage:
          "https://www.carrefourlebanon.com/maflbn/en/corn-flakes/poppins-corn-flakes-350g/p/395692",
        description: "Poppins Corn Flakes 350g Box",
      },
      {
        role: "alternate",
        imageUrl: "https://poppins.com/sites/default/files/products/2021-04/Corn-Flakes-ar_0.png",
        sourcePage: "https://poppins.com/ar/product/kwrn-flyks",
        description: "Poppins Corn Flakes Cereal Box",
      },
    ],
  },
  {
    id: "P023",
    name: "Poppins Granolies Classic 300 g",
    category: "Bread grains and cereals",
    fixture: "Left aisle: bakery and dry-goods shelf",
    template: "granola carton or pouch",
    material: "paperboard or sealed flexible laminate, confirm format",
    variantNote:
      "Alternative image shows a different packaging format; choose the exact local SKU before modeling.",
    assetStatus: "reference_only_no_3d_model_created",
    dimensionsM: null,
    barcode: null,
    photos: [
      {
        role: "primary",
        imageUrl:
          "https://superdokan.com/cdn/shop/files/Granolies_Pouches-Classic.jpg?v=1709983967",
        sourcePage:
          "https://superdokan.com/en-lb/collections/poppins-20-off/products/poppins-granolies-classic-300g",
        description: "Poppins Granolies Classic Muesli",
      },
      {
        role: "alternate",
        imageUrl: "https://shop.difcogroup.com/storage/products/fg-001880-new.jpg",
        sourcePage: "https://shop.difcogroup.com/products/granolies-classic",
        description: "Poppins Granolies Classic Cereal Box",
      },
    ],
  },
  {
    id: "P024",
    name: "Poppins Granolies Chocolate Brownie 300 g",
    category: "Bread grains and cereals",
    fixture: "Left aisle: bakery and dry-goods shelf",
    template: "granola carton or pouch",
    material: "paperboard or sealed flexible laminate, confirm format",
    variantNote:
      "Front/primary visual reference. Confirm real dimensions, barcode, and unpictured label surfaces before production.",
    assetStatus: "reference_only_no_3d_model_created",
    dimensionsM: null,
    barcode: null,
    photos: [
      {
        role: "primary",
        imageUrl:
          "https://superdokan.com/cdn/shop/files/Granolies_Pouches-Chocolate-Brownie_d623057e-da7e-4090-b074-9e97ac13fc58.jpg?v=1710144515",
        sourcePage:
          "https://superdokan.com/en-lb/products/poppins-granolies-chocolate-brownie-300g",
        description: "Poppins Granolies Chocolate Brownie Muesli Clusters",
      },
    ],
  },
  {
    id: "P025",
    name: "Al Wadi Hummus Tahina 400 g",
    category: "Pantry and canned food",
    fixture: "Right aisle: pantry shelves",
    template: "food can",
    material: "metal cylinder, rolled rim, separate lid and printed wrap",
    variantNote:
      "Front/primary visual reference. Confirm real dimensions, barcode, and unpictured label surfaces before production.",
    assetStatus: "reference_only_no_3d_model_created",
    dimensionsM: null,
    barcode: null,
    photos: [
      {
        role: "primary",
        imageUrl: "https://yallafood.eu/cdn/shop/products/AW006_800x.png?v=1625644093",
        sourcePage: "https://yallafood.eu/products/houmous-tahini",
        description: "Al Wadi Al Akhdar Hummus Tahina 400g",
      },
    ],
  },
  {
    id: "P026",
    name: "Al Wadi Baba Ghannouge 385 g",
    category: "Pantry and canned food",
    fixture: "Right aisle: pantry shelves",
    template: "food can",
    material: "metal cylinder, rolled rim, separate lid and printed wrap",
    variantNote:
      "Front/primary visual reference. Confirm real dimensions, barcode, and unpictured label surfaces before production.",
    assetStatus: "reference_only_no_3d_model_created",
    dimensionsM: null,
    barcode: null,
    photos: [
      {
        role: "primary",
        imageUrl: "https://yallafood.eu/cdn/shop/products/AW008_1024x1024.png?v=1625497391",
        sourcePage: "https://yallafood.eu/products/baba-ghannouge",
        description: "Al Wadi Al Akhdar Baba Ghannouge",
      },
    ],
  },
  {
    id: "P027",
    name: "Al Wadi Foul Moudammas 400 g",
    category: "Pantry and canned food",
    fixture: "Right aisle: pantry shelves",
    template: "food can",
    material: "metal cylinder, rolled rim, separate lid and printed wrap",
    variantNote:
      "Front/primary visual reference. Confirm real dimensions, barcode, and unpictured label surfaces before production.",
    assetStatus: "reference_only_no_3d_model_created",
    dimensionsM: null,
    barcode: null,
    photos: [
      {
        role: "primary",
        imageUrl:
          "https://cdn.mafrservices.com/sys-master-root/h66/h62/49578247782430/48875_main.jpg",
        sourcePage:
          "https://www.carrefourlebanon.com/maflbn/en/foul-medamas-broad-beans/wak-foul-moudammas-leb-recipe-400g/p/48875",
        description: "Al Wadi Al Akhdar Foul Moudammas Can",
      },
    ],
  },
  {
    id: "P028",
    name: "Al Wadi Chickpeas 400 g",
    category: "Pantry and canned food",
    fixture: "Right aisle: pantry shelves",
    template: "food can",
    material: "metal cylinder, rolled rim, separate lid and printed wrap",
    variantNote:
      "Front/primary visual reference. Confirm real dimensions, barcode, and unpictured label surfaces before production.",
    assetStatus: "reference_only_no_3d_model_created",
    dimensionsM: null,
    barcode: null,
    photos: [
      {
        role: "primary",
        imageUrl: "https://cdn0.woolworths.media/content/wowproductimages/large/193536.jpg",
        sourcePage:
          "https://www.woolworths.com.au/shop/productdetails/193536/al-wadi-chickpeas-in-brine",
        description: "Al Wadi Chickpeas In Brine 400g",
      },
    ],
  },
  {
    id: "P029",
    name: "Al Wadi Red Kidney Beans 400 g",
    category: "Pantry and canned food",
    fixture: "Right aisle: pantry shelves",
    template: "food can",
    material: "metal cylinder, rolled rim, separate lid and printed wrap",
    variantNote:
      "Front/primary visual reference. Confirm real dimensions, barcode, and unpictured label surfaces before production.",
    assetStatus: "reference_only_no_3d_model_created",
    dimensionsM: null,
    barcode: null,
    photos: [
      {
        role: "primary",
        imageUrl:
          "https://cdn.mafrservices.com/sys-master-root/h43/h10/14082246279198/48888_main.jpg",
        sourcePage:
          "https://www.carrefourlebanon.com/maflbn/en/baked-beans/wak-red-kidney-beans-400g/p/48888",
        description: "Al Wadi Al Akhdar Red Kidney Beans Can",
      },
    ],
  },
  {
    id: "P030",
    name: "Al Wadi Tahina 454 g",
    category: "Pantry and canned food",
    fixture: "Right aisle: pantry shelves",
    template: "tahini jar or tub",
    material: "rigid container and screw/snap lid, confirm material",
    variantNote:
      "Front/primary visual reference. Confirm real dimensions, barcode, and unpictured label surfaces before production.",
    assetStatus: "reference_only_no_3d_model_created",
    dimensionsM: null,
    barcode: null,
    photos: [
      {
        role: "primary",
        imageUrl:
          "https://images-lunys-cdn.rshop.sk/prod-lightbox/products/f38a09fb27df99d8b71026b765da6421.jpg",
        sourcePage: "https://www.lunys.sk/pasta-sezamova-tahini-al-wadi-454g-p372694",
        description: "Al Wadi Tahina Sesame Paste",
      },
    ],
  },
  {
    id: "P031",
    name: "Cortas Pomegranate Molasses",
    category: "Pantry and canned food",
    fixture: "Right aisle: pantry shelves",
    template: "sauce bottle",
    material: "rigid bottle and cap, confirm glass/plastic",
    variantNote: "Example 500 ml bottle; final size is not yet selected.",
    assetStatus: "reference_only_no_3d_model_created",
    dimensionsM: null,
    barcode: null,
    photos: [
      {
        role: "primary",
        imageUrl:
          "https://bf1af2.akinoncloudcdn.com/products/2025/11/17/625123/8c6ac7f4-5db7-4c96-8ca5-13882aae893c_size3840_cropCenter.jpg",
        sourcePage:
          "https://gcc.luluhypermarket.com/en-ae/cortas-pomegranate-molasses-500-ml/p/128457/",
        description: "Cortas Pomegranate Molasses Bottle",
      },
    ],
  },
  {
    id: "P032",
    name: "Cortas Pickled Cucumbers",
    category: "Pantry and canned food",
    fixture: "Right aisle: pantry shelves",
    template: "pickle jar",
    material: "transparent jar, cap, visible generic pickle fill",
    variantNote: "Example 625 g jar; final size is not yet selected.",
    assetStatus: "reference_only_no_3d_model_created",
    dimensionsM: null,
    barcode: null,
    photos: [
      {
        role: "primary",
        imageUrl: "https://www.cortasfood.com/upload/3711website0.jpg",
        sourcePage: "https://www.cortasfood.com/entries/pickled-cucumbers/625-g",
        description: "Cortas Pickled Cucumbers",
      },
      {
        role: "alternate",
        imageUrl: "https://www.cortasfood.com/upload/e4c007d28ebf32c783c97e3b2adf63f4.jpg",
        sourcePage: "https://www.cortasfood.com/entries/pickled-cucumbers/625-g",
        description: "Pickled Lebanese Cucumbers",
      },
    ],
  },
  {
    id: "P033",
    name: "Cortas Apricot Jam",
    category: "Pantry and canned food",
    fixture: "Right aisle: pantry shelves",
    template: "jam jar",
    material: "transparent jar, cap, colored fill",
    variantNote: "Example 370 g jar; final size is not yet selected.",
    assetStatus: "reference_only_no_3d_model_created",
    dimensionsM: null,
    barcode: null,
    photos: [
      {
        role: "primary",
        imageUrl: "https://www.cortasfood.com/upload/2027website0.jpg",
        sourcePage: "https://www.cortasfood.com/entries/apricot-jam/370-g",
        description: "Cortas Apricot Jam",
      },
    ],
  },
  {
    id: "P034",
    name: "Boulos Extra Virgin Olive Oil 750 ml",
    category: "Pantry and canned food",
    fixture: "Right aisle: pantry shelves",
    template: "olive oil bottle",
    material: "tall glass bottle, cap and opaque/transparent label region",
    variantNote:
      "Front/primary visual reference. Confirm real dimensions, barcode, and unpictured label surfaces before production.",
    assetStatus: "reference_only_no_3d_model_created",
    dimensionsM: null,
    barcode: null,
    photos: [
      {
        role: "primary",
        imageUrl:
          "https://almoune.fr/3778-thickbox_default/huile-d-olive-vierge-extra-boulos-75cl.jpg",
        sourcePage:
          "https://almoune.fr/huiles-et-vinaigres/1167-huile-d-olive-vierge-extra-boulos-75cl.html",
        description: "Boulos Extra Virgin Olive Oil Bottle",
      },
    ],
  },
  {
    id: "P035",
    name: "Boulos Hot Chilli Paste 300 g",
    category: "Pantry and canned food",
    fixture: "Right aisle: pantry shelves",
    template: "paste jar",
    material: "rigid jar and cap, confirm actual package",
    variantNote:
      "Front/primary visual reference. Confirm real dimensions, barcode, and unpictured label surfaces before production.",
    assetStatus: "reference_only_no_3d_model_created",
    dimensionsM: null,
    barcode: null,
    photos: [
      {
        role: "primary",
        imageUrl:
          "https://d145dj1pf6foch.cloudfront.net/catalog/product/cache/985525750af30144eb836fa47dbe8f82/4/0/408031-v001-2.jpg",
        sourcePage: "https://www.spinneyslebanon.com/default/boulos-hot-chilli-paste-300g.html",
        description: "Boulos Hot Chilli Paste Jar",
      },
    ],
  },
  {
    id: "P036",
    name: "Abido Black Pepper 50 g",
    category: "Spices",
    fixture: "Right aisle: small spice shelf",
    template: "spice pack",
    material: "thin flexible sachet or small container, confirm exact reference",
    variantNote:
      "Front/primary visual reference. Confirm real dimensions, barcode, and unpictured label surfaces before production.",
    assetStatus: "reference_only_no_3d_model_created",
    dimensionsM: null,
    barcode: null,
    photos: [
      {
        role: "primary",
        imageUrl:
          "https://gourmediterranean.com/cdn/shop/files/Pimienta-Negra-Molida-Abido-50-gr_2000x.jpg?v=1713874092",
        sourcePage: "https://gourmediterranean.com/en/products/pimienta-negra-molida-abido-50-gr",
        description: "Abido Fine Ground Black Pepper",
      },
    ],
  },
  {
    id: "P037",
    name: "Abido Seven Mixed Spices 50 g",
    category: "Spices",
    fixture: "Right aisle: small spice shelf",
    template: "spice pack",
    material: "thin flexible sachet or small container, confirm exact reference",
    variantNote:
      "Front/primary visual reference. Confirm real dimensions, barcode, and unpictured label surfaces before production.",
    assetStatus: "reference_only_no_3d_model_created",
    dimensionsM: null,
    barcode: null,
    photos: [
      {
        role: "primary",
        imageUrl: "https://bakkali.app/cdn/shop/products/1549_grande.jpg?v=1684043777",
        sourcePage: "https://bakkali.app/products/abido-7mix-spices-50g",
        description: "Abido 7 Mixed Spices Packet",
      },
    ],
  },
  {
    id: "P038",
    name: "Abido Tawouk Red Spices 50 g",
    category: "Spices",
    fixture: "Right aisle: small spice shelf",
    template: "spice pack",
    material: "thin flexible sachet or small container, confirm exact reference",
    variantNote:
      "Front/primary visual reference. Confirm real dimensions, barcode, and unpictured label surfaces before production.",
    assetStatus: "reference_only_no_3d_model_created",
    dimensionsM: null,
    barcode: null,
    photos: [
      {
        role: "primary",
        imageUrl:
          "https://gourmediterranean.com/cdn/shop/files/Tawook-Red-Spices-Abido-50-gr_2000x.jpg?v=1713874206",
        sourcePage: "https://gourmediterranean.com/en/products/tawook-especias-abido-50-gr",
        description: "Abido Tawook Red Spices",
      },
    ],
  },
  {
    id: "P039",
    name: "Abido Rice Spices 50 g",
    category: "Spices",
    fixture: "Right aisle: small spice shelf",
    template: "spice pack",
    material: "thin flexible sachet or small container, confirm exact reference",
    variantNote:
      "Front/primary visual reference. Confirm real dimensions, barcode, and unpictured label surfaces before production.",
    assetStatus: "reference_only_no_3d_model_created",
    dimensionsM: null,
    barcode: null,
    photos: [
      {
        role: "primary",
        imageUrl:
          "https://gourmediterranean.com/cdn/shop/files/Arroz-Especias-Abido-50-gr_5000x.jpg?v=1713873418",
        sourcePage: "https://gourmediterranean.com/en/products/arroz-especias-abido-50-gr",
        description: "Abido Rice Spices Packet",
      },
    ],
  },
  {
    id: "P040",
    name: "Abido Fish Spices 50 g",
    category: "Spices",
    fixture: "Right aisle: small spice shelf",
    template: "spice pack",
    material: "thin flexible sachet or small container, confirm exact reference",
    variantNote:
      "Front/primary visual reference. Confirm real dimensions, barcode, and unpictured label surfaces before production.",
    assetStatus: "reference_only_no_3d_model_created",
    dimensionsM: null,
    barcode: null,
    photos: [
      {
        role: "primary",
        imageUrl: "https://abido.s3.eu-central-1.amazonaws.com/products/md_65537f00062f6.png",
        sourcePage: "https://www.abido.com/product-50-fish-spices",
        description: "Abido Fish Spices Packet",
      },
    ],
  },
  {
    id: "P041",
    name: "Gandour Tarboosh",
    category: "Snacks and sweets",
    fixture: "Right aisle: snack shelves",
    template: "sweet multipack or unit",
    material: "boxed pack or flexible foil/film as confirmed",
    variantNote: "Reference shows a multipack; select individual or multipack SKU later.",
    assetStatus: "reference_only_no_3d_model_created",
    dimensionsM: null,
    barcode: null,
    photos: [
      {
        role: "primary",
        imageUrl:
          "https://jiblyworld.com/cdn/shop/products/Copy_of_Tarboosh_-_Main.png?v=1668113223",
        sourcePage: "https://jiblyworld.com/products/gandour-tarboosh",
        description: "Gandour Tarboosh Original Snack Packaging",
      },
    ],
  },
  {
    id: "P042",
    name: "Gandour Lucky 555",
    category: "Snacks and sweets",
    fixture: "Right aisle: snack shelves",
    template: "wafer wrapper",
    material: "flexible film, crimped ends, rectangular filled volume",
    variantNote: "Original Lucky 555 packaging; select pack size later.",
    assetStatus: "reference_only_no_3d_model_created",
    dimensionsM: null,
    barcode: null,
    photos: [
      {
        role: "primary",
        imageUrl: "https://www.pi-lb.com/cdn/shop/files/34431_main.jpg?v=1747904138",
        sourcePage: "https://www.pi-lb.com/products/lucky-gandour-555",
        description: "Lucky 555 Biscuits Packaging",
      },
    ],
  },
  {
    id: "P043",
    name: "Gandour Unica",
    category: "Snacks and sweets",
    fixture: "Right aisle: snack shelves",
    template: "wafer wrapper",
    material: "flexible film, crimped ends, confirm unit/multipack",
    variantNote: "Reference shows a wafer pack; select individual or multipack SKU later.",
    assetStatus: "reference_only_no_3d_model_created",
    dimensionsM: null,
    barcode: null,
    photos: [
      {
        role: "primary",
        imageUrl:
          "https://d145dj1pf6foch.cloudfront.net/catalog/product/cache/b0e5fbc576f608e12ec804e8805cf972/3/4/349184-v001-1_1.jpg",
        sourcePage: "https://www.spinneyslebanon.com/default/brands/gandour",
        description: "Gandour Unica Original Chocolate Wafer Pack",
      },
    ],
  },
  {
    id: "P044",
    name: "Master Original Chips",
    category: "Snacks and sweets",
    fixture: "Right aisle: snack shelves",
    template: "chip bag",
    material: "inflated flexible laminate with sealed seams and wrinkles",
    variantNote: "Salted Master variant shown; select pack size later.",
    assetStatus: "reference_only_no_3d_model_created",
    dimensionsM: null,
    barcode: null,
    photos: [
      {
        role: "primary",
        imageUrl:
          "https://d145dj1pf6foch.cloudfront.net/catalog/product/cache/985525750af30144eb836fa47dbe8f82/1/3/138805-v001-1_1.jpg",
        sourcePage: "https://www.spinneyslebanon.com/default/master-chips-salted-34g.html",
        description: "Master Salt Chips Packaging",
      },
      {
        role: "alternate",
        imageUrl:
          "https://d145dj1pf6foch.cloudfront.net/catalog/product/cache/dc1b602c7afcdb464abcc2496ba75b94/1/3/138805-v001-2.jpg",
        sourcePage: "https://www.spinneyslebanon.com/master-chips-salted-34g.html",
        description: "Master Salt Chips Packaging",
      },
    ],
  },
  {
    id: "P045",
    name: "Sitos Tortilla Chips",
    category: "Snacks and sweets",
    fixture: "Right aisle: snack shelves",
    template: "chip bag",
    material: "inflated flexible laminate with sealed seams and wrinkles",
    variantNote: "Nacho-cheese 210 g variant shown.",
    assetStatus: "reference_only_no_3d_model_created",
    dimensionsM: null,
    barcode: null,
    photos: [
      {
        role: "primary",
        imageUrl:
          "https://cdn.mafrservices.com/pim-content/LBN/media/product/449877/1720690204/449877_main.jpg",
        sourcePage:
          "https://www.carrefourlebanon.com/maflbn/en/chips/master-sitos-kabir-nach-cheese-210g/p/449877",
        description: "Master Sitos Kabir Nacho Cheese Tortilla Chips",
      },
    ],
  },
  {
    id: "P046",
    name: "Castania Mixed Nuts 250 g",
    category: "Snacks and sweets",
    fixture: "Right aisle: snack shelves",
    template: "nuts package",
    material: "jar/can or sealed bag; confirm physical pack",
    variantNote: "Super Extra Nuts 250 g variant shown.",
    assetStatus: "reference_only_no_3d_model_created",
    dimensionsM: null,
    barcode: null,
    photos: [
      {
        role: "primary",
        imageUrl:
          "https://maxmartonline.com/images/thumbs/0013110_castania-super-extra-nuts-250g_510.jpeg",
        sourcePage: "https://maxmartonline.com/castania-super-extra-nuts-250g",
        description: "Castania Super Extra Nuts 250g",
      },
    ],
  },
  {
    id: "P047",
    name: "Castania Cashews Extra 75 g",
    category: "Snacks and sweets",
    fixture: "Right aisle: snack shelves",
    template: "nuts package",
    material: "small jar/can or sealed pouch, confirm exact pack size",
    variantNote:
      "Retailer lists 75 g but description/URL mention 100 g; verify exact package before modeling.",
    assetStatus: "reference_only_no_3d_model_created",
    dimensionsM: null,
    barcode: null,
    photos: [
      {
        role: "primary",
        imageUrl:
          "https://d145dj1pf6foch.cloudfront.net/catalog/product/cache/6e2b65635d989aca0c9c17976a13dc90/1/1/111832-v001-1_3.jpg",
        sourcePage: "https://www.spinneyslebanon.com/default/castania-cashew-extra-bag-100g.html",
        description: "Castania Cashew Extra",
      },
    ],
  },
  {
    id: "P048",
    name: "Bonjus Pineapple Pyramid 180 ml",
    category: "Drinks",
    fixture: "Right aisle: drinks shelves",
    template: "pyramid drink carton",
    material: "tetrahedral printed paperboard laminate, sealed edge",
    variantNote:
      "Front/primary visual reference. Confirm real dimensions, barcode, and unpictured label surfaces before production.",
    assetStatus: "reference_only_no_3d_model_created",
    dimensionsM: null,
    barcode: null,
    photos: [
      {
        role: "primary",
        imageUrl:
          "https://cdn.mafrservices.com/sys-master-root/h60/h53/13207281729566/113968_main.jpg?im=Resize%3D480",
        sourcePage:
          "https://www.carrefourlebanon.com/maflbn/en/concentrate-fruit-juice/bonjus-pineapple-180ml/p/113968",
        description: "Bonjus Pineapple Concentrate Juice Pouch",
      },
      {
        role: "alternate",
        imageUrl:
          "https://d1w7312wesee68.cloudfront.net/D3N5aYV23kTNt3nZsJ5A01ACahYhJFxI7xOso9ZAKsU/resize%3Afit%3A720%3A720/plain/s3%3A/toasttab/menu_service/restaurants/11168637-623d-43ee-862d-41b0f44edff1/MenuItem/f2415f0c-0a69-4a47-ae05-91e0a551376a.jpg",
        sourcePage:
          "https://order.toasttab.com/online/thyme-machine-cafe-nj-139-easton-avenue/item-bonjus_f64658b8-ab34-469a-a10e-17e46120cb15",
        description: "Bonjus Pineapple Juice Pouch",
      },
    ],
  },
  {
    id: "P049",
    name: "Maccaw Orange Juice 1 L",
    category: "Drinks",
    fixture: "Right aisle: drinks shelves",
    template: "large juice carton",
    material: "rectangular laminated paperboard, fold and cap if confirmed",
    variantNote:
      "Front/primary visual reference. Confirm real dimensions, barcode, and unpictured label surfaces before production.",
    assetStatus: "reference_only_no_3d_model_created",
    dimensionsM: null,
    barcode: null,
    photos: [
      {
        role: "primary",
        imageUrl:
          "https://d145dj1pf6foch.cloudfront.net/catalog/product/cache/dc1b602c7afcdb464abcc2496ba75b94/2/7/271779-v001-1_1.jpg",
        sourcePage: "https://www.spinneyslebanon.com/default/maccaw-orange-juice-carton-1l.html",
        description: "Maccaw 100% Orange Juice Carton",
      },
    ],
  },
  {
    id: "P050",
    name: "Tannourine Mineral Water 2 L",
    category: "Drinks",
    fixture: "Right aisle: drinks shelves",
    template: "water bottle",
    material: "clear molded bottle, ridges, cap and label band",
    variantNote: "Main photo is a 2 L bottle; alternate photo shows a multipack.",
    assetStatus: "reference_only_no_3d_model_created",
    dimensionsM: null,
    barcode: null,
    photos: [
      {
        role: "primary",
        imageUrl:
          "https://d145dj1pf6foch.cloudfront.net/catalog/product/cache/985525750af30144eb836fa47dbe8f82/1/3/135792-v001-1_1.jpg",
        sourcePage:
          "https://www.spinneyslebanon.com/default/tannourine-natural-spring-mineral-water-6-2l.html",
        description: "Tannourine Natural Spring Mineral Water Bottle",
      },
      {
        role: "alternate",
        imageUrl:
          "https://d145dj1pf6foch.cloudfront.net/catalog/product/cache/985525750af30144eb836fa47dbe8f82/1/3/135792-v001-2.jpg",
        sourcePage:
          "https://www.spinneyslebanon.com/default/tannourine-natural-spring-mineral-water-6-2l.html",
        description: "Tannourine Natural Spring Mineral Water Six-Pack",
      },
    ],
  },
];
