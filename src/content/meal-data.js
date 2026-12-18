import { DEFAULT_LOCALE, isLocale } from "../i18n/index.js";

const metaModules = import.meta.glob(
  [
    "../wordpress-tool/meal-parts/meta.json",
    "../locales/*/meal-parts/meta.json",
  ],
  { import: "default" },
);
const partModules = import.meta.glob(
  [
    "../wordpress-tool/meal-parts/part-*.json",
    "../locales/*/meal-parts/part-*.json",
  ],
  { import: "default" },
);
const detailModules = import.meta.glob(
  [
    "../wordpress-tool/recipe-details.json",
    "../locales/*/recipe-details.json",
  ],
  { import: "default" },
);

const mealCache = Object.create(null);
const detailCache = Object.create(null);

function yieldMain() {
  if (typeof scheduler !== "undefined" && typeof scheduler.yield === "function") {
    return scheduler.yield();
  }
  return new Promise((resolve) => setTimeout(resolve, 0));
}

function metaPath(locale) {
  if (locale === DEFAULT_LOCALE) {
    return Object.keys(metaModules).find((p) =>
      p.includes("/wordpress-tool/meal-parts/"),
    );
  }
  return Object.keys(metaModules).find((p) =>
    p.includes(`/locales/${locale}/meal-parts/`),
  );
}

function partPath(locale, index) {
  const needle =
    locale === DEFAULT_LOCALE
      ? `/wordpress-tool/meal-parts/part-${index}.json`
      : `/locales/${locale}/meal-parts/part-${index}.json`;
  return Object.keys(partModules).find((p) => p.replace(/\\/g, "/").endsWith(needle));
}

function detailPath(locale) {
  if (locale === DEFAULT_LOCALE) {
    return Object.keys(detailModules).find(
      (p) =>
        p.includes("/wordpress-tool/recipe-details.json") &&
        !p.includes("/locales/"),
    );
  }
  return Object.keys(detailModules).find((p) =>
    p.includes(`/locales/${locale}/recipe-details.json`),
  );
}

/** Load only the active locale's meal catalog in small chunks. */
export async function loadMealData(locale = DEFAULT_LOCALE) {
  const code = isLocale(locale) ? locale : DEFAULT_LOCALE;
  if (mealCache[code]) return mealCache[code];

  const metaKey = metaPath(code) || metaPath(DEFAULT_LOCALE);
  if (!metaKey) {
    throw new Error("Meal catalog meta missing — run prepare-content");
  }
  const meta = await metaModules[metaKey]();
  const partLocale = metaPath(code) ? code : DEFAULT_LOCALE;
  const loaders = [];
  for (let i = 0; i < meta.parts; i += 1) {
    const key = partPath(partLocale, i);
    if (key) loaders.push(partModules[key]());
  }
  const parts = await Promise.all(loaders);
  await yieldMain();
  const meals = parts.flat();
  const bundle = {
    ADHdityMeals: meals,
    ADHdityGroceryRuns: meta.grocery || [],
  };
  mealCache[code] = bundle;
  return bundle;
}

/** Load portion/recipe detail map for the active locale. */
export async function loadRecipeDetails(locale = DEFAULT_LOCALE) {
  const code = isLocale(locale) ? locale : DEFAULT_LOCALE;
  if (detailCache[code]) return detailCache[code];
  const key = detailPath(code) || detailPath(DEFAULT_LOCALE);
  if (!key) return {};
  const data = await detailModules[key]();
  detailCache[code] = data;
  return data;
}
