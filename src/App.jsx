import React, { useState, useEffect, useRef } from "react";
import { useTranslation } from "react-i18next";
import DOMPurify from "dompurify";
import LegacyHome from "./LegacyHome.jsx";
import ReadAloud from "./ReadAloud";
import { AppHeader, AppFooter } from "./AppShell.jsx";
import PremiumPage from "./PremiumPage.jsx";
import PrivacyChoices from "./PrivacyChoices.jsx";
import {
  getInformationPages,
  getPages,
  hasCatalogs,
  loadInformationPages,
  loadPages,
} from "./content/locale-content.js";
import { HreflangTags } from "./i18n/HreflangTags.jsx";
import {
  DEFAULT_LOCALE,
  ensureI18n,
  localeFromPath,
  localePath,
  ORIGIN,
  stripLocale,
} from "./i18n/index.js";
import { LoadingPage } from "./LoadingPage.jsx";
import SiteMap from "./SiteMap.jsx";
import {
  RECIPES_PATH,
  recipeMinutes,
  recipeName,
  relatedRecipes,
} from "./recipe-links.js";

export const canonicalPath = (path) =>
  "/" + path.split("/").filter(Boolean).join("/") + (path === "/" ? "" : "/");

export function resolvePage(path, locale = DEFAULT_LOCALE, catalogs) {
  const normalized = canonicalPath(stripLocale(path));
  const pages = catalogs?.pages ?? getPages(locale);
  const info = catalogs?.info ?? getInformationPages(locale);
  return [...pages, ...info].find((p) => p.path === normalized);
}

function Blocked({ game = false, locale }) {
  const { t } = useTranslation();
  return (
    <section className="empty">
      <h1>
        {game ? t("blocked.fourEyesTitle") : t("blocked.membershipTitle")}
      </h1>
      <p>
        {game ? t("blocked.gameBody") : t("blocked.membershipBody")}
      </p>
      <p>
        {t("blocked.helpPrefix")}{" "}
        <a className="adhdity-footer__link" href="mailto:info@adhdity.com">
          {t("common.email")}
        </a>
        .
      </p>
      <a href={localePath(locale, "/")}>{t("blocked.returnMeals")}</a>
    </section>
  );
}

// Recipes to read next. The guide lists the ones its own text leaves out.
function MoreMeals({ page, locale, pages }) {
  const { t } = useTranslation();
  const guide = page.path === RECIPES_PATH;
  if (!guide && !page.steps?.length) return null;
  const recipes = pages.filter((p) => p.steps?.length && !p.blocked);
  const meals = guide
    ? recipes.filter((p) => !String(page.html).includes(`"${p.path}"`))
    : relatedRecipes(page, recipes);
  if (!meals.length) return null;
  return (
    <section className="page-content more-meals" aria-labelledby="more-meals">
      <h2 id="more-meals">{t(guide ? "recipe.moreOnGuide" : "recipe.moreLikeThis")}</h2>
      <ul>
        {meals.map((meal) => (
          <li key={meal.path}>
            <a href={localePath(locale, meal.path)}>
              {recipeName(meal)}
              <span>{t("recipe.minutes", { count: recipeMinutes(meal) })}</span>
            </a>
          </li>
        ))}
      </ul>
    </section>
  );
}

