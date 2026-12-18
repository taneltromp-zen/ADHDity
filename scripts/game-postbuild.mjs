import fs from "node:fs";
import { headMetadata } from "./seo.mjs";
import { LOGO } from "../src/brand.js";
// Vite copies public assets before prerender; restore the audited standalone game after route prerendering.
fs.mkdirSync("dist/games/foureyes", { recursive: true });
for (const name of [
  "index.html",
  "game.css",
  "game.js",
  "accessibility.js",
  "interface.css",
])
  fs.copyFileSync(
    `public/games/foureyes/${name}`,
    `dist/games/foureyes/${name}`,
  );
fs.copyFileSync("src/ui/tokens.css", "dist/ui-tokens.css");
console.log("Original 20-level Four Eyes game integrated at /games/foureyes/.");

const gamePath = "dist/games/foureyes/index.html";
let html = fs
  .readFileSync(gamePath, "utf8")
  .replace(
    /<title>.*?<\/title>/,
    "<title>Four Eyes Egg Slinger | ADHDity</title>",
  )
  .replace(/<meta name="(?:description|robots)"[^>]*>/g, "")
  .replace(/<link rel="canonical"[^>]*>/g, "");
html = html
  .replace(
    "</head>",
    '<link rel="stylesheet" href="/ui-tokens.css"><link rel="stylesheet" href="/games/foureyes/interface.css"></head>',
  )
  .replace(
    '<main id="main">',
    `<header class="game-app-header"><a href="/" aria-label="ADHDity Meal Rescue — home"><img src="${LOGO}" alt="ADHDity Meal Rescue" width="150" height="110"></a><a href="/">← Back to Meal Rescue</a></header><main id="main">`,
  );
html = html.replace(
  "</head>",
  headMetadata(
    {
      path: "/games/foureyes/",
      title: "Four Eyes Egg Slinger | ADHDity",
      description:
        "Play Four Eyes Egg Slinger, ADHDity’s original browser game, with keyboard controls, pause and an untimed practice mode.",
      blocked: true,
    },
    { indexable: false },
  ) + "</head>",
);
fs.writeFileSync(gamePath, html);
const manifest = JSON.parse(fs.readFileSync("dist/.vite/manifest.json"));
const analytics = manifest["src/analytics-entry.js"].file;
fs.writeFileSync(
  gamePath,
  html.replace(
    "</head>",
    `<script type="module" src="/${analytics}"></script></head>`,
  ),
);
