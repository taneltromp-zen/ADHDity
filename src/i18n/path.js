export const SUPPORTED_LOCALES = ["en", "fr", "de", "es"];
export const DEFAULT_LOCALE = "en";
export const STORAGE_KEY = "adhdity-locale";

export function isLocale(value) {
  return SUPPORTED_LOCALES.includes(value);
}

export function localeFromPath(path = "/") {
  const segment = String(path).split("/").filter(Boolean)[0];
  return segment && isLocale(segment) ? segment : null;
}

export function stripLocale(path = "/") {
  const locale = localeFromPath(path);
  if (!locale) return path.startsWith("/") ? path : `/${path}`;
  const rest = String(path)
    .split("/")
    .filter(Boolean)
    .slice(1)
    .join("/");
  return rest ? `/${rest}${String(path).endsWith("/") ? "/" : ""}` : "/";
}

export function localePath(locale, path = "/") {
  const normalized =
    path === "/"
      ? "/"
      : `/${String(path).split("/").filter(Boolean).join("/")}/`;
  if (!locale || locale === DEFAULT_LOCALE) return normalized;
  return normalized === "/" ? `/${locale}/` : `/${locale}${normalized}`;
}

export function rememberLocale(locale) {
  if (!isLocale(locale)) return;
  try {
    localStorage.setItem(STORAGE_KEY, locale);
  } catch {
    /* private mode */
  }
  if (typeof document !== "undefined") {
    document.cookie = `${STORAGE_KEY}=${encodeURIComponent(locale)}; path=/; max-age=${60 * 60 * 24 * 365}; samesite=lax`;
  }
}

/** Client-only redirect for an explicit saved non-English locale on `/`. */
export function maybeRedirectToPreferredLocale() {
  if (typeof window === "undefined") return false;
  const { pathname, search, hash } = window.location;
  if (pathname !== "/" || localeFromPath(pathname)) return false;
  let saved = null;
  try {
    saved = localStorage.getItem(STORAGE_KEY);
  } catch {
    /* ignore */
  }
  if (!saved || !["fr", "de", "es"].includes(saved)) return false;
  rememberLocale(saved);
  window.location.replace(localePath(saved, "/") + search + hash);
  return true;
}
