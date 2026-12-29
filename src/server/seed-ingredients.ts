import type { AllergenTag, IngredientCategory } from "@/lib/types";

/**
 * Seed ingredient catalogue.
 *
 * Nutrition values are per 100 g edible portion, taken from public food
 * composition averages and rounded. They are seed/approximate data: every
 * record carries a source and verification status so the UI can label it.
 * `pieceGrams` lets the app convert "2 eggs" style quantities to grams.
 */
export interface SeedIngredient {
  slug: string;
  name: string;
  nameAr: string;
  aliases: string[];
  category: IngredientCategory;
  imageKey: string;
  allergens?: AllergenTag[];
  n?: [number, number, number, number, number?, number?, number?];
  pieceGrams?: number;
  tip?: string;
}

export const SEED_INGREDIENTS: SeedIngredient[] = [
  // Vegetables
  { slug: "tomato", name: "Tomato", nameAr: "بندورة", aliases: ["banadoura", "banadoora", "tomatoes"], category: "vegetable", imageKey: "tomato", n: [18, 0.9, 3.9, 0.2, 1.2, 2.6, 5], pieceGrams: 120, tip: "Keep out of the fridge for fuller flavour; use within a week." },
  { slug: "cucumber", name: "Cucumber", nameAr: "خيار", aliases: ["khiyar", "khiar"], category: "vegetable", imageKey: "cucumber", n: [15, 0.7, 3.6, 0.1, 0.5, 1.7, 2], pieceGrams: 150 },
  { slug: "onion", name: "Onion", nameAr: "بصل", aliases: ["basal", "basal abiad"], category: "vegetable", imageKey: "onion", n: [40, 1.1, 9.3, 0.1, 1.7, 4.2, 4], pieceGrams: 110 },
  { slug: "garlic", name: "Garlic", nameAr: "توم", aliases: ["toom", "toum habb"], category: "vegetable", imageKey: "garlic", n: [149, 6.4, 33, 0.5, 2.1, 1, 17], pieceGrams: 3 },
  { slug: "potato", name: "Potato", nameAr: "بطاطا", aliases: ["batata", "batataa"], category: "vegetable", imageKey: "potato", n: [77, 2, 17, 0.1, 2.2, 0.8, 6], pieceGrams: 170, tip: "Store dark and cool; green patches mean discard." },
  { slug: "carrot", name: "Carrot", nameAr: "جزر", aliases: ["jazar", "jizar"], category: "vegetable", imageKey: "carrot", n: [41, 0.9, 9.6, 0.2, 2.8, 4.7, 69], pieceGrams: 70 },
  { slug: "zucchini", name: "Zucchini", nameAr: "كوسا", aliases: ["kousa", "koosa", "courgette"], category: "vegetable", imageKey: "zucchini", n: [17, 1.2, 3.1, 0.3, 1, 2.5, 8], pieceGrams: 180 },
  { slug: "eggplant", name: "Eggplant", nameAr: "باذنجان", aliases: ["batenjen", "betingen", "aubergine"], category: "vegetable", imageKey: "eggplant", n: [25, 1, 6, 0.2, 3, 3.5, 2], pieceGrams: 250 },
  { slug: "green-beans", name: "Green beans", nameAr: "لوبية خضرا", aliases: ["loubieh", "lubieh", "string beans"], category: "vegetable", imageKey: "greens", n: [31, 1.8, 7, 0.2, 2.7, 3.3, 6] },
  { slug: "cabbage", name: "Cabbage", nameAr: "ملفوف", aliases: ["malfouf", "cabbage leaves"], category: "vegetable", imageKey: "greens", n: [25, 1.3, 5.8, 0.1, 2.5, 3.2, 18], pieceGrams: 900 },
  { slug: "lettuce", name: "Lettuce", nameAr: "خس", aliases: ["khass", "romaine"], category: "vegetable", imageKey: "lettuce", n: [15, 1.4, 2.9, 0.2, 1.3, 0.8, 28] },
  { slug: "parsley", name: "Parsley", nameAr: "بقدونس", aliases: ["baadones", "bقدونس", "flat parsley"], category: "vegetable", imageKey: "herb", n: [36, 3, 6.3, 0.8, 3.3, 0.9, 56], pieceGrams: 25 },
  { slug: "mint", name: "Mint", nameAr: "نعنع", aliases: ["naana", "na3na3", "nana"], category: "vegetable", imageKey: "herb", n: [70, 3.8, 14.9, 0.9, 8, 0, 31], pieceGrams: 5 },
  { slug: "cilantro", name: "Cilantro", nameAr: "كزبرة", aliases: ["kizbra", "coriander leaves"], category: "vegetable", imageKey: "herb", n: [23, 2.1, 3.7, 0.5, 2.8, 0.9, 46], pieceGrams: 20 },
  { slug: "bell-pepper", name: "Bell pepper", nameAr: "فليفلة", aliases: ["fleifle", "filfil", "sweet pepper"], category: "vegetable", imageKey: "pepper", n: [31, 1, 6, 0.3, 2.1, 4.2, 4], pieceGrams: 150 },
  { slug: "spinach", name: "Spinach", nameAr: "سبانخ", aliases: ["sbanikh", "spanekh"], category: "vegetable", imageKey: "greens", n: [23, 2.9, 3.6, 0.4, 2.2, 0.4, 79] },
  { slug: "cauliflower", name: "Cauliflower", nameAr: "قرنبيط", aliases: ["arnabeet", "qarnabeet"], category: "vegetable", imageKey: "cauliflower", n: [25, 1.9, 5, 0.3, 2, 1.9, 30], pieceGrams: 600 },
  { slug: "okra", name: "Okra", nameAr: "بامية", aliases: ["bamia", "bamya"], category: "vegetable", imageKey: "greens", n: [33, 1.9, 7.5, 0.2, 3.2, 1.5, 7] },
  { slug: "pumpkin", name: "Pumpkin", nameAr: "قرع", aliases: ["kar'a", "lakat", "squash"], category: "vegetable", imageKey: "pumpkin", n: [26, 1, 6.5, 0.1, 0.5, 2.8, 1] },

  // Fruit
  { slug: "lemon", name: "Lemon", nameAr: "ليمون", aliases: ["laymoun", "limon"], category: "fruit", imageKey: "citrus", n: [29, 1.1, 9.3, 0.3, 2.8, 2.5, 2], pieceGrams: 60 },
  { slug: "orange", name: "Orange", nameAr: "برتقال", aliases: ["burtu'al", "bortokal"], category: "fruit", imageKey: "citrus", n: [47, 0.9, 11.8, 0.1, 2.4, 9.4, 0], pieceGrams: 140 },
  { slug: "apple", name: "Apple", nameAr: "تفاح", aliases: ["tuffah", "toffah"], category: "fruit", imageKey: "apple", n: [52, 0.3, 13.8, 0.2, 2.4, 10.4, 1], pieceGrams: 180 },
  { slug: "banana", name: "Banana", nameAr: "موز", aliases: ["mawz", "mooz"], category: "fruit", imageKey: "banana", n: [89, 1.1, 22.8, 0.3, 2.6, 12.2, 1], pieceGrams: 120 },
  { slug: "grapes", name: "Grapes", nameAr: "عنب", aliases: ["inab", "3inab"], category: "fruit", imageKey: "grapes", n: [69, 0.7, 18, 0.2, 0.9, 15.5, 2] },
  { slug: "watermelon", name: "Watermelon", nameAr: "بطيخ", aliases: ["battikh", "bateekh"], category: "fruit", imageKey: "melon", n: [30, 0.6, 7.6, 0.2, 0.4, 6.2, 1] },
  { slug: "fig", name: "Fig", nameAr: "تين", aliases: ["teen", "tiin"], category: "fruit", imageKey: "fig", n: [74, 0.8, 19, 0.3, 2.9, 16, 1], pieceGrams: 60 },
  { slug: "dates", name: "Dates", nameAr: "تمر", aliases: ["tamr", "tamer", "medjool"], category: "fruit", imageKey: "dates", n: [282, 2.5, 75, 0.4, 8, 63, 2], pieceGrams: 8 },
  { slug: "pomegranate", name: "Pomegranate", nameAr: "رمان", aliases: ["rumman", "romman"], category: "fruit", imageKey: "pomegranate", n: [83, 1.7, 18.7, 1.2, 4, 13.7, 3], pieceGrams: 280 },
  { slug: "strawberry", name: "Strawberry", nameAr: "فراولة", aliases: ["farawla", "fraiz"], category: "fruit", imageKey: "berry", n: [32, 0.7, 7.7, 0.3, 2, 4.9, 1] },
  { slug: "avocado", name: "Avocado", nameAr: "أفوكادو", aliases: ["afocado"], category: "fruit", imageKey: "avocado", n: [160, 2, 8.5, 14.7, 6.7, 0.7, 7], pieceGrams: 200 },

  // Grains & starches
  { slug: "bulgur", name: "Bulgur", nameAr: "برغل", aliases: ["burghul", "bourghol", "bulghur"], category: "grain", imageKey: "grain", allergens: ["gluten"], n: [342, 12.3, 75.9, 1.3, 12.5, 0.4, 17] },
  { slug: "rice", name: "Rice", nameAr: "أرز", aliases: ["riz", "rez", "basmati"], category: "grain", imageKey: "rice", n: [360, 6.6, 79, 0.6, 1.3, 0.1, 5] },
  { slug: "pasta", name: "Pasta", nameAr: "معكرونة", aliases: ["makarona", "macaroni", "penne"], category: "grain", imageKey: "pasta", allergens: ["gluten"], n: [371, 13, 75, 1.5, 3.2, 2.7, 6] },
  { slug: "pita-bread", name: "Pita bread", nameAr: "خبز عربي", aliases: ["khubz", "khobz", "arabic bread"], category: "grain", imageKey: "bread", allergens: ["gluten"], n: [275, 9.1, 55.7, 1.2, 2.2, 1.6, 536], pieceGrams: 90 },
  { slug: "flour", name: "Flour", nameAr: "طحين", aliases: ["taheen", "tahin abiad"], category: "grain", imageKey: "flour", allergens: ["gluten"], n: [364, 10.3, 76.3, 1, 2.7, 0.3, 2] },
  { slug: "oats", name: "Oats", nameAr: "شوفان", aliases: ["shofan", "oatmeal"], category: "grain", imageKey: "oats", allergens: ["gluten"], n: [389, 16.9, 66.3, 6.9, 10.6, 0, 2] },
  { slug: "vermicelli", name: "Vermicelli", nameAr: "شعيرية", aliases: ["sha'riyeh", "sha3riyeh"], category: "grain", imageKey: "pasta", allergens: ["gluten"], n: [371, 13, 75, 1.5, 3.2, 2.7, 6] },
  { slug: "couscous", name: "Couscous", nameAr: "كسكس", aliases: ["kuskus", "moghrabieh"], category: "grain", imageKey: "grain", allergens: ["gluten"], n: [376, 12.8, 77.4, 0.6, 5, 0.2, 10] },
  { slug: "freekeh", name: "Freekeh", nameAr: "فريكة", aliases: ["frikeh", "farik"], category: "grain", imageKey: "grain", allergens: ["gluten"], n: [344, 12, 71, 2, 12, 1, 5] },
  { slug: "kaak", name: "Ka'ak bread ring", nameAr: "كعك", aliases: ["kaak", "kaak abiad"], category: "bakery", imageKey: "bread", allergens: ["gluten", "sesame"], n: [350, 10, 60, 8, 2, 5, 400], pieceGrams: 70 },

  // Legumes
  { slug: "lentils", name: "Lentils", nameAr: "عدس", aliases: ["adas", "3adas", "red lentils"], category: "legume", imageKey: "legumes", n: [352, 24.6, 63.4, 1.1, 10.7, 2, 6] },
  { slug: "chickpeas", name: "Chickpeas", nameAr: "حمص", aliases: ["hummus habb", "hommos", "garbanzo beans"], category: "legume", imageKey: "chickpeas", n: [364, 19.3, 61, 6, 17.4, 10.7, 24] },
  { slug: "fava-beans", name: "Fava beans", nameAr: "فول", aliases: ["foul", "ful", "broad beans"], category: "legume", imageKey: "beans", n: [341, 26, 58, 1.5, 25, 5.7, 13] },
  { slug: "white-beans", name: "White beans", nameAr: "فاصوليا بيضاء", aliases: ["fasolia", "fasouliya"], category: "legume", imageKey: "beans", n: [333, 23.4, 60, 0.9, 24.9, 3.4, 16] },

  // Dairy
  { slug: "labneh", name: "Labneh", nameAr: "لبنة", aliases: ["labne", "labna", "strained yogurt"], category: "dairy", imageKey: "yogurt", allergens: ["dairy"], n: [140, 8, 5, 10, 0, 4, 350], tip: "Keep refrigerated and use within a week of opening." },
  { slug: "yogurt", name: "Yogurt", nameAr: "لبن", aliases: ["laban", "laban zabadi", "plain yogurt"], category: "dairy", imageKey: "yogurt", allergens: ["dairy"], n: [61, 3.5, 4.7, 3.3, 0, 4.7, 46] },
  { slug: "milk", name: "Milk", nameAr: "حليب", aliases: ["haleeb", "halib"], category: "dairy", imageKey: "milk", allergens: ["dairy"], n: [61, 3.2, 4.8, 3.3, 0, 5, 43] },
  { slug: "halloumi", name: "Halloumi", nameAr: "حلوم", aliases: ["halloum", "hellim"], category: "dairy", imageKey: "cheese", allergens: ["dairy"], n: [330, 22, 2, 26, 0, 1, 1100], pieceGrams: 60 },
  { slug: "akkawi", name: "Akkawi cheese", nameAr: "جبنة عكاوي", aliases: ["jibneh akkawi", "akkawi"], category: "dairy", imageKey: "cheese", allergens: ["dairy"], n: [300, 20, 3, 24, 0, 1, 900], pieceGrams: 40 },
  { slug: "kashkaval", name: "Kashkaval", nameAr: "قشقوان", aliases: ["kashkawan", "qashqawan"], category: "dairy", imageKey: "cheese", allergens: ["dairy"], n: [350, 24, 2, 28, 0, 1, 800], pieceGrams: 40 },
  { slug: "butter", name: "Butter", nameAr: "زبدة", aliases: ["zebde", "zubda"], category: "dairy", imageKey: "butter", allergens: ["dairy"], n: [717, 0.9, 0.1, 81, 0, 0.1, 11] },
  { slug: "ghee", name: "Ghee", nameAr: "سمنة", aliases: ["samneh", "samna"], category: "dairy", imageKey: "butter", allergens: ["dairy"], n: [876, 0, 0, 99.5, 0, 0, 2] },
  { slug: "ashta", name: "Ashta (clotted cream)", nameAr: "قشطة", aliases: ["qashta", "ishta"], category: "dairy", imageKey: "cream", allergens: ["dairy"], n: [210, 3, 20, 13, 0, 18, 60] },

  // Eggs
  { slug: "egg", name: "Egg", nameAr: "بيض", aliases: ["bayd", "beid"], category: "egg", imageKey: "egg", allergens: ["egg"], n: [143, 12.6, 0.7, 9.5, 0, 0.4, 142], pieceGrams: 50 },

  // Meat, poultry, fish
  { slug: "beef", name: "Beef", nameAr: "لحم بقري", aliases: ["lahme", "lahm baqari", "beef cubes"], category: "meat", imageKey: "meat", n: [250, 26, 0, 15, 0, 0, 72] },
  { slug: "lamb", name: "Lamb", nameAr: "لحم غنم", aliases: ["kharouf", "lahm ghanam", "mutton"], category: "meat", imageKey: "meat", n: [294, 25, 0, 21, 0, 0, 72] },
  { slug: "chicken", name: "Chicken", nameAr: "دجاج", aliases: ["djej", "jaj", "chicken thighs"], category: "poultry", imageKey: "chicken", n: [215, 18.6, 0, 15, 0, 0, 70] },
  { slug: "chicken-breast", name: "Chicken breast", nameAr: "صدر دجاج", aliases: ["sadr djej", "chicken fillet"], category: "poultry", imageKey: "chicken", n: [165, 31, 0, 3.6, 0, 0, 74] },
  { slug: "sea-bass", name: "Sea bass", nameAr: "سمك قرس", aliases: ["samak", "loup de mer", "qurs"], category: "fish", imageKey: "fish", allergens: ["fish"], n: [97, 18.4, 0, 2, 0, 0, 68] },
  { slug: "sardine", name: "Sardines", nameAr: "سمك سردين", aliases: ["sardine", "sardin"], category: "fish", imageKey: "fish", allergens: ["fish"], n: [208, 24.6, 0, 11.5, 0, 0, 505] },
  { slug: "shrimp", name: "Shrimp", nameAr: "روبيان", aliases: ["rubyan", "prawns"], category: "fish", imageKey: "shrimp", allergens: ["shellfish"], n: [99, 24, 0.2, 0.3, 0, 0, 111] },
  { slug: "tuna", name: "Tuna (canned)", nameAr: "تونة", aliases: ["tuna", "tunna"], category: "fish", imageKey: "fish", allergens: ["fish"], n: [116, 25.5, 0, 0.8, 0, 0, 247] },

  // Oils, condiments, spreads
  { slug: "olive-oil", name: "Olive oil", nameAr: "زيت زيتون", aliases: ["zeit zaytoun", "zayt zaytoun"], category: "oil-condiment", imageKey: "oil", n: [884, 0, 0, 100, 0, 0, 2] },
  { slug: "tahini", name: "Tahini", nameAr: "طحينة", aliases: ["tahina", "tahineh", "sesame paste"], category: "oil-condiment", imageKey: "tahini", allergens: ["sesame"], n: [595, 17, 21, 54, 9, 0.5, 115] },
  { slug: "tomato-paste", name: "Tomato paste", nameAr: "رب بندورة", aliases: ["rubb banadoura", "concentrate"], category: "oil-condiment", imageKey: "paste", n: [82, 4.3, 18.9, 0.5, 4.1, 12.2, 59] },
  { slug: "pomegranate-molasses", name: "Pomegranate molasses", nameAr: "دبس رمان", aliases: ["dibs rumman", "debs remen"], category: "oil-condiment", imageKey: "jar", n: [300, 0.5, 74, 0.1, 0, 55, 20] },
  { slug: "vinegar", name: "Vinegar", nameAr: "خل", aliases: ["khall", "apple cider vinegar"], category: "oil-condiment", imageKey: "jar", n: [21, 0, 0.9, 0, 0, 0.4, 5] },
  { slug: "honey", name: "Honey", nameAr: "عسل", aliases: ["asal", "3asal"], category: "oil-condiment", imageKey: "honey", n: [304, 0.3, 82, 0, 0.2, 82, 4] },
  { slug: "sugar", name: "Sugar", nameAr: "سكر", aliases: ["sukkar", "sukar"], category: "oil-condiment", imageKey: "sugar", n: [387, 0, 100, 0, 0, 100, 1] },
  { slug: "rose-water", name: "Rose water", nameAr: "ماء ورد", aliases: ["ma' ward", "maward"], category: "oil-condiment", imageKey: "jar", n: [0, 0, 0, 0, 0, 0, 0] },
  { slug: "orange-blossom-water", name: "Orange blossom water", nameAr: "ماء زهر", aliases: ["ma' zahr", "mazahr"], category: "oil-condiment", imageKey: "jar", n: [0, 0, 0, 0, 0, 0, 0] },
  { slug: "yeast", name: "Yeast", nameAr: "خميرة", aliases: ["khamira", "instant yeast"], category: "oil-condiment", imageKey: "jar", n: [325, 40, 40, 7, 26, 0, 51] },
  { slug: "baking-powder", name: "Baking powder", nameAr: "بيكنغ باودر", aliases: ["baking soda"], category: "oil-condiment", imageKey: "jar", n: [53, 0, 27, 0, 0, 0, 10600] },

  // Herbs & spices
  { slug: "salt", name: "Salt", nameAr: "ملح", aliases: ["melh", "malh"], category: "herb-spice", imageKey: "salt", n: [0, 0, 0, 0, 0, 0, 38758] },
  { slug: "black-pepper", name: "Black pepper", nameAr: "فلفل أسود", aliases: ["filfil aswad", "pepper"], category: "herb-spice", imageKey: "spice", n: [251, 10.4, 64, 3.3, 25, 0.6, 20] },
  { slug: "cumin", name: "Cumin", nameAr: "كمون", aliases: ["kamoun", "kammoun"], category: "herb-spice", imageKey: "spice", n: [375, 17.8, 44, 22, 10.5, 2.3, 168] },
  { slug: "cinnamon", name: "Cinnamon", nameAr: "قرفة", aliases: ["qirfe", "darsin"], category: "herb-spice", imageKey: "spice", n: [247, 4, 81, 1.2, 53, 2.2, 10] },
  { slug: "seven-spice", name: "Seven spice", nameAr: "سبع بهارات", aliases: ["sabaa baharat", "baharat"], category: "herb-spice", imageKey: "spice", n: [300, 10, 60, 8, 20, 3, 40] },
  { slug: "sumac", name: "Sumac", nameAr: "سماق", aliases: ["summaq", "sommak"], category: "herb-spice", imageKey: "spice", n: [200, 5, 40, 8, 20, 5, 30] },
  { slug: "zaatar", name: "Za'atar blend", nameAr: "زعتر", aliases: ["zaatar", "za'atar", "zatar"], category: "herb-spice", imageKey: "zaatar", allergens: ["sesame"], n: [300, 9, 45, 12, 20, 2, 60] },
  { slug: "paprika", name: "Paprika", nameAr: "بابريكا", aliases: ["flayfle hamra", "sweet paprika"], category: "herb-spice", imageKey: "spice", n: [282, 14, 54, 13, 35, 10, 68] },
  { slug: "chili-flakes", name: "Chili flakes", nameAr: "شطة", aliases: ["shatta", "chilli"], category: "herb-spice", imageKey: "spice", n: [318, 12, 57, 17, 27, 10, 30] },

  // Nuts & seeds
  { slug: "pine-nuts", name: "Pine nuts", nameAr: "صنوبر", aliases: ["snoubar", "snoobar"], category: "nuts-seeds", imageKey: "nuts", allergens: ["nuts"], n: [673, 13.7, 13, 68, 3.7, 3.6, 2] },
  { slug: "walnuts", name: "Walnuts", nameAr: "جوز", aliases: ["jawz", "goz"], category: "nuts-seeds", imageKey: "nuts", allergens: ["nuts"], n: [654, 15, 14, 65, 6.7, 2.6, 2] },
  { slug: "almonds", name: "Almonds", nameAr: "لوز", aliases: ["lawz", "loz"], category: "nuts-seeds", imageKey: "nuts", allergens: ["nuts"], n: [579, 21, 22, 50, 12.5, 4.4, 1] },
  { slug: "sesame", name: "Sesame", nameAr: "سمسم", aliases: ["simsim", "sesame seeds"], category: "nuts-seeds", imageKey: "sesame", allergens: ["sesame"], n: [573, 17, 23, 50, 11.8, 0.3, 11] },

  // Drinks
  { slug: "coffee", name: "Coffee", nameAr: "قهوة", aliases: ["ahwe", "qahwa", "espresso"], category: "beverage", imageKey: "coffee", n: [2, 0.1, 0, 0, 0, 0, 2] },
  { slug: "tea", name: "Tea", nameAr: "شاي", aliases: ["shay", "chai"], category: "beverage", imageKey: "tea", n: [1, 0, 0.2, 0, 0, 0, 3] },
  { slug: "orange-juice", name: "Orange juice", nameAr: "عصير برتقال", aliases: ["aseer burtu'al", "fresh orange juice"], category: "beverage", imageKey: "juice", n: [45, 0.7, 10.4, 0.2, 0.2, 8.4, 1] },
  { slug: "jallab", name: "Jallab", nameAr: "جلب", aliases: ["jallab drink", "jelab"], category: "beverage", imageKey: "juice", n: [65, 0, 16, 0, 0, 15, 10] },
  { slug: "ayran", name: "Ayran", nameAr: "عيران", aliases: ["ayran", "laban drink"], category: "beverage", imageKey: "yogurt", allergens: ["dairy"], n: [40, 1.7, 3, 2, 0, 3, 200] },
  { slug: "lemonade", name: "Lemonade", nameAr: "ليموناضة", aliases: ["limonada", "laymounada"], category: "beverage", imageKey: "juice", n: [40, 0.1, 10, 0, 0.1, 9, 2] },

  // Sweets / baking extras
  { slug: "dark-chocolate", name: "Dark chocolate", nameAr: "شوكولا", aliases: ["chocolate", "shokola"], category: "sweet", imageKey: "sweet", allergens: ["dairy", "soy"], n: [546, 4.9, 61, 31, 3.4, 52, 24] },
  { slug: "semolina", name: "Semolina", nameAr: "سميد", aliases: ["smeed", "durum semolina"], category: "grain", imageKey: "flour", allergens: ["gluten"], n: [360, 12.7, 72.8, 1.1, 3.9, 0.3, 1] },
  { slug: "phyllo-pastry", name: "Phyllo pastry", nameAr: "عجينة بقلاوة", aliases: ["baklava dough", "fillo"], category: "grain", imageKey: "flour", allergens: ["gluten"], n: [300, 7, 55, 6, 2, 1, 300] },
];
