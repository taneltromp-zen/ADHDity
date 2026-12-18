import i18n from "i18next";
import { initReactI18next } from "react-i18next";
import LanguageDetector from "i18next-browser-languagedetector";
import en from "./en.json" with { type: "json" };
import fr from "./fr.json" with { type: "json" };
import de from "./de.json" with { type: "json" };
import es from "./es.json" with { type: "json" };
import {
  SUPPORTED_LOCALES,
  DEFAULT_LOCALE,
  STORAGE_KEY,
  isLocale,
  localeFromPath,
  stripLocale,
  localePath,
  rememberLocale,
  maybeRedirectToPreferredLocale,
} from "./path.js";

export {
  SUPPORTED_LOCALES,
  DEFAULT_LOCALE,
  STORAGE_KEY,
  isLocale,
  localeFromPath,
  stripLocale,
  localePath,
  rememberLocale,
  maybeRedirectToPreferredLocale,
};

export const ORIGIN = "https://adhdity.com";

export function detectLocale() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved && isLocale(saved)) return saved;
  } catch {
    /* private mode */
  }
  if (typeof navigator !== "undefined") {
    for (const lang of navigator.languages ?? [navigator.language]) {
      const code = String(lang || "")
        .split("-")[0]
        .toLowerCase();
      if (code === "fr" || code === "de" || code === "es") return code;
    }
  }
  return DEFAULT_LOCALE;
}

export function applyDocumentLocale(locale) {
  if (typeof document === "undefined") return;
  document.documentElement.lang = locale || DEFAULT_LOCALE;
}

const resources = {
  en: { translation: en },
  fr: { translation: fr },
  de: { translation: de },
  es: { translation: es },
};

let ready;

export function ensureI18n(locale = DEFAULT_LOCALE) {
  if (!ready) {
    ready = i18n.use(LanguageDetector).use(initReactI18next).init({
      resources,
      lng: locale,
      fallbackLng: DEFAULT_LOCALE,
      supportedLngs: SUPPORTED_LOCALES,
      interpolation: { escapeValue: false },
      detection: {
        order: ["path", "localStorage", "navigator"],
        lookupFromPathIndex: 0,
        lookupLocalStorage: STORAGE_KEY,
        caches: [],
      },
    });
  } else if (i18n.language !== locale) {
    void i18n.changeLanguage(locale);
  }
  applyDocumentLocale(locale);
  return i18n;
}

export async function changeLocale(locale) {
  ensureI18n(locale);
  rememberLocale(locale);
  await i18n.changeLanguage(locale);
  applyDocumentLocale(locale);
  return i18n;
}

export default i18n;
