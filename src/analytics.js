import { inject } from "@vercel/analytics";
import paths from "./analytics-paths.json";

export const ANALYTICS_CHOICE = "adhdity_analytics_disabled_v1";
export function analyticsAllowed(navigator, storage) {
  if (navigator.globalPrivacyControl === true || navigator.doNotTrack === "1")
    return false;
  try {
    return storage.getItem(ANALYTICS_CHOICE) !== "true";
  } catch {
    return false;
  }
}
export function redactPageview(event) {
  if (event.type !== "pageview") return null;
  try {
    const url = new URL(event.url);
    const path =
      "/" +
      url.pathname.split("/").filter(Boolean).join("/") +
      (url.pathname === "/" ? "" : "/");
    // Only public, build-time routes: never send arbitrary path segments,
    // query strings, fragments, meal choices, text notes or access codes.
    const safePath = paths.includes(path) ? path : "/404.html";
    return { ...event, url: url.origin + safePath };
  } catch {
    return null;
  }
}
export function startAnalytics() {
  try {
    if (
      !import.meta.env.PROD ||
      !["adhdity.com", "www.adhdity.com"].includes(location.hostname) ||
      !analyticsAllowed(navigator, localStorage)
    )
      return;
    inject({
      mode: "production",
      beforeSend(event) {
        return analyticsAllowed(navigator, localStorage)
          ? redactPageview(event)
          : null;
      },
    });
  } catch {
    // Optional measurement must never prevent the app from starting.
  }
}
