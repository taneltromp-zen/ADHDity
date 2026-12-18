import React, { useEffect, useMemo } from "react";
import { useTranslation } from "react-i18next";
import { AppHeader, AppFooter } from "./AppShell.jsx";
import ToolReader from "./ToolReader.jsx";
import template from "./wordpress-tool/home.html?raw";
import {
  initialHomeMarkup,
  INGREDIENTS,
} from "./wordpress-tool/initial-layout.js";
import { HreflangTags } from "./i18n/HreflangTags.jsx";
import {
  DEFAULT_LOCALE,
  ensureI18n,
  localeFromPath,
  localePath,
} from "./i18n/index.js";
import "./wordpress-tool/portions.css";
import "./wordpress-tool/canvas.css";
import "./wordpress-tool/premium.css";
import "./wordpress-tool/support.css";
import "./wordpress-tool/recipe-card.css";

function prefixInternalHrefs(html, locale) {
  return html.replace(/href="([^"]+)"/g, (match, href) => {
    if (
      !href.startsWith("/") ||
      href.startsWith("//") ||
      href.includes("mailto:")
    ) {
      return match;
    }
    const hash = href.includes("#") ? href.slice(href.indexOf("#")) : "";
    const pathname = hash ? href.slice(0, href.indexOf("#")) : href;
    return `href="${localePath(locale, pathname || "/")}${hash}"`;
  });
}

function replacePhrase(html, from, to) {
  if (!from || from === to) return html;
  return html.split(from).join(to);
}

function localizeHomeMarkup(templateRaw, t, locale) {
  let html = initialHomeMarkup(templateRaw);

  for (const ing of INGREDIENTS) {
    html = replacePhrase(html, ing.name, t(`ingredients.${ing.id}`));
  }

  const phrases = [
    ['aria-label="ADHD meal generator description"', `aria-label="${t("home.seoHiddenAria")}"`],
    [
      "ADHD meal generator for low energy and decision fatigue",
      t("home.seoTitle"),
    ],
    [
      "ADHDity is a simple meal generator that helps people choose easy ADHD-friendly meals based on 1 or 2 common kitchen ingredients. It is designed for low-energy days, executive dysfunction, decision fatigue, and bad brain days when cooking feels hard to start.",
      t("home.seoP1"),
    ],
    [
      "Users can choose ingredients they already have at home and get one fast, low-effort meal idea with simple steps and minimal cleanup. There is also an emergency grocery rescue option for days when there is nothing useful in the kitchen.",
      t("home.seoP2"),
    ],
    ["Meal, decided.", t("home.title")],
    ["Dinner, decided.", t("home.title")],
    [
      "A meal from what you have. A little less to think about.",
      t("home.lead"),
    ],
    ["New here? See how it works", t("home.howLink")],
    ["What’s in your kitchen?", t("home.kitchenTitle")],
    ["Choose 1–2 foods. One is enough.", t("home.kitchenHint")],
    ["Keep it doable", t("home.effortTitle")],
    [
      'How much cooking feels okay? <span class="optional-label">Optional</span>',
      `${t("home.effortHint")} <span class="optional-label">${t("home.optional")}</span>`,
    ],
    ['aria-label="Ingredient choices"', `aria-label="${t("home.ingredientsAria")}"`],
    ['aria-label="Loading ingredient choices"', `aria-label="${t("home.ingredientsAria")}"`],
    ["Find my meal", t("home.findMeal")],
    ["Clear all", t("home.clearAll")],
    [
      'aria-label="Nothing useful in the kitchen? Try a $10 grocery rescue list"',
      `aria-label="${t("home.nothingAria")}"`,
    ],
    [
      '<span class="nothing-text">Nothing useful in the kitchen?</span>',
      `<span class="nothing-text">${t("home.nothingText")}</span>`,
    ],
    [
      '<span class="nothing-sub">Try a $10 grocery rescue list',
      `<span class="nothing-sub">${t("home.nothingSub")}`,
    ],
    [
      "One idea at a time. No perfect dinners required.",
      t("home.toolFooter"),
    ],
    ["A little help, when you need it.", t("home.readingLead")],
    ["Make the next meal easier.", t("home.readingTitle")],
    ["Starting feels impossible?", t("home.readingLowEnergyLead")],
    ["Low-energy meal ideas", t("home.readingLowEnergyStrong")],
    ["Need something now?", t("home.readingQuickLead")],
    ["Quick, familiar meals", t("home.readingQuickStrong")],
    ["Find your way around", t("home.readingMethodLead")],
    ["How Meal Rescue works", t("home.readingMethodStrong")],
    ['aria-label="Cooking preferences"', `aria-label="${t("preferences.cookingAria")}"`],
    ['aria-label="Cooking effort"', `aria-label="${t("preferences.cookingEffortAria")}"`],
    ["<strong>Any recipe</strong>", `<strong>${t("preferences.anyRecipe")}</strong>`],
    ["<span>No time limit</span>", `<span>${t("preferences.anyRecipeHint")}</span>`],
    ["<strong>10 min max</strong>", `<strong>${t("preferences.quick")}</strong>`],
    ["<span>A quick meal</span>", `<span>${t("preferences.quickHint")}</span>`],
    ["<strong>No heat</strong>", `<strong>${t("preferences.noHeat")}</strong>`],
    ["<span>Just assemble</span>", `<span>${t("preferences.noHeatHint")}</span>`],
    [
      "<strong>Fewer dishes</strong>",
      `<strong>${t("preferences.fewerDishes")}</strong>`,
    ],
    [
      "<small>Up to one listed item to wash</small>",
      `<small>${t("preferences.fewerDishesHint")}</small>`,
    ],
    ["<summary>More preferences</summary>", `<summary>${t("preferences.moreSummary")}</summary>`],
    [
      "<strong>Use my saved meals first</strong>",
      `<strong>${t("preferences.savedMealsFirst")}</strong>`,
    ],
    [
      '<small id="familiarHint">Uses meals you saved with ☆</small>',
      `<small id="familiarHint">${t("preferences.familiarHintDefault")}</small>`,
    ],
    ["Clear meal preferences", t("preferences.clearPreferences")],
    ["<summary>Display settings</summary>", `<summary>${t("display.settingsSummary")}</summary>`],
    [
      "<strong>Reduce movement</strong>",
      `<strong>${t("display.reduceMovement")}</strong>`,
    ],
    [
      "<small>Hide the animated gnome and turn off vibration and smooth scrolling. Listen still works.</small>",
      `<small>${t("display.reduceMovementHint")}</small>`,
    ],
  ];

  for (const [from, to] of phrases) {
    html = replacePhrase(html, from, to);
  }

  const noscriptBefore = t("home.noscript").replace(t("home.noscriptLink"), "").trim();
  html = replacePhrase(
    html,
    '<noscript><p>This meal finder needs JavaScript. You can still read our <a href="/25-easy-adhd-meals/">simple meal ideas</a>.</p></noscript>',
  `<noscript><p>${noscriptBefore} <a href="${localePath(locale, "/25-easy-adhd-meals/")}">${t("home.noscriptLink")}</a>.</p></noscript>`,
  );

  return prefixInternalHrefs(html, locale);
}

