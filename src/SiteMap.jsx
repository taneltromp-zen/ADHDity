import React, { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { localePath } from "./i18n/index.js";

const GUIDE_PATHS = [
  "/25-easy-adhd-meals/",
  "/3-ingredient-meals/",
  "/5-minute-meals/",
  "/adhd-breakfast-ideas/",
  "/executive-dysfunction-meals/",
];

function linkTitle(page) {
  return page.displayTitle || page.title?.split("|")[0]?.trim() || page.path;
}

export default function SiteMap({ locale, catalogs }) {
  const { t } = useTranslation();
  const pages = catalogs?.pages ?? [];
  const info = catalogs?.info ?? [];

  const sections = useMemo(() => {
    const main = [
      { href: localePath(locale, "/"), label: t("nav.mealPicker") },
      {
        href: `${localePath(locale, "/")}#adhdityPlanner`,
        label: t("nav.savedMeals"),
      },
      { href: localePath(locale, "/method/"), label: t("nav.howItWorks") },
      { href: localePath(locale, "/about/"), label: t("nav.about") },
      { href: localePath(locale, "/support/"), label: t("nav.support") },
      { href: localePath(locale, "/membership-join/"), label: t("nav.premium") },
      { href: localePath(locale, "/rotation/"), label: t("nav.myRotation") },
    ];

    const guides = GUIDE_PATHS.map((path) => {
      const page = pages.find((p) => p.path === path);
      return {
        href: localePath(locale, path),
        label: page ? linkTitle(page) : path,
      };
    });

    const recipes = pages
      .filter(
        (p) =>
          !p.blocked &&
          p.path.startsWith("/25-easy-adhd-meals/") &&
          p.path !== "/25-easy-adhd-meals/",
      )
      .map((p) => ({
        href: localePath(locale, p.path),
        label: linkTitle(p),
      }))
      .sort((a, b) => a.label.localeCompare(b.label));

    const legal = info.map((p) => ({
      href: localePath(locale, p.path),
      label: linkTitle(p),
    }));

    return [
      { title: t("sitemap.main"), links: main },
      { title: t("sitemap.guides"), links: guides },
      { title: t("sitemap.recipes"), links: recipes },
      { title: t("sitemap.info"), links: legal },
    ];
  }, [catalogs, info, locale, pages, t]);

  return (
    <section className="page-content information-page sitemap-page">
      <p className="info-eyebrow">{t("sitemap.eyebrow")}</p>
      <div className="page-title-row">
        <h1>{t("sitemap.title")}</h1>
        <div className="page-title-actions" />
      </div>
      <p className="info-lead">{t("sitemap.lead")}</p>
      {sections.map((section) =>
        section.links.length ? (
          <nav
            key={section.title}
            className="sitemap-section"
            aria-label={section.title}
          >
            <h2>{section.title}</h2>
            <ul className="sitemap-list">
              {section.links.map((link) => (
                <li key={link.href}>
                  <a href={link.href}>{link.label}</a>
                </li>
              ))}
            </ul>
          </nav>
        ) : null,
      )}
    </section>
  );
}
