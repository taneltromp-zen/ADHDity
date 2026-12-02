import fs from "node:fs";
import { headMetadata } from "./seo.mjs";
import { robotsText } from "./robots.mjs";
import { informationPages } from "../src/information-pages.js";
import path from "node:path";
import React from "react";
import { renderToString } from "react-dom/server";
import { createServer } from "vite";
const server = await createServer({
  server: { middlewareMode: true },
  optimizeDeps: { noDiscovery: true, include: [] },
  appType: "custom",
});
try {
  const { default: App } = await server.ssrLoadModule("/src/App.jsx");
  const pages = JSON.parse(fs.readFileSync("src/pages.json"));
  const template = fs
    .readFileSync("dist/index.html", "utf8")
    .replace('<html lang="en">', '<html lang="en" class="modern-ui">')
    .replace(/<meta name="description"[^>]*>/g, "");
  const escape = (s) =>
    String(s)
      .replaceAll("&", "&amp;")
      .replaceAll("<", "&lt;")
      .replaceAll('"', "&quot;");
  for (const p of [
    ...pages,
    ...informationPages,
    { path: "/games/foureyes/", title: "Four Eyes | ADHDity", blocked: true },
    { path: "/rotation/", title: "My rotation | ADHDity", blocked: true },
    { path: "/404.html", title: "Page not found | ADHDity", blocked: true },
  ]) {
    let html = template
      .replace(/<title>.*?<\/title>/, `<title>${escape(p.title)}</title>`)
      .replace(
        '<div id="root"></div>',
        () =>
          `<div id="root">${renderToString(React.createElement(App, { path: p.path }))}</div>`,
      );
    if (p.path === "/")
      html = html
        .replace('class="modern-ui"', 'class="modern-ui wordpress-home"')
        .replace("<body>", '<body class="elementor-kit-6">');
    html = html.replace(
      "</head>",
      headMetadata(
        {
          ...p,
          description:
            p.description || "Your saved ADHDity recipes and cooking tools.",
        },
        { indexable: process.env.PRODUCTION_RELEASE === "approved" },
      ) + "</head>",
    );
    const out =
      p.path === "/404.html"
        ? "dist/404.html"
        : path.join("dist", p.path, "index.html");
    fs.mkdirSync(path.dirname(out), { recursive: true });
    fs.writeFileSync(out, html);
  }
  const visible = [...pages, ...informationPages].filter((p) => !p.blocked);
  fs.writeFileSync(
    "dist/sitemap.xml",
    `<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${visible.map((p) => `<url><loc>https://adhdity.com${p.path}</loc></url>`).join("")}</urlset>`,
  );
  fs.writeFileSync(
    "dist/robots.txt",
    robotsText(process.env.PRODUCTION_RELEASE === "approved"),
  );
  console.log(
    `Prerendered ${pages.length} source routes plus game, rotation and 404. Staging noindex: ${process.env.PRODUCTION_RELEASE !== "approved"}`,
  );
} finally {
  await server.close();
}
