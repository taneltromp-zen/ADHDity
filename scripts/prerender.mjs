import fs from "node:fs";
import { headMetadata, withMetadata } from "./seo.mjs";
import { robotsText } from "./robots.mjs";
import informationPages from "../src/information-pages.js";
import path from "node:path";
import React from "react";
import { renderToString } from "react-dom/server";
import { createServer } from "vite";

const LOCALES = ["en", "fr", "de", "es"];
const EXTRA_ROUTES = [
  { path: "/games/foureyes/", title: "Four Eyes | ADHDity", blocked: true },
  { path: "/rotation/", title: "My rotation | ADHDity", blocked: true },
  {
    path: "/sitemap/",
    title: "Site map | ADHDity",
    description:
      "A list of ADHDity pages, meal guides and recipes — a second way to find content besides the main menu.",
  },
  { path: "/404.html", title: "Page not found | ADHDity", blocked: true },
];

// These routes have no translated page record, so title them from the UI text.
const EXTRA_TITLE_KEYS = {
  "/rotation/": "nav.myRotation",
  "/sitemap/": "footer.sitemap",
  "/404.html": "errors.notFoundTitle",
};

function readJson(filePath, fallback = null) {
  if (!fs.existsSync(filePath)) return fallback;
  return JSON.parse(fs.readFileSync(filePath, "utf8"));
}

function pagesForLocale(locale) {
  if (locale === "en") {
    return readJson("src/pages.json", []);
  }
  return readJson(`src/locales/${locale}/pages.json`, readJson("src/pages.json", []));
}

function informationForLocale(locale) {
  if (locale === "en") return informationPages;
  const localized = readJson(`src/locales/${locale}/information-pages.json`, null);
  if (!localized) return informationPages;
  const byPath = new Map(localized.map((page) => [page.path, page]));
  return informationPages.map((page) => byPath.get(page.path) ?? page);
}

const server = await createServer({
  server: { middlewareMode: true },
  optimizeDeps: { noDiscovery: true, include: [] },
  appType: "custom",
});

try {
  const { default: App } = await server.ssrLoadModule("/src/App.jsx");
  const { default: i18n, ensureI18n, localePath } = await server.ssrLoadModule("/src/i18n/index.js");
  const distTemplate = fs
    .readFileSync("dist/index.html", "utf8")
    .replace(/<meta name="description"[^>]*>/g, "");
  const escape = (s) =>
    String(s)
      .replaceAll("&", "&amp;")
      .replaceAll("<", "&lt;")
      .replaceAll('"', "&quot;");

  const sitemapUrls = [];
  let pageCount = 0;

  for (const locale of LOCALES) {
    ensureI18n(locale);
    const pages = pagesForLocale(locale);
    const info = informationForLocale(locale);
    globalThis.__ADHDITY_SSR_CATALOGS__ = {
      [locale]: { pages, info },
    };
    const routes = [
      ...pages,
      ...info,
      ...EXTRA_ROUTES,
    ];
    const template = distTemplate.replace(
      /<html[^>]*>/,
      `<html lang="${locale}" class="modern-ui">`,
    );

    for (const raw of routes) {
      const p = withMetadata(
        {
          ...raw,
          description:
            raw.description || "Your saved ADHDity recipes and cooking tools.",
        },
        locale,
      );
      const appPath = localePath(locale, p.path);
      const titleKey = EXTRA_TITLE_KEYS[p.path];
      if (p.path === "/sitemap/") p.description = i18n.t("sitemap.lead");
      if (titleKey) p.title = `${i18n.t(titleKey)} | ADHDity`;
      let html = template
        .replace(/<title>.*?<\/title>/, `<title>${escape(p.title)}</title>`)
        .replace(
          '<div id="root"></div>',
          () =>
            `<div id="root">${renderToString(React.createElement(App, { path: appPath }))}</div>`,
        );

      if (p.path === "/")
        html = html
          .replace('class="modern-ui"', 'class="modern-ui wordpress-home"')
          .replace("<body>", '<body class="elementor-kit-6">');

      html = html.replace(
        "</head>",
        headMetadata(p, {
          locale,
          indexable: process.env.PRODUCTION_RELEASE === "approved",
        }) + "</head>",
      );

      const out =
        p.path === "/404.html"
          ? locale === "en"
            ? "dist/404.html"
            : path.join("dist", locale, "404.html")
          : path.join(
              "dist",
              ...localePath(locale, p.path).split("/").filter(Boolean),
              "index.html",
            );

      fs.mkdirSync(path.dirname(out), { recursive: true });
      fs.writeFileSync(out, html);
      pageCount += 1;

      if (!p.blocked && p.path !== "/404.html") {
        sitemapUrls.push(
          `<url><loc>https://adhdity.com${localePath(locale, p.path)}</loc></url>`,
        );
      }
    }
  }

  fs.writeFileSync(
    "dist/sitemap.xml",
    `<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${sitemapUrls.join("")}</urlset>`,
  );
  fs.writeFileSync(
    "dist/robots.txt",
    robotsText(process.env.PRODUCTION_RELEASE === "approved"),
  );
  console.log(
    `Prerendered ${pageCount} pages across ${LOCALES.length} locales. Staging noindex: ${process.env.PRODUCTION_RELEASE !== "approved"}`,
  );
} finally {
  await server.close();
}
