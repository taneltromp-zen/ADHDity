import i18n from "../i18n/index.js";
const KEY = "adhdity_support_v1";
const EXTRA_NO_HEAT = [
  "Tuna with Lemon & Crackers",
  "Honey Crunch Yogurt Bowl",
  "2-Minute Tuna Sandwich",
  "Quick Tuna Onion Mix (3 min)",
  "2-Minute Tuna Bean Bowl",
  "3-Minute Yogurt Onion Raita",
  "3-Minute Garlic Yogurt Dip",
  "Peanut Butter Shake",
  "Savory Olive Oil Yogurt Bowl",
  "Tuna Mayo Sandwich",
  "Two-Snack Protein Plate (Tuna + PB)",
  "Cheese & PB Snack Plate",
  "2-Minute Tuna Yogurt Bowl",
];
let NO_HEAT_MEALS = new Set(EXTRA_NO_HEAT);

/** Merge no-heat flags from recipe details after that JSON loads. */
export function rememberRecipeDetails(details) {
  NO_HEAT_MEALS = new Set([
    ...Object.entries(details || {})
      .filter(([, entry]) => entry.noHeat)
      .map(([name]) => name),
    ...EXTRA_NO_HEAT,
  ]);
}
export function getSupportPreferences() {
  try {
    const p = JSON.parse(localStorage.getItem(KEY) || "{}");
    return {
      effort: ["any", "quick", "noheat"].includes(p?.effort) ? p.effort : "any",
      lessWashing: p?.lessWashing === true,
      familiar: p?.familiar === true,
      lessMotion: p?.lessMotion === true,
    };
  } catch {
    return {
      effort: "any",
      lessWashing: false,
      familiar: false,
      lessMotion: false,
    };
  }
}
export function saveSupportPreferences(p) {
  try {
    localStorage.setItem(KEY, JSON.stringify(p));
  } catch {
    /* Private browsing can disable storage. */
  }
  document.documentElement.dataset.lessMotion = String(p.lessMotion);
  window.dispatchEvent(new Event("adhdity-support-change"));
}
export function cleanupCount(value) {
  const s = String(value || "");
  if (/^0\b/.test(s)) return 0;
  const numbers = s.match(/\d+/g);
  return numbers ? numbers.reduce((n, v) => n + Number(v), 0) : Infinity;
}
export function matchesSupport(meal, p) {
  const time = String(meal.time || "").match(
    /^(\d+)(?:\s*[–-]\s*(\d+))?\s*min/i,
  );
  if (p.effort === "quick" && (!time || Number(time[2] || time[1]) > 10))
    return false;
  if (p.effort === "noheat" && !NO_HEAT_MEALS.has(meal.sourceName || meal.name)) return false;
  return !p.lessWashing || cleanupCount(meal.cleanup) <= 1;
}
export function familiarNames() {
  try {
    const safe = JSON.parse(
      localStorage.getItem("adhdity_planner_v1") || "{}",
    )?.safe;
    return new Set(
      Array.isArray(safe) ? safe.filter((n) => typeof n === "string") : [],
    );
  } catch {
    return new Set();
  }
}
const EXTRA_FOODS = [
  ["eggs", /\beggs?\b/i, "Eggs"],
  ["bread", /\bbread\b/i, "Bread"],
  ["rice", /\brice\b/i, "Rice"],
  ["cheese", /\bcheese\b/i, "Cheese"],
  ["milk", /\bmilk\b/i, "Milk"],
  ["yogurt", /\byog[hu]rt\b/i, "Yogurt"],
  ["tuna", /\btuna\b/i, "Tuna"],
  ["chicken", /\bchicken\b/i, "Chicken"],
  ["beef", /\bbeef\b/i, "Beef"],
  ["beans", /\bbeans\b/i, "Beans"],
  ["tomatoes", /\btomato(?:es)?\b/i, "Tomatoes"],
  ["onion", /\bonions?\b/i, "Onion"],
  ["garlic", /\bgarlic\b/i, "Garlic"],
  ["bacon", /\bbacon\b/i, "Bacon"],
  ["peanutbutter", /\bpeanut butter\b/i, "Peanut butter"],
  ["tortillas", /\btortillas?\b/i, "Tortillas"],
  ["noodles", /\b(?:instant )?noodles?\b|\bramen\b/i, "Noodles"],
  ["oil", /\boil\b/i, "Oil"],
  ["butter", /(?<!peanut )\bbutter\b/i, "Butter"],
  ["salt", /\bsalt\b/i, "Salt"],
  ["pepper", /\bpepper\b/i, "Pepper"],
  ["sugar", /\bsugar\b/i, "Sugar"],
  ["honey", /\bhoney\b/i, "Honey"],
  ["mayo", /\bmay(?:o|onnaise)\b/i, "Mayonnaise"],
  ["lemon", /\blemon\b/i, "Lemon"],
  ["vinegar", /\bvinegar\b/i, "Vinegar"],
  ["flour", /\bflour\b/i, "Flour"],
  ["soy", /\bsoy sauce\b/i, "Soy sauce"],
  ["bouillon", /\b(bouillon|stock cube)\b/i, "Bouillon / stock cube"],
  ["crackers", /\bcrackers\b/i, "Crackers"],
  ["cereal", /\b(cereal|granola)\b/i, "Cereal / granola"],
  ["spice", /\b(paprika|cumin|chili|cinnamon)\b/i, "Spices"],
];
export function extrasMentioned(meal) {
  const text = (meal.steps || []).join(" ");
  return EXTRA_FOODS.filter(
    ([id, re]) => !meal.ingredients.includes(id) && re.test(text),
  ).map(([id, , label]) => {
    if (i18n.exists("ingredients." + id)) return i18n.t("ingredients." + id);
    if (i18n.exists("pantryExtras." + id)) return i18n.t("pantryExtras." + id);
    return label;
  });
}