export default function LegacyHome({ locale: localeProp }) {
  const pathname =
    typeof window === "undefined" ? "/" : window.location.pathname;
  const locale =
    localeProp ?? localeFromPath(pathname) ?? DEFAULT_LOCALE;
  ensureI18n(locale);
  const { t } = useTranslation();
  const markup = useMemo(
    () => localizeHomeMarkup(template, t, locale),
    [t, locale],
  );

  useEffect(() => {
    if (typeof window !== "undefined") {
      window.__ADHDITY_LOCALE__ = locale;
    }
    const grid = document.getElementById("ingredientGrid");
    let cancelled = false;
    let booting = null;

    // Prevent clicks until handlers exist (avoids lost first tap).
    grid?.setAttribute("aria-busy", "true");
    grid?.querySelectorAll(".ing-btn").forEach((btn) => {
      btn.disabled = true;
    });

    const applyPendingAction = () => {
      const pending = window.__ADHDITY_PENDING_ACTION__;
      if (!pending) return;
      delete window.__ADHDITY_PENDING_ACTION__;
      if (pending.type === "ingredient" && pending.id) {
        document
          .querySelector(`#ingredientGrid .ing-btn[data-id="${pending.id}"]`)
          ?.click();
        return;
      }
      if (pending.type === "nothing") {
        document.getElementById("nothingBtn")?.click();
        return;
      }
      if (pending.type === "cook") {
        document.getElementById("cookBtn")?.click();
      }
    };

    const boot = () => {
      if (cancelled) return booting;
      if (booting) return booting;
      booting = import("./wordpress-tool/bootstrap.js")
        .then(async ({ initializeOriginalTool }) => {
          if (cancelled) return;
          await initializeOriginalTool();
          if (!cancelled) applyPendingAction();
        })
        .catch(() => {
          if (cancelled) return;
          const status = document.getElementById("selectionInfo");
          if (!status || status.querySelector("button")) return;
          grid?.setAttribute("aria-busy", "false");
          status.textContent = `${t("home.loadFailed")} `;
          const retry = document.createElement("button");
          retry.type = "button";
          retry.textContent = t("home.tryAgain");
          retry.addEventListener("click", () => window.location.reload());
          status.appendChild(retry);
        });
      return booting;
    };

    // Homepage React only hydrates after a real gesture (see main.jsx), so
    // boot the meal tool immediately — no idle timer needed for Lighthouse.
    void boot();

    return () => {
      cancelled = true;
    };
  }, [locale, t]);

  return (
    <>
      <HreflangTags path={pathname} />
      <a className="skip-link" href="#main">
        {t("skip.toContent")}
      </a>
      <AppHeader path="/" locale={locale} />
      <div dangerouslySetInnerHTML={{ __html: markup }} />
      <ToolReader />
      <AppFooter locale={locale} />
    </>
  );
}