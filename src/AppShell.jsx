import React, { useState } from "react";
import { useTranslation } from "react-i18next";
import { ArrowUpRight, Menu, Heart, Link2 } from "lucide-react";
import AccessibilityTools from "./AccessibilityTools.jsx";
import { LanguageSwitcher } from "./i18n/LanguageSwitcher.jsx";
import {
  DEFAULT_LOCALE,
  localeFromPath,
  localePath,
  stripLocale,
} from "./i18n/index.js";

import { LOGO } from "./brand.js";

const GUIDE_SLUGS = [
  ["25-easy-adhd-meals", "footer.guides.easyAdhdMeals"],
  ["3-ingredient-meals", "footer.guides.threeIngredient"],
  ["5-minute-meals", "footer.guides.fiveMinute"],
  ["adhd-breakfast-ideas", "footer.guides.breakfast"],
  ["executive-dysfunction-meals", "footer.guides.lowEnergy"],
];

function navigation(t, locale) {
  return [
    { href: localePath(locale, "/"), label: t("nav.mealPicker") },
    {
      href: `${localePath(locale, "/")}#adhdityPlanner`,
      label: t("nav.savedMeals"),
      saved: true,
    },
    { href: localePath(locale, "/25-easy-adhd-meals/"), label: t("nav.recipes") },
    { href: localePath(locale, "/method/"), label: t("nav.howItWorks") },
  ];
}

function NavLinks({ path, locale }) {
  const { t } = useTranslation();
  const stripped = stripLocale(path);
  return (
    <>
      {navigation(t, locale).map(({ href, label, saved }) => {
        const linkPath = saved
          ? "/"
          : stripLocale(href.endsWith("/") ? href : `${href}/`);
        return (
          <a
            key={href}
            href={href}
            aria-current={
              !saved &&
              (stripped === linkPath ||
                (linkPath === "/25-easy-adhd-meals/" &&
                  (stripped.startsWith(linkPath) ||
                    /ingredient-meals|minute-meals|breakfast-ideas|executive-dysfunction/.test(
                      stripped,
                    ))))
                ? "page"
                : undefined
            }
          >
            {saved && <Heart size={16} aria-hidden="true" />}
            {label}
          </a>
        );
      })}
      <a
        className="app-premium-link"
        href={localePath(locale, "/membership-join/")}
        aria-current={
          stripped.startsWith("/membership") ? "page" : undefined
        }
      >
        {t("nav.premium")} <ArrowUpRight size={15} aria-hidden="true" />
      </a>
    </>
  );
}

export function AppHeader({ path = "/", locale: localeProp }) {
  const { t } = useTranslation();
  const locale =
    localeProp ??
    (typeof window !== "undefined"
      ? localeFromPath(window.location.pathname)
      : null) ??
    DEFAULT_LOCALE;
  const stripped = stripLocale(path);
  return (
    <header className="sitehead app-header">
      <a
        className="brand"
        href={localePath(locale, "/")}
        aria-label={t("brand.homeAria")}
      >
        <img
          src={LOGO}
          alt={t("brand.mealRescue")}
          width="188"
          height="138"
        />
      </a>
      <nav className="app-desktop-nav" aria-label={t("nav.mainAria")}>
        <NavLinks path={stripped} locale={locale} />
      </nav>
      <div className="app-header__end">
        <LanguageSwitcher />
        <details
          className="app-mobile-menu"
          onKeyDown={(event) => {
            if (event.key === "Escape") {
              event.currentTarget.open = false;
              event.currentTarget.querySelector("summary")?.focus();
            }
          }}
        >
          <summary>
            <Menu size={20} aria-hidden="true" /> {t("nav.menu")}
          </summary>
          <nav aria-label={t("nav.mobileAria")}>
            <NavLinks path={stripped} locale={locale} />
            <a href={localePath(locale, "/support/")}>{t("nav.support")}</a>
          </nav>
        </details>
      </div>
    </header>
  );
}

