// How much of each ingredient a recipe needs, for 1 and for 3 people.
// The rules read the ENGLISH steps. For other languages, prepare-content.mjs
// runs them on the English recipe and stores any difference as meal.amounts.

// Recipes whose steps name an amount the rules below cannot work out.
const EXACT = {
  "Egg Rice Porridge (Congee-Lite)": { eggs: ["1 egg", "3 eggs"] },
  "Spanish Tortilla (Lazy)": { eggs: ["3 eggs", "9 eggs"] },
  "Veggie Frittata Pan": { eggs: ["3–4 eggs", "9–12 eggs"] },
  "PB Yogurt Swirl Bowl": { peanutbutter: ["1 tbsp", "3 tbsp"] },
  "Bean & Cheese Quesadilla": { beans: ["3–4 tbsp", "9–12 tbsp"] },
  "Quick Beef Tacos": {
    beef: ["250 g", "750 g"],
    tortillas: ["3 tortillas", "9 tortillas"],
  },
  "Peanut Ramen": { peanutbutter: ["1 tbsp", "3 tbsp"] },
  "Beef Noodle Stir-Fry": { beef: ["200 g", "600 g"] },
  "Tuna Noodles": { tuna: ["½ can", "1½ cans"] },
};

export function mealText(meal) {
  return [meal.name]
    .concat(meal.steps || [], meal.tip || "")
    .join(" ")
    .toLowerCase();
}

// Returns [amountFor1, amountFor3] for one ingredient in one meal.
export function amount(ing, meal, solo) {
  const exact = EXACT[meal.sourceName || meal.name]?.[ing];
  if (exact) return exact;
  var t = mealText(meal),
    name = meal.name.toLowerCase();
  switch (ing) {
    case "rice":
      if (
        /cooked rice|leftover/.test(t) &&
        !/^cook rice|cook rice \(/.test((meal.steps[0] || "").toLowerCase())
      )
        return ["1 mug cooked rice", "3 mugs cooked rice"];
      return [
        "½ mug dry rice + 1 mug water",
        "1½ mugs dry rice + 3 mugs water",
      ];
    case "pasta":
      return [
        "1 big handful (100 g / 3.5 oz)",
        "3 big handfuls (300 g / ⅔ of a 1 lb pack)",
      ];
    case "eggs":
      if (/\b1 egg\b|an egg\b|1 beaten egg/.test(t))
        return ["1 egg", "3 eggs"];
      return solo ? ["2 eggs", "6 eggs"] : ["2 eggs", "5–6 eggs"];
    case "bread":
      if (/crumb/.test(name)) return ["1 slice", "3 slices"];
      return ["2 slices", "6 slices"];
    case "tuna":
      return solo ? ["1 can", "3 cans"] : ["1 can", "2–3 cans"];
    case "chicken":
      return [
        "1 palm-size piece (~120 g / 4 oz)",
        "3 palm-size pieces (~350 g / 12 oz, about ½ a rotisserie chicken)",
      ];
    case "beef":
      return solo
        ? ["⅓ lb / 150 g", "1 lb pack / 450 g"]
        : ["¼ lb / 125 g", "1 lb pack / 450 g"];
    case "potatoes":
      if (/small potato/.test(t))
        return ["1 small potato (or 3–4 baby potatoes)", "3 small potatoes"];
      return solo
        ? ["1 large potato", "3 large potatoes"]
        : ["1 medium potato", "3 medium potatoes"];
    case "bacon":
      return solo
        ? ["4 strips", "12 strips (1 pack)"]
        : ["3 strips", "8–9 strips (about ½ pack)"];
    case "tomatoes":
      if (solo || /soup|chili/.test(name))
        return ["1 can (400 g / 14 oz)", "2–3 cans"];
      return ["½ can (200 g / 7 oz)", "1½ cans"];
    case "peanutbutter":
      if (/3 spoons/.test(t)) return ["3 tbsp", "9 tbsp"];
      return ["2 tbsp", "5–6 tbsp"];
    case "beans":
      if (/chili/.test(name)) return ["1 can", "2 cans"];
      return solo ? ["1 can", "2–3 cans"] : ["½ can", "2 cans"];
    case "tortillas":
      return ["1–2 tortillas", "5–6 tortillas"];
    case "noodles":
      return ["1 pack", "3 packs"];
    case "frozenveg":
      return solo
        ? ["2 big handfuls", "½ bag"]
        : ["1 big handful", "⅓ bag (3 big handfuls)"];
    case "onion":
      if (/soup/.test(name)) return ["1 onion", "3 onions"];
      return ["½ onion", "1½ onions"];
    case "garlic":
      return ["1 clove", "3 cloves"];
    case "cheese":
      if (/mac|grilled cheese|cheese sauce|cheesy mash/.test(name))
        return [
          "2 handfuls grated (~60 g / 2 oz)",
          "5 handfuls grated (~180 g / 6 oz)",
        ];
      return [
        "1 handful grated (~30 g / 1 oz)",
        "3 handfuls grated (~100 g / 3.5 oz)",
      ];
    case "milk":
      if (
        /splash|1 tablespoon/.test(t) &&
        !/soup|porridge|comfort bowl|milk toast/.test(name)
      )
        return ["a splash (2 tbsp)", "a big splash (⅓ mug / ~80 ml)"];
      return ["1 mug (~240 ml / 1 cup)", "3 mugs (~720 ml / 3 cups)"];
    case "yogurt":
      return [
        "3 big spoons (~150 g / 5 oz)",
        "1 small tub (~450 g / 1 lb)",
      ];
  }
  return null;
}
