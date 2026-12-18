/** Locales that get a URL prefix. English stays unprefixed. */
export const REDIRECT_LOCALES = ["fr", "de", "es"];

/**
 * Country → locale for IP geolocation fallback.
 * Only used when Accept-Language does not already pick fr/de/es.
 */
export const COUNTRY_LOCALE = {
  FR: "fr",
  BE: "fr",
  LU: "fr",
  MC: "fr",
  DE: "de",
  AT: "de",
  LI: "de",
  ES: "es",
  MX: "es",
  AR: "es",
  CO: "es",
  CL: "es",
  PE: "es",
  VE: "es",
  EC: "es",
  GT: "es",
  CU: "es",
  BO: "es",
  DO: "es",
  HN: "es",
  PY: "es",
  SV: "es",
  NI: "es",
  CR: "es",
  PA: "es",
  UY: "es",
  PR: "es",
};

export function localeFromAcceptLanguage(header) {
  if (!header) return null;
  const ranked = header
    .split(",")
    .map((part) => {
      const [tag, ...params] = part.trim().split(";");
      const qParam = params
        .map((p) => p.trim())
        .find((p) => p.toLowerCase().startsWith("q="));
      const q = qParam ? Number(qParam.slice(2)) : 1;
      return { tag: tag.trim().toLowerCase(), q: Number.isFinite(q) ? q : 0 };
    })
    .filter((entry) => entry.tag && entry.q > 0)
    .sort((a, b) => b.q - a.q);

  for (const { tag } of ranked) {
    const code = tag.split("-")[0];
    if (REDIRECT_LOCALES.includes(code)) return code;
  }
  return null;
}

export function localeFromCountry(country) {
  if (!country) return null;
  return COUNTRY_LOCALE[String(country).toUpperCase()] || null;
}

/**
 * Resolve preferred locale for first-time visitors.
 * Order: saved choice → Accept-Language (fr/de/es) → IP country → English.
 */
export function preferLocale({
  saved,
  acceptLanguage,
  country,
  defaultLocale = "en",
} = {}) {
  if (saved && (saved === defaultLocale || REDIRECT_LOCALES.includes(saved))) {
    return saved;
  }
  return (
    localeFromAcceptLanguage(acceptLanguage) ||
    localeFromCountry(country) ||
    defaultLocale
  );
}

export function isLikelyBot(userAgent) {
  return /bot|crawl|spider|slurp|facebookexternalhit|preview|google|bing|yandex|baidu|duckduck|semrush|ahrefs|gptbot|claude|perplexity|bytespider|amazonbot|applebot|twitterbot|linkedinbot|discordbot|whatsapp|telegram/i.test(
    userAgent || "",
  );
}

export function parseCookie(header, name) {
  if (!header) return null;
  for (const part of header.split(";")) {
    const [key, ...rest] = part.trim().split("=");
    if (key === name) return decodeURIComponent(rest.join("=") || "");
  }
  return null;
}

export function localeCookie(value, maxAge = 60 * 60 * 24 * 365) {
  return `adhdity-locale=${encodeURIComponent(value)}; Path=/; Max-Age=${maxAge}; SameSite=Lax`;
}