export function AppFooter({ locale: localeProp }) {
  const { t } = useTranslation();
  const locale =
    localeProp ??
    (typeof window !== "undefined"
      ? localeFromPath(window.location.pathname)
      : null) ??
    DEFAULT_LOCALE;
  const [status, setStatus] = useState("");
  return (
    <>
      <footer className="footer adhdity-footer app-footer-shell">
        <div className="app-footer-grid">
          <div className="app-footer-story">
            <a
              className="brand"
              href={localePath(locale, "/")}
              aria-label={t("brand.adhdityHomeAria")}
            >
              <img
                src={LOGO}
                alt={t("brand.mealRescue")}
                width="150"
                height="110"
              />
            </a>
            <p>
              {t("brand.taglineLine1")}
              <br />
              {t("brand.taglineLine2")}
            </p>
            <a className="app-footer-contact" href="mailto:info@adhdity.com">
              {t("common.email")}{" "}
              <ArrowUpRight size={15} aria-hidden="true" />
            </a>
          </div>
          <nav
            className="adhdity-footer__nav adhdity-footer__nav--pages"
            aria-label={t("footer.mealIdeasAria")}
          >
            <h2>{t("footer.somethingSimple")}</h2>
            {GUIDE_SLUGS.map(([slug, key]) => (
              <a
                className="adhdity-footer__link"
                key={slug}
                href={localePath(locale, `/${slug}/`)}
              >
                {t(key)}
                <ArrowUpRight size={14} aria-hidden="true" />
              </a>
            ))}
          </nav>
          <nav
            className="adhdity-footer__nav adhdity-footer__nav--main"
            aria-label={t("footer.aboutSupportAria")}
          >
            <h2>{t("footer.aroundAdhdity")}</h2>
            <a
              className="adhdity-footer__link"
              href={localePath(locale, "/method/")}
            >
              {t("nav.howItWorks")}
            </a>
            <a
              className="adhdity-footer__link"
              href={localePath(locale, "/about/")}
            >
              {t("nav.about")}
            </a>
            <a
              className="adhdity-footer__link"
              href={localePath(locale, "/support/")}
            >
              {t("nav.support")}
            </a>
            <a
              className="adhdity-footer__link"
              href={localePath(locale, "/membership-join/")}
            >
              {t("nav.premium")}
            </a>
            <a
              className="adhdity-footer__link"
              href={localePath(locale, "/rotation/")}
            >
              {t("nav.myRotation")}
            </a>
            <a
              className="adhdity-footer__link"
              href={localePath(locale, "/games/foureyes/")}
            >
              {t("nav.playFourEyes")}
              <img
                className="footer-egg"
                src="/mascots/four-eyes-egg.png"
                alt=""
                width="25"
                height="30"
              />
            </a>
            <a className="adhdity-footer__link" href="mailto:info@adhdity.com">
              {t("nav.contact")}
            </a>
          </nav>
        </div>
        <div className="app-footer-bottom">
          <p>{t("brand.disclaimer")}</p>
          <nav className="legal-links" aria-label={t("footer.legalAria")}>
            <a href={localePath(locale, "/privacy/")}>{t("footer.privacy")}</a>
            <a href={localePath(locale, "/terms/")}>{t("footer.terms")}</a>
            <a href={localePath(locale, "/storage/")}>
              {t("footer.cookiesStorage")}
            </a>
            <a href={localePath(locale, "/accessibility/")}>
              {t("footer.accessibility")}
            </a>
            <a href={localePath(locale, "/sitemap/")}>{t("footer.sitemap")}</a>
          </nav>
        </div>
        <div className="app-share">
          <p className="app-share__label">{t("footer.shareSummary")}</p>
          <div>
            <a
              href="https://twitter.com/intent/tweet?url=https://adhdity.com"
              target="_blank"
              rel="noopener noreferrer"
              aria-label={`${t("footer.shareX")} (${t("common.opensNewTab", { defaultValue: "opens in a new tab" })})`}
            >
              <svg
                className="app-share__icon"
                viewBox="0 0 24 24"
                aria-hidden="true"
                focusable="false"
              >
                <path
                  fill="currentColor"
                  d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-4.714-6.231-5.401 6.231H2.744l7.73-8.835L1.254 2.25H8.08l4.261 5.687L18.244 2.25zm-1.161 17.52h1.833L7.084 4.126H5.117L17.083 19.77z"
                />
              </svg>
              {t("footer.shareX")}
            </a>
            <a
              href="https://www.facebook.com/sharer/sharer.php?u=https://adhdity.com"
              target="_blank"
              rel="noopener noreferrer"
              aria-label={`${t("footer.shareFacebook")} (${t("common.opensNewTab", { defaultValue: "opens in a new tab" })})`}
            >
              <svg
                className="app-share__icon"
                viewBox="0 0 24 24"
                aria-hidden="true"
                focusable="false"
              >
                <path
                  fill="currentColor"
                  d="M22 12.07C22 6.48 17.52 2 11.93 2S1.86 6.48 1.86 12.07c0 4.99 3.63 9.13 8.38 9.93v-7.02H7.9v-2.91h2.34V9.84c0-2.31 1.37-3.59 3.48-3.59.99 0 2.03.18 2.03.18v2.23h-1.14c-1.13 0-1.48.7-1.48 1.42v1.71h2.52l-.4 2.91h-2.12v7.02c4.75-.8 8.38-4.94 8.38-9.93z"
                />
              </svg>
              {t("footer.shareFacebook")}
            </a>
            <a
              href="https://www.reddit.com/submit?url=https://adhdity.com"
              target="_blank"
              rel="noopener noreferrer"
              aria-label={`${t("footer.shareReddit")} (${t("common.opensNewTab", { defaultValue: "opens in a new tab" })})`}
            >
              <svg
                className="app-share__icon"
                viewBox="0 0 24 24"
                aria-hidden="true"
                focusable="false"
              >
                <path
                  fill="currentColor"
                  d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm5.5 10.1c.55 0 1 .45 1 1s-.45 1-1 1c-.1 0-.2-.02-.3-.04-.3 1.55-1.74 2.74-3.95 3.07l.7 3.28h-1.5l-.62-2.93c-.28.03-.56.05-.83.05s-.55-.02-.83-.05l-.62 2.93H8.05l.7-3.28c-2.21-.33-3.65-1.52-3.95-3.07-.1.02-.2.04-.3.04-.55 0-1-.45-1-1s.45-1 1-1c.4 0 .74.24.9.58.84-.6 2.02-.98 3.35-1.08l.7-3.27h1.5l-.62 2.92c.28-.03.55-.05.82-.05.27 0 .54.02.82.05l-.62-2.92h1.5l.7 3.27c1.33.1 2.51.48 3.35 1.08.16-.34.5-.58.9-.58zM9.5 13.5c0 .55.45 1 1 1s1-.45 1-1-.45-1-1-1-1 .45-1 1zm3 0c0 .55.45 1 1 1s1-.45 1-1-.45-1-1-1-1 .45-1 1z"
                />
              </svg>
              {t("footer.shareReddit")}
            </a>
            <button
              type="button"
              onClick={async () => {
                try {
                  await navigator.clipboard.writeText("https://adhdity.com/");
                  setStatus(t("footer.linkCopied"));
                } catch {
                  setStatus(t("footer.copySiteFallback"));
                }
              }}
            >
              <Link2 size={16} className="app-share__icon" aria-hidden="true" />
              {t("footer.copySiteLink")}
            </button>
            <span role="status">{status}</span>
          </div>
        </div>
      </footer>
      <AccessibilityTools />
    </>
  );
}