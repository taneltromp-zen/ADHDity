import React, { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { ChevronDown } from "lucide-react";
import { Flag } from "./Flag.jsx";
import {
  SUPPORTED_LOCALES,
  localeFromPath,
  localePath,
  rememberLocale,
  stripLocale,
  maybeRedirectToPreferredLocale,
} from "./path.js";

export { maybeRedirectToPreferredLocale };

const LABELS = { en: "EN", fr: "FR", de: "DE", es: "ES" };
const FULL = {
  en: "English",
  fr: "Français",
  de: "Deutsch",
  es: "Español",
};

export function LanguageSwitcher() {
  const { i18n, t } = useTranslation();
  const current = (i18n.language?.split("-")[0] ?? "en");
  const [open, setOpen] = useState(false);
  const ref = useRef(null);

  useEffect(() => {
    if (!open) return;
    const close = (event) => {
      if (!ref.current?.contains(event.target)) setOpen(false);
    };
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onKey = (event) => {
      const items = [
        ...(ref.current?.querySelectorAll(".lang-switch__item") ?? []),
      ];
      const index = items.indexOf(document.activeElement);
      if (event.key === "Escape") {
        setOpen(false);
        ref.current?.querySelector(".lang-switch__toggle")?.focus();
        return;
      }
      if (event.key === "ArrowDown") {
        event.preventDefault();
        const next = items[(index + 1 + items.length) % items.length] || items[0];
        next?.focus();
        return;
      }
      if (event.key === "ArrowUp") {
        event.preventDefault();
        const prev =
          items[(index - 1 + items.length) % items.length] || items.at(-1);
        prev?.focus();
        return;
      }
      if (event.key === "Home") {
        event.preventDefault();
        items[0]?.focus();
        return;
      }
      if (event.key === "End") {
        event.preventDefault();
        items.at(-1)?.focus();
      }
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open]);

  const switchTo = (locale) => {
    rememberLocale(locale);
    const path =
      typeof window === "undefined" ? "/" : window.location.pathname;
    const base = stripLocale(path);
    const next =
      localePath(locale, base) +
      (typeof window === "undefined"
        ? ""
        : window.location.search + window.location.hash);
    setOpen(false);
    if (typeof window !== "undefined" && next !== path) {
      window.location.assign(next);
      return;
    }
    void i18n.changeLanguage(locale);
    document.documentElement.lang = locale;
  };

  return (
    <div
      className="lang-switch"
      ref={ref}
      onBlur={(event) => {
        // Tabbing out closes the menu so it can't cover the focused element.
        if (
          event.relatedTarget &&
          !event.currentTarget.contains(event.relatedTarget)
        )
          setOpen(false);
      }}
    >
      <button
        type="button"
        className="lang-switch__toggle"
        aria-expanded={open}
        aria-controls={open ? "lang-switcher-menu" : undefined}
        aria-label={`${t("language.label", { defaultValue: "Language" })}: ${LABELS[current] || "EN"} (${FULL[current] || current})`}
        onClick={() => {
          setOpen((wasOpen) => {
            const next = !wasOpen;
            if (next) {
              queueMicrotask(() => {
                ref.current
                  ?.querySelector(
                    `.lang-switch__item--active, .lang-switch__item`,
                  )
                  ?.focus();
              });
            }
            return next;
          });
        }}
        id="lang-switcher"
      >
        <Flag locale={current} />
        <span className="lang-switch__code">{LABELS[current] || "EN"}</span>
        <ChevronDown
          size={12}
          aria-hidden="true"
          className="lang-switch__chevron"
        />
      </button>
      {open && (
        <ul
          className="lang-switch__menu"
          id="lang-switcher-menu"
          aria-label={t("language.label", { defaultValue: "Language" })}
        >
          {SUPPORTED_LOCALES.map((locale) => (
            <li key={locale}>
              <button
                type="button"
                lang={locale}
                aria-current={locale === current ? "true" : undefined}
                className={
                  "lang-switch__item" +
                  (locale === current ? " lang-switch__item--active" : "")
                }
                onClick={() => switchTo(locale)}
                id={`lang-${locale}`}
              >
                <Flag locale={locale} />
                {FULL[locale]}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

