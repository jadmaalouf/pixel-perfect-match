import type {
  AssistantReply,
  CookMatch,
  Dish,
  DishWithSafety,
  PantryItem,
  PlannedMeal,
  Profile,
  Restriction,
} from "@/lib/types";
import { SLOT_LABELS } from "@/lib/types";

interface AssistantContext {
  message: string;
  profile: Profile;
  restrictions: Restriction[];
  pantry: PantryItem[];
  dishes: Dish[];
  cookMatches: CookMatch[];
  plan: PlannedMeal[];
  dishBySlug: (slug: string) => Dish | undefined;
}

const SAFETY_NOTE =
  "I work from the Caloryn catalogue and your saved restrictions. Ingredient lists can change between brands and kitchens — always check the label for allergies.";

function normalize(value: string): string {
  return value
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[^a-z0-9\u0600-\u06FF ]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function findDish(message: string, dishes: Dish[]): Dish | undefined {
  const text = normalize(message);
  const candidates = dishes
    .map((dish) => {
      const names = [dish.name, ...dish.aliases].map(normalize);
      const hit = names.find((name) => name.length > 3 && text.includes(name));
      return hit ? { dish, length: hit.length } : null;
    })
    .filter((item): item is { dish: Dish; length: number } => item !== null)
    .sort((a, b) => b.length - a.length);
  return candidates[0]?.dish;
}

function substitutionFor(ingredient: string, dishes: Dish[]): string[] {
  const text = normalize(ingredient);
  const alternatives = new Set<string>();
  for (const dish of dishes) {
    for (const sub of dish.substitutions) {
      if (normalize(sub.ingredient).includes(text) || text.includes(normalize(sub.ingredient))) {
        sub.alternatives.forEach((alt) => alternatives.add(alt));
      }
    }
  }
  const common: Record<string, string[]> = {
    labneh: ["Greek yogurt strained overnight", "thick plain yogurt with a pinch of salt"],
    yogurt: ["labneh thinned with a little milk", "plant-based yogurt if dairy is not an issue"],
    butter: ["olive oil for savoury dishes", "ghee"],
    tahini: [
      "unsweetened peanut butter only if nuts are safe for you",
      "sunflower seed paste for a nut-free option",
    ],
    parsley: ["cilantro", "a mix of mint and parsley"],
    lemon: ["sumac in dressings", "a splash of vinegar"],
    rice: ["bulgur for a quicker cook", "couscous"],
    bulgur: ["fine rice", "quinoa"],
    "pine nuts": ["walnuts", "almonds"],
    akkawi: ["halloumi soaked to reduce salt", "kashkaval"],
    milk: ["water plus a spoon of yogurt in baking", "any plant milk you tolerate"],
  };
  for (const [key, values] of Object.entries(common)) {
    if (text.includes(key)) values.forEach((value) => alternatives.add(value));
  }
  return [...alternatives].slice(0, 4);
}

function dishList(dishes: DishWithSafety[]): string {
  return dishes
    .map((dish) => `• ${dish.name} — ${dish.prepMinutes + dish.cookMinutes} min`)
    .join("\n");
}

export function answerAssistant(ctx: AssistantContext): AssistantReply {
  const text = normalize(ctx.message);
  const safe = (dish: Dish): DishWithSafety => ({
    ...dish,
    safety: {
      safe: !dish.allergens.some((tag) =>
        ctx.restrictions
          .filter((r) => r.kind !== "avoid")
          .some((r) => normalize(r.label).includes(tag)),
      ),
      matchedAllergens: [],
      unknown: false,
      warnings: [],
    },
  });
  const safety = ctx.restrictions.length
    ? [
        `Saved restrictions: ${ctx.restrictions.map((r) => `${r.label} (${r.kind})`).join(", ")}.`,
        SAFETY_NOTE,
      ]
    : [SAFETY_NOTE];
  const chips = [
    "What can I cook with what I have?",
    "Suggest a different lunch",
    "What can I use instead of labneh?",
    "Which ingredients should I buy this week?",
  ];

  /* cook with pantry */
  if (/cook|make|have|pantry|fridge|kitchen|استعمل|اطبخ/.test(text)) {
    const top = ctx.cookMatches.slice(0, 3);
    if (!top.length) {
      return {
        reply:
          "I could not find a recipe that matches your kitchen yet. Add a few ingredients in Kitchen — even oil, onions and lentils unlock several dishes.",
        chips: [
          "How do I add pantry items?",
          "Suggest a quick breakfast",
          "What should I buy first?",
        ],
        sources: ["Caloryn recipe catalogue", "Your pantry"],
        safety,
        dishes: [],
      };
    }
    return {
      reply: `With what you have right now, these are the closest matches:\n\n${top
        .map(
          (match) =>
            `• ${match.dish.name} — ${match.matchPercent}% of the ingredients are in your kitchen${
              match.missing.length
                ? ` (missing: ${match.missing.map((m) => m.name).join(", ")})`
                : " — nothing missing"
            }`,
        )
        .join("\n")}\n\nI skip anything that conflicts with your saved allergies.`,
      chips: [
        "Add the missing items to my shopping list",
        "Show me something faster",
        "Suggest a vegetarian option",
      ],
      sources: ["Caloryn recipe catalogue", "Your pantry"],
      safety,
      dishes: top.map((match) => match.dish),
    };
  }

  /* substitution */
  if (/instead of|substitute|replace|alternative|بديل/.test(text)) {
    const about = ctx.message
      .replace(/.*(instead of|substitute for|substitute|replace|alternative to|بديل)/i, " ")
      .replace(/[?.!,،]+$/g, "")
      .trim();
    const alternatives = substitutionFor(about, ctx.dishes);
    if (alternatives.length) {
      return {
        reply: `Practical swaps for ${about || "that ingredient"}:\n\n${alternatives
          .map((alt) => `• ${alt}`)
          .join(
            "\n",
          )}\n\nKeep the same quantity unless the texture changes, then adjust gradually.`,
        chips: ["What can I cook with what I have?", "Suggest a different dinner"],
        sources: ["Caloryn recipe substitutions"],
        safety,
        dishes: [],
      };
    }
    return {
      reply:
        "I do not have a recorded substitution for that ingredient yet. Tell me the dish you are making and I can suggest a swap that keeps the recipe balanced.",
      chips: ["What can I use instead of butter?", "What can I use instead of tahini?"],
      sources: ["Caloryn recipe catalogue"],
      safety,
      dishes: [],
    };
  }

  /* recipe steps */
  if (/how (do|can) i (make|cook|prepare)|recipe for|طريقة/.test(text)) {
    const dish = findDish(ctx.message, ctx.dishes);
    if (dish) {
      return {
        reply: `${dish.name} (${dish.prepMinutes + dish.cookMinutes} min, serves ${dish.servings}):\n\n${dish.steps
          .map((step) => `${step.n}. ${step.text}`)
          .join("\n")}\n\nFull ingredient quantities are on the recipe page.`,
        chips: [`Add ${dish.name} to my meal plan`, "Open the recipe"],
        sources: ["Caloryn recipe catalogue"],
        safety: [
          ...(dish.allergens.length ? [`This recipe contains: ${dish.allergens.join(", ")}.`] : []),
          ...safety,
        ],
        dishes: [safe(dish)],
      };
    }
  }

  /* shopping */
  if (/buy|shopping|grocery|list|اشتري/.test(text)) {
    const missing = new Map<string, number>();
    for (const meal of ctx.plan) {
      for (const item of meal.missing) missing.set(item.name, (missing.get(item.name) ?? 0) + 1);
    }
    if (!missing.size) {
      return {
        reply:
          "Your next few planned meals need nothing extra from the shop. If you plan more days, I will list what is missing.",
        chips: ["Plan the next week", "What can I cook with what I have?"],
        sources: ["Your meal plan", "Your pantry"],
        safety,
        dishes: [],
      };
    }
    return {
      reply: `For the next few planned meals you are missing:\n\n${[...missing.entries()]
        .slice(0, 10)
        .map(([name, count]) => `• ${name}${count > 1 ? ` (used in ${count} meals)` : ""}`)
        .join("\n")}\n\nI only add them to a list when you confirm.`,
      chips: ["Add these to my shopping list", "Show the meal plan"],
      sources: ["Your meal plan", "Your pantry"],
      safety,
      dishes: [],
    };
  }

  /* suggest a meal */
  if (/suggest|idea|different|something|breakfast|lunch|dinner|snack|suggest|اقترح/.test(text)) {
    const slot = /breakfast|فطور/.test(text)
      ? "breakfast"
      : /dinner|عشاء/.test(text)
        ? "dinner"
        : /snack|وجبة خفيفة/.test(text)
          ? "snack"
          : "lunch";
    const blocked = new Set(
      ctx.dishes
        .filter((dish) =>
          dish.allergens.some((tag) =>
            ctx.restrictions
              .filter((r) => r.kind !== "avoid")
              .some((r) => normalize(r.label).includes(tag)),
          ),
        )
        .map((dish) => dish.id),
    );
    const options = ctx.dishes
      .filter((dish) => dish.mealTypes.includes(slot) && !blocked.has(dish.id))
      .sort((a, b) => {
        const aLocal = ctx.profile.cuisines.includes(a.cuisine) ? 1 : 0;
        const bLocal = ctx.profile.cuisines.includes(b.cuisine) ? 1 : 0;
        return bLocal - aLocal || a.prepMinutes + a.cookMinutes - (b.prepMinutes + b.cookMinutes);
      })
      .slice(0, 3)
      .map(safe);

    if (!options.length) {
      return {
        reply:
          "I do not have a safe option for that meal with your current restrictions. Try adding a cuisine you enjoy in your profile.",
        chips: ["Update my preferences", "What can I cook with what I have?"],
        sources: ["Caloryn recipe catalogue"],
        safety,
        dishes: [],
      };
    }
    return {
      reply: `For ${SLOT_LABELS[slot].toLowerCase()}, these fit your preferences and restrictions:\n\n${dishList(
        options,
      )}\n\nNothing here contains a recorded allergen from your profile.`,
      chips: [`Add ${options[0]?.name ?? "that"} to my plan`, "Show a vegetarian option"],
      sources: ["Caloryn recipe catalogue", "Your preferences"],
      safety,
      dishes: options,
    };
  }

  /* nutrition label explanation */
  if (/label|nutrition|calorie|protein|carb|fat|ملصق|تغذية/.test(text)) {
    return {
      reply:
        "Reading a label, in order:\n\n• Serving size first — every number below applies to it.\n• Energy is usually in kcal per serving; compare per 100 g between products.\n• Protein, carbohydrate and fat tell you the balance, not a score.\n• Ingredients are listed by weight, largest first.\n• Allergens are declared separately, and 'may contain' covers shared production lines.\n\nCaloryn stores label values as label data, separate from estimates made from ingredients.",
      chips: ["Scan a nutrition label", "Explain the numbers on a product"],
      sources: ["Caloryn nutrition guidance"],
      safety,
      dishes: [],
    };
  }

  /* allergies */
  if (/allerg|intoler|celiac|gluten|lactose|حساسية/.test(text)) {
    return {
      reply: ctx.restrictions.length
        ? `Your saved restrictions are applied everywhere in Caloryn: recipe suggestions, the planner, scan results and this chat. Currently: ${ctx.restrictions
            .map((r) => `${r.label} (${r.kind})`)
            .join(
              ", ",
            )}.\n\nWhen an ingredient list is unknown, I treat the dish as unsafe rather than guessing.`
        : "You have no saved allergies yet. Add them in Profile → Allergies and intolerances so recipes and suggestions can respect them. Unknown ingredient information is never treated as safe.",
      chips: ["Add an allergy", "Which recipes are safe for me?"],
      sources: ["Your restrictions", "Caloryn safety rules"],
      safety,
      dishes: [],
    };
  }

  /* greeting / fallback */
  return {
    reply:
      "I can help you cook from your kitchen, plan meals around your preferences, explain labels and suggest ingredient swaps. I answer from the Caloryn catalogue and your own data — no external AI service is connected on this deployment, so I will say plainly when something is not known.",
    chips,
    sources: ["Caloryn recipe catalogue", "Your preferences and pantry"],
    safety,
    dishes: [],
  };
}

export type { AssistantContext };
export type { PantryItem, Profile, Restriction };
