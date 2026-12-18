import { INGREDIENTS } from "./initial-layout.js";
import i18n, { SUPPORTED_LOCALES } from "../i18n/index.js";

const VALID_INGREDIENT_IDS = new Set(INGREDIENTS.map((ing) => ing.id));

const EN_MODES = ["Full Shutdown", "Low Energy", "Functional"];
const MODE_KEYS = ["fullShutdown", "lowEnergy", "functional"];

let ingredientLabelToId;
let modeLabelToEn;

function buildIngredientLabelMap() {
  if (ingredientLabelToId) return ingredientLabelToId;
  ingredientLabelToId = new Map();
  const locale = window.__ADHDITY_LOCALE__ || i18n.language || "en";
  const locales = locale === "en" ? ["en"] : ["en", locale];
  for (const ing of INGREDIENTS) {
    ingredientLabelToId.set(ing.id, ing.id);
    ingredientLabelToId.set(ing.name.toLowerCase(), ing.id);
    for (const lng of locales) {
      if (!SUPPORTED_LOCALES.includes(lng)) continue;
      const label = i18n.t(`ingredients.${ing.id}`, { lng }).toLowerCase();
      ingredientLabelToId.set(label, ing.id);
    }
  }
  return ingredientLabelToId;
}

function buildModeLabelMap() {
  if (modeLabelToEn) return modeLabelToEn;
  modeLabelToEn = new Map();
  EN_MODES.forEach((value) => modeLabelToEn.set(value, value));
  const locale = window.__ADHDITY_LOCALE__ || i18n.language || "en";
  const locales = locale === "en" ? ["en"] : ["en", locale];
  MODE_KEYS.forEach((key, index) => {
    for (const lng of locales) {
      if (!SUPPORTED_LOCALES.includes(lng)) continue;
      modeLabelToEn.set(i18n.t(`modes.${key}`, { lng }), EN_MODES[index]);
    }
  });
  return modeLabelToEn;
}

export function normalizeIngredientId(token) {
  const raw = String(token ?? "").trim();
  if (VALID_INGREDIENT_IDS.has(raw)) return raw;
  return buildIngredientLabelMap().get(raw.toLowerCase()) || raw;
}

export function normalizeMealMode(mode) {
  if (!mode) return mode;
  return buildModeLabelMap().get(mode) || mode;
}

/** Keep meal.ingredients as English ids; keep mode text for display and add modeKey for ranking. */
export function normalizeMealContent(content) {
  if (!content || !Array.isArray(content.ADHdityMeals)) return content;
  for (const meal of content.ADHdityMeals) {
    if (Array.isArray(meal.ingredients)) {
      meal.ingredients = meal.ingredients.map(normalizeIngredientId);
    }
    if (meal.mode) {
      meal.modeKey = normalizeMealMode(meal.mode);
    }
  }
  return content;
}