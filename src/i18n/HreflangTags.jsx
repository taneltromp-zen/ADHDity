import { useEffect } from "react";
import {
  DEFAULT_LOCALE,
  ORIGIN,
  SUPPORTED_LOCALES,
  localePath,
  stripLocale,
} from "./index.js";

/**
 * Injects `<link rel="alternate" hreflang="…">` for every supported locale.
 * Whole-site translations: every public path gets alternates.
 */
export function HreflangTags({ path }) {
  useEffect(() => {
    const base = stripLocale(path || window.location.pathname);
    document.head
      .querySelectorAll('link[rel="alternate"][hreflang]')
      .forEach((node) => node.remove());

    const tags = [];
    for (const locale of SUPPORTED_LOCALES) {
      const link = document.createElement("link");
      link.rel = "alternate";
      link.hreflang = locale;
      link.href = ORIGIN + localePath(locale, base);
      document.head.appendChild(link);
      tags.push(link);
    }
    const xDefault = document.createElement("link");
    xDefault.rel = "alternate";
    xDefault.hreflang = "x-default";
    xDefault.href = ORIGIN + localePath(DEFAULT_LOCALE, base);
    document.head.appendChild(xDefault);
    tags.push(xDefault);

    return () => tags.forEach((tag) => tag.remove());
  }, [path]);

  return null;
}
