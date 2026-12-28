import enPages from "../pages.json" with { type: "json" };
import informationPages from "../information-pages.js";
import { DEFAULT_LOCALE, isLocale } from "../i18n/index.js";

const pageModules = import.meta.glob("../locales/*/pages.json", {
  import: "default",
});
const informationPageModules = import.meta.glob(
  "../locales/*/information-pages.json",
  {
    import: "default",
  },
);

const cache = {
  pages: Object.create(null),
  info: Object.create(null),
};

function moduleKey(modules, locale) {
  return Object.keys(modules).find((path) =>
    path.includes(`/locales/${locale}/`),
  );
}

function ssrCatalog(locale) {
  const all = globalThis.__ADHDITY_SSR_CATALOGS__;
  return all?.[locale] || all?.[DEFAULT_LOCALE] || null;
}

async function asyncPick(modules, bucket, locale, fallback) {
  const code = isLocale(locale) ? locale : DEFAULT_LOCALE;
  if (code === DEFAULT_LOCALE) return fallback;
  if (cache[bucket][code]) return cache[bucket][code];
  const key = moduleKey(modules, code);
  if (!key) return fallback;
  const data = await modules[key]();
  cache[bucket][code] = data;
  return data || fallback;
}

/** True when the page text of this language is ready without waiting. */
export function hasCatalogs(locale = DEFAULT_LOCALE) {
  return (
    typeof window === "undefined" ||
    locale === DEFAULT_LOCALE ||
    Boolean(cache.pages[locale] && cache.info[locale])
  );
}

export function getPages(locale = DEFAULT_LOCALE) {
  const code = isLocale(locale) ? locale : DEFAULT_LOCALE;
  if (code === DEFAULT_LOCALE) return enPages;
  if (cache.pages[code]) return cache.pages[code];
  return ssrCatalog(code)?.pages || enPages;
}

export function loadPages(locale = DEFAULT_LOCALE) {
  return asyncPick(pageModules, "pages", locale, enPages);
}

export function getInformationPages(locale = DEFAULT_LOCALE) {
  const code = isLocale(locale) ? locale : DEFAULT_LOCALE;
  if (code === DEFAULT_LOCALE) return informationPages;
  if (cache.info[code]) {
    const localized = cache.info[code];
    const byPath = new Map(localized.map((page) => [page.path, page]));
    return informationPages.map((page) => byPath.get(page.path) ?? page);
  }
  const fromSsr = ssrCatalog(code)?.info;
  if (fromSsr) return fromSsr;
  return informationPages;
}

export async function loadInformationPages(locale = DEFAULT_LOCALE) {
  const code = isLocale(locale) ? locale : DEFAULT_LOCALE;
  if (code === DEFAULT_LOCALE) return informationPages;
  const localized = await asyncPick(
    informationPageModules,
    "info",
    code,
    null,
  );
  if (!localized) return informationPages;
  const byPath = new Map(localized.map((page) => [page.path, page]));
  return informationPages.map((page) => byPath.get(page.path) ?? page);
}

// Meal catalogs live in meal-data.js so the homepage tool does not pull page JSON.
export { loadMealData, loadRecipeDetails } from "./meal-data.js";
