import React, { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { Check, Heart, CalendarDays, ShoppingBasket } from "lucide-react";
import {
  BUY_URL,
  refreshPremium,
  showPaywall,
  signOutPremium,
} from "./wordpress-tool/premium.js";
import { localePath } from "./i18n/index.js";
import "./wordpress-tool/premium.css";

export default function PremiumPage({ page, locale = "en" }) {
  const { t } = useTranslation();
  const [active, setActive] = useState(false),
    [status, setStatus] = useState(""),
    [checking, setChecking] = useState(true);
  useEffect(() => {
    let mounted = true;
    const refresh = () =>
      refreshPremium().then((value) => {
        if (mounted) {
          setActive(value);
          setChecking(false);
        }
      });
    refresh();
    window.addEventListener("adhdity-premium-change", refresh);
    return () => {
      mounted = false;
      window.removeEventListener("adhdity-premium-change", refresh);
    };
  }, []);
  const recovery = page.path.includes("password-reset");
  return (
    <section
      className={`premium-page${page.path.includes("thank-you") ? " premium-page--thanks" : ""}`}
      aria-busy={checking}
    >
      <header className="premium-intro">
        <p className="ui-eyebrow">{t("premium.eyebrow")}</p>
        <h1>
          {active
            ? t("premium.activeTitle")
            : recovery
              ? t("premium.recoveryTitle")
              : t("premium.joinTitle")}
        </h1>
        <p>{t("premium.subtitle")}</p>
      </header>
      {checking ? (
        <p className="premium-checking" role="status">
          {t("premium.checking")}
        </p>
      ) : active ? (
        <>
          <p>{t("premium.activeOnBrowser")}</p>
          <p>{t("premium.activeFeatures")}</p>
          <p>
            <a href={`${localePath(locale, "/")}#adhdityPlanner`}>
              {t("premium.openPlanner")}
            </a>
          </p>
          <button
            onClick={async () => {
              try {
                await signOutPremium();
                setActive(false);
              } catch (e) {
                setStatus(e.message);
              }
            }}
          >
            {t("premium.signOut")}
          </button>
        </>
      ) : (
        <>
          <p>
            {recovery
              ? t("premium.recoveryBody")
              : t("premium.joinBody")
                  .split(/(\$5\/month|5 \$\/(?:Monat|mois|mes))/)
                  .map((part, i) => (i % 2 ? <strong key={i}>{part}</strong> : part))}
          </p>
          {!recovery && (
            <p className="premium-founding">
              {t("premium.foundingNote")
                .split(/(\$5\/month|5 \$\/(?:Monat|mois|mes))/)
                .map((part, i) => (i % 2 ? <strong key={i}>{part}</strong> : part))}
            </p>
          )}
          <ul className="premium-features">
            <li>
              <Heart size={20} aria-hidden="true" />
              <span>
                <strong>{t("premium.featureFavouritesTitle")}</strong>
                <small>{t("premium.featureFavouritesHint")}</small>
              </span>
              <Check size={18} aria-hidden="true" />
            </li>
            <li>
              <CalendarDays size={20} aria-hidden="true" />
              <span>
                <strong>{t("premium.featurePlanTitle")}</strong>
                <small>{t("premium.featurePlanHint")}</small>
              </span>
              <Check size={18} aria-hidden="true" />
            </li>
            <li>
              <ShoppingBasket size={20} aria-hidden="true" />
              <span>
                <strong>{t("premium.featureListTitle")}</strong>
                <small>{t("premium.featureListHint")}</small>
              </span>
              <Check size={18} aria-hidden="true" />
            </li>
          </ul>
          <a
            className="adp-pw__buy"
            href={BUY_URL}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={`${t("premium.buyGumroad")} (${t("common.opensNewTab")})`}
          >
            {t("premium.buyGumroad")}
            <span className="ar-sr-only">
              {" "}
              ({t("common.opensNewTab")})
            </span>
          </a>
          <button onClick={() => showPaywall("planner")}>
            {t("premium.activate")}
          </button>
          <p>
            <a
              href="https://app.gumroad.com/library"
              target="_blank"
              rel="noopener noreferrer"
              aria-label={`${t("premium.findPurchase")} (${t("common.opensNewTab")})`}
            >
              {t("premium.findPurchase")}
              <span className="ar-sr-only">
                {" "}
                ({t("common.opensNewTab")})
              </span>
            </a>
          </p>
          <p>{t("premium.manageNote")}</p>
        </>
      )}
      <p role="status">{status}</p>
    </section>
  );
}