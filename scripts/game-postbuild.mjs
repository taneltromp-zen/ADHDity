import fs from "node:fs";
// Vite copies public assets before prerender; restore the standalone game after route prerendering.
// The game is served exactly as authored: no site header, links, extra styles or scripts.
fs.mkdirSync("dist/games/foureyes", { recursive: true });
for (const name of ["index.html", "game.css", "game.js", "accessibility.js"])
  fs.copyFileSync(
    `public/games/foureyes/${name}`,
    `dist/games/foureyes/${name}`,
  );
console.log("Four Eyes game copied as a bare page at /games/foureyes/.");