function Content({ page, locale, pages = [] }) {
  const { t } = useTranslation();
  const ref = useRef(null),
    [step, setStep] = useState(null),
    [saved, setSaved] = useState(false),
    [status, setStatus] = useState("");
  useEffect(() => {
    try {
      setSaved(
        JSON.parse(localStorage.getItem("adhdity-rotation") || "[]").includes(
          page.path,
        ),
      );
    } catch {
      /* storage unavailable */
    }
  }, [page.path]);
  const click = async (e) => {
    if (e.target.id === "doubleToggle") {
      change(e);
      return;
    }
    const b = e.target.closest("button");
    if (!b) return;
    if (b.id === "startCookModeBtn") {
      setStep(0);
      return;
    }
    if (b.id === "resetStepsBtn") {
      ref.current
        .querySelectorAll("[data-step]")
        .forEach(
          (n) => (
            n.setAttribute("aria-pressed", "false"),
            n.classList.remove("is-done")
          ),
        );
      return;
    }
    if (b.dataset.step) {
      b.setAttribute("aria-pressed", b.getAttribute("aria-pressed") !== "true");
      b.classList.toggle("is-done", b.getAttribute("aria-pressed") === "true");
      return;
    }
    if (b.dataset.target === "copy") {
      const url = ORIGIN + localePath(locale, page.path);
      try {
        await navigator.clipboard.writeText(url);
        setStatus(t("recipe.linkCopied"));
      } catch {
        setStatus(t("recipe.copyLinkFallback", { path: page.path }));
      }
    }
    if (b.dataset.target === "listen") {
      if ("speechSynthesis" in window) {
        speechSynthesis.cancel();
        speechSynthesis.speak(
          new SpeechSynthesisUtterance(ref.current.innerText),
        );
      } else setStatus(t("listen.unavailable"));
    }
  };
  const change = (e) => {
    if (e.target.id === "doubleToggle")
      ref.current.querySelectorAll("[data-single]").forEach((n) => {
        n.textContent = e.target.checked ? n.dataset.double : n.dataset.single;
      });
  };
  const save = () => {
    try {
      const old = JSON.parse(localStorage.getItem("adhdity-rotation") || "[]");
      const next = saved
        ? old.filter((x) => x !== page.path)
        : [...old, page.path];
      localStorage.setItem("adhdity-rotation", JSON.stringify(next));
      setSaved(!saved);
    } catch {
      setStatus(t("recipe.saveFailed"));
    }
  };
  const localizedHtml = String(page.html || "").replace(
    /href="\/(?!\/)([^"]*)"/g,
    (_, path) => `href="${localePath(locale, `/${path}`)}"`,
  );
  const html =
    typeof window === "undefined"
      ? localizedHtml
      : DOMPurify.sanitize(localizedHtml, {
          ADD_ATTR: ["data-single", "data-double", "data-step", "data-target"],
        });
  const crumbs = breadcrumbItems(page, locale, t);
  return (
    <div
      className={
        "legacy-page " +
        (page.steps.length ? "adhdity-recipe" : page.styleKind || "")
      }
      data-page={String(page.path || "").replace(/^\/(?:fr|de|es)\//, "/").replace(/\//g, "") || "home"}
    >
      {
        <ReadAloud
          alignWithTitle
          targetRef={ref}
          kind={page.steps.length ? "recipe" : "seo"}
          resetKey={page.path}
          label={
            page.steps.length ? t("listen.recipe") : t("listen.page")
          }
        />
      }
      {crumbs.length > 1 && <Breadcrumbs items={crumbs} />}
      <article
        ref={ref}
        className="page-content"
        onClick={click}
        dangerouslySetInnerHTML={{ __html: html }}
      />
      <MoreMeals page={page} locale={locale} pages={pages} />
      {page.steps.length > 0 && (
        <div className="recipe-tools">
          <button className="primary" onClick={save}>
            {saved ? t("recipe.remove") : t("recipe.save")}
          </button>
          <a
            className="adhdity-footer__link"
            href={localePath(locale, "/rotation/")}
          >
            {t("nav.myRotation")}
          </a>
          <p className="quiet">{t("recipe.safetyNote")}</p>
        </div>
      )}
      <p role="status">{status}</p>
      {step !== null && (
        <CookMode
          steps={page.steps}
          step={step}
          setStep={setStep}
          title={page.displayTitle || page.title}
        />
      )}
    </div>
  );
}

function CookMode({ steps, step, setStep, title }) {
  const { t } = useTranslation();
  const close = useRef(null),
    forward = useRef(null),
    previous = useRef(null);
  useEffect(() => {
    previous.current = document.activeElement;
    close.current?.focus();
    const listener = (e) => {
      if (e.key === "Escape") setStep(null);
      if (e.key === "Tab") {
        const buttons = [
          ...document.querySelectorAll(".cook-mode button"),
        ].filter((button) => !button.disabled);
        const i = buttons.indexOf(document.activeElement);
        e.preventDefault();
        buttons[
          (i + (e.shiftKey ? -1 : 1) + buttons.length) % buttons.length
        ]?.focus();
      }
    };
    const hidden = [];
    let branch = close.current?.closest(".cook-backdrop");
    while (branch?.parentElement && branch.parentElement !== document.body) {
      for (const sibling of branch.parentElement.children) {
        if (sibling !== branch && !sibling.inert) {
          sibling.inert = true;
          hidden.push(sibling);
        }
      }
      branch = branch.parentElement;
    }
    document.addEventListener("keydown", listener);
    return () => {
      hidden.forEach((node) => {
        node.inert = false;
      });
      document.removeEventListener("keydown", listener);
      previous.current?.focus();
    };
  }, [setStep]);
  const complete = step === steps.length;
  return (
    <div className="cook-backdrop">
      <section
        className="cook-mode"
        role="dialog"
        aria-modal="true"
        aria-labelledby="cook-title"
      >
        <button ref={close} onClick={() => setStep(null)}>
          {t("cook.exit")}
        </button>
        <h2 id="cook-title">{title.split("|")[0]}</h2>
        <div aria-live="polite" aria-atomic="true">
          <p>
            {complete
              ? t("cook.allDone")
              : t("cook.stepOf", { current: step + 1, total: steps.length })}
          </p>
          {!complete && (
            <p className="cook-instruction">{steps[step]}</p>
          )}
        </div>
        <button
          disabled={step === 0}
          onClick={() => {
            // Back is disabled on the first step, which would drop focus.
            if (step === 1) forward.current?.focus();
            setStep((s) => s - 1);
          }}
        >
          {t("cook.back")}
        </button>
        <button
          ref={forward}
          className="primary"
          onClick={() => (complete ? setStep(null) : setStep((s) => s + 1))}
        >
          {complete ? t("cook.finish") : t("cook.doneNext")}
        </button>
      </section>
    </div>
  );
}

function breadcrumbItems(page, locale, t) {
  const home = {
    href: localePath(locale, "/"),
    label: t("breadcrumbs.home"),
  };
  const current = {
    label: page.displayTitle || page.title?.split("|")[0]?.trim() || page.path,
  };
  if (page.path === "/25-easy-adhd-meals/") return [home, current];
  if (page.path.startsWith("/25-easy-adhd-meals/")) {
    return [
      home,
      {
        href: localePath(locale, "/25-easy-adhd-meals/"),
        label: t("nav.recipes"),
      },
      current,
    ];
  }
  if (
    [
      "/3-ingredient-meals/",
      "/5-minute-meals/",
      "/adhd-breakfast-ideas/",
      "/executive-dysfunction-meals/",
    ].includes(page.path)
  ) {
    return [home, current];
  }
  return [home, current];
}

function Breadcrumbs({ items }) {
  const { t } = useTranslation();
  return (
    <nav className="breadcrumbs" aria-label={t("breadcrumbs.aria")}>
      <ol className="breadcrumbs__list">
        {items.map((item, index) => {
          const last = index === items.length - 1;
          return (
            <li key={`${item.label}-${index}`} className="breadcrumbs__item">
              {last || !item.href ? (
                <span aria-current={last ? "page" : undefined}>{String(item.label).replace(/\s*[|–-]\s*ADHDity\s*$/i, "")}</span>
              ) : (
                <a href={item.href}>{item.label}</a>
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}

function Rotation({ locale, catalogs }) {
  const { t } = useTranslation();
  const [saved, setSaved] = useState([]);
  useEffect(() => {
    try {
      setSaved(JSON.parse(localStorage.getItem("adhdity-rotation") || "[]"));
    } catch {
      /* no storage */
    }
  }, []);
  return (
    <section className="page-content rotation-page">
      <p className="ui-eyebrow">{t("rotation.eyebrow")}</p>
      <h1>{t("rotation.title")}</h1>
      {saved.length ? (
        <ul className="rotation-list">
          {saved.map((path) => (
            <li key={path}>
              <a href={localePath(locale, path)}>
                {resolvePage(path, locale, catalogs)?.displayTitle ||
                  resolvePage(path, locale, catalogs)?.title ||
                  path}
              </a>
            </li>
          ))}
        </ul>
      ) : (
        <div className="rotation-empty">
          <h2>{t("rotation.emptyTitle")}</h2>
          <p>{t("rotation.emptyBody")}</p>
          <a
            className="info-cta"
            href={localePath(locale, "/25-easy-adhd-meals/")}
          >
            {t("rotation.explore")}
          </a>
          <p>
            {t("rotation.pickerHint")}{" "}
            <a href={`${localePath(locale, "/")}#adhdityPlanner`}>
              {t("rotation.openSafeFoods")}
            </a>
            .
          </p>
        </div>
      )}
    </section>
  );
}

export default function App({
  path = typeof window === "undefined" ? "/" : window.location.pathname,
}) {
  const locale = localeFromPath(path) ?? DEFAULT_LOCALE;
  ensureI18n(locale);
  const { t } = useTranslation();
  const strippedPath = stripLocale(path);
  const normalized = canonicalPath(strippedPath);
  const home = normalized === "/";
  const [catalogs, setCatalogs] = useState(() => {
    if (hasCatalogs(locale)) {
      return {
        pages: getPages(locale),
        info: getInformationPages(locale),
      };
    }
    return null;
  });

  useEffect(() => {
    if (catalogs) return undefined;
    let cancelled = false;
    Promise.all([loadPages(locale), loadInformationPages(locale)]).then(
      ([pages, info]) => {
        if (!cancelled) setCatalogs({ pages, info });
      },
    );
    return () => {
      cancelled = true;
    };
  }, [locale, catalogs]);

  if (home) return <LegacyHome locale={locale} />;
  if (!catalogs) return <LoadingPage />;

  const page = resolvePage(strippedPath, locale, catalogs);

  return (
    <>
      <HreflangTags path={path} />
      <a className="skip-link" href="#main">
        {t("skip.toContent")}
      </a>
      <AppHeader path={normalized} locale={locale} />
      <div id="main" tabIndex="-1">
        <main className="shell content-shell">
          {normalized === "/rotation/" ? (
            <Rotation locale={locale} catalogs={catalogs} />
          ) : normalized === "/sitemap/" ? (
            <SiteMap locale={locale} catalogs={catalogs} />
          ) : normalized === "/games/foureyes/" ? (
            <Blocked game locale={locale} />
          ) : page?.blocked ? (
            <PremiumPage page={page} locale={locale} />
          ) : page ? (
            <>
              <Content page={page} locale={locale} pages={catalogs.pages} />
              {["privacy", "storage"].includes(page.slug) && <PrivacyChoices />}
            </>
          ) : (
            <section className="empty">
              <h1>{t("errors.notFoundTitle")}</h1>
              <a href={localePath(locale, "/")}>{t("errors.findMeal")}</a>
            </section>
          )}
        </main>
      </div>
      <AppFooter locale={locale} />
    </>
  );
}