import React, { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { localeFromPath, localePath } from "./i18n/index.js";

export default function AccessibilityTools() {
  const { t } = useTranslation();
  const locale =
    (typeof window !== "undefined"
      ? localeFromPath(window.location.pathname)
      : null) || "en";
  const [reduced, setReduced] = useState(false);
  useEffect(() => {
    const sync = () =>
      setReduced(document.documentElement.dataset.lessMotion === "true");
    sync();
    window.addEventListener("adhdity-support-change", sync);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener("adhdity-support-change", sync);
      window.removeEventListener("storage", sync);
    };
  }, []);
  const toggle = () => {
    // Explicit on ↔ off: current Off → On (reduce), current On → Off (allow motion).
    const next = document.documentElement.dataset.lessMotion !== "true";
    let prefs = {};
    try {
      prefs = JSON.parse(localStorage.getItem("adhdity_support_v1") || "{}");
    } catch {
      /* optional storage */
    }
    try {
      localStorage.setItem(
        "adhdity_support_v1",
        JSON.stringify({ ...prefs, lessMotion: next }),
      );
    } catch {
      /* optional storage */
    }
    document.documentElement.dataset.lessMotion = String(next);
    setReduced(next);
    window.dispatchEvent(new Event("adhdity-support-change"));
  };
  return (
    <aside className="accessibility-tools" aria-label={t("a11y.panelAria")}>
      <div className="accessibility-tools__intro">
        <span className="accessibility-tools__title">{t("a11y.title")}</span>
        <p>{t("a11y.intro")}</p>
      </div>
      <div className="accessibility-tools__actions">
        <button type="button" aria-pressed={reduced} onClick={toggle}>
          <svg
            aria-hidden="true"
            viewBox="0 0 24 24"
            width="20"
            height="20"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.6"
          >
            <path d="M4 8h10a4 4 0 1 0-4-4M3 12h15a3 3 0 1 1-3 3M5 16h4a3 3 0 1 1-3 3" />
          </svg>
          {t("a11y.reduceMovement")}
          <span className="accessibility-tools__state" aria-hidden="true">
            {reduced ? t("a11y.on") : t("a11y.off")}
          </span>
        </button>
        <a href={localePath(locale, "/accessibility/")}>
          <svg
            aria-hidden="true"
            viewBox="0 0 24 24"
            width="20"
            height="20"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.6"
          >
            <circle cx="12" cy="12" r="9" />
            <path d="M12 10v6M12 7.5v.5" />
          </svg>
          {t("a11y.help")}
        </a>
      </div>
    </aside>
  );
}