/**
 * Build-time translator for Adhdity content → fr / de / es.
 * Uses Google's public translate endpoint (same approach many static sites use).
 * Re-run anytime English content changes: node scripts/translate-locales.mjs
 */
import fs from "node:fs";
import path from "node:path";
import { load } from "cheerio";

const ROOT = process.cwd();
const TARGETS = ["fr", "de", "es"];
const CONCURRENCY = 12;
const cachePath = path.join(ROOT, "src/locales/.translate-cache.json");
const cache = new Map(
  fs.existsSync(cachePath)
    ? Object.entries(JSON.parse(fs.readFileSync(cachePath, "utf8")))
    : [],
);
let active = 0;
const queue = [];
let cacheDirty = false;

function persistCache() {
  if (!cacheDirty) return;
  fs.mkdirSync(path.dirname(cachePath), { recursive: true });
  fs.writeFileSync(
    cachePath,
    JSON.stringify(Object.fromEntries(cache), null, 0),
  );
  cacheDirty = false;
}

function runLimited(task) {
  return new Promise((resolve, reject) => {
    const start = () => {
      active += 1;
      task()
        .then(resolve, reject)
        .finally(() => {
          active -= 1;
          if (queue.length) queue.shift()();
        });
    };
    if (active < CONCURRENCY) start();
    else queue.push(start);
  });
}

async function translateText(text, locale) {
  const input = String(text ?? "");
  if (!input.trim()) return input;
  const key = `${locale}::${input}`;
  if (cache.has(key)) return cache.get(key);

  // Preserve brand and units by temporary tokens
  const protectedMap = new Map();
  let safe = input
    .replace(/ADHDity/g, () => {
      const token = `__BRAND_${protectedMap.size}__`;
      protectedMap.set(token, "ADHDity");
      return token;
    })
    .replace(/\b\d+\s*°\s*[CF]\b/gi, (match) => {
      const token = `__UNIT_${protectedMap.size}__`;
      protectedMap.set(token, match);
      return token;
    })
    .replace(/\b\d+\s*\/\s*\d+\s*°\s*[CF]\b/gi, (match) => {
      const token = `__UNIT_${protectedMap.size}__`;
      protectedMap.set(token, match);
      return token;
    });

  const translated = await runLimited(async () => {
    let result = safe;
    for (let attempt = 0; attempt < 4; attempt++) {
      try {
        const url =
          "https://translate.googleapis.com/translate_a/single?client=gtx&sl=en&tl=" +
          encodeURIComponent(locale) +
          "&dt=t&q=" +
          encodeURIComponent(safe);
        const res = await fetch(url);
        if (res.status === 429) {
          await new Promise((r) => setTimeout(r, 500 * (attempt + 1)));
          continue;
        }
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const data = await res.json();
        result = Array.isArray(data?.[0])
          ? data[0].map((part) => part?.[0] || "").join("")
          : safe;
        break;
      } catch (error) {
        if (attempt === 3) {
          console.warn(`translate failed (${locale}):`, error.message);
          result = safe;
        } else {
          await new Promise((r) => setTimeout(r, 250 * (attempt + 1)));
        }
      }
    }
    return result;
  });

  let out = translated;
  for (const [token, value] of protectedMap) {
    out = out.split(token).join(value);
  }
  cache.set(key, out);
  cacheDirty = true;
  if (cache.size % 100 === 0) persistCache();
  return out;
}

async function translateHtml(html, locale) {
  if (!html) return html;
  const $ = load(html, { decodeEntities: false });
  const nodes = [];
  $("*")
    .contents()
    .each((_, node) => {
      if (node.type === "text" && String(node.data || "").trim()) {
        nodes.push(node);
      }
    });
  // Also translate common attributes
  const attrJobs = [];
  $("[alt],[aria-label],[title],[placeholder]").each((_, el) => {
    for (const attr of ["alt", "aria-label", "title", "placeholder"]) {
      const value = $(el).attr(attr);
      if (value && value.trim()) attrJobs.push({ el, attr, value });
    }
  });

  const nodeTexts = await Promise.all(
    nodes.map((node) => translateText(node.data, locale)),
  );
  nodes.forEach((node, index) => {
    node.data = nodeTexts[index];
  });
  const attrTexts = await Promise.all(
    attrJobs.map((job) => translateText(job.value, locale)),
  );
  attrJobs.forEach((job, index) => {
    $(job.el).attr(job.attr, attrTexts[index]);
  });
  // cheerio wraps with html/body; prefer inner content if original lacked them
  if (!/^\s*<html/i.test(html)) {
    return $("body").length ? $("body").html() || $.root().html() : $.root().html();
  }
  return $.root().html();
}

async function translateMeal(meal, locale) {
  const [name, vibe, mode, tip, cleanup, time, steps] = await Promise.all([
    translateText(meal.name, locale),
    translateText(meal.vibe, locale),
    translateText(meal.mode, locale),
    translateText(meal.tip, locale),
    translateText(meal.cleanup, locale),
    translateText(meal.time, locale),
    Array.isArray(meal.steps)
      ? Promise.all(meal.steps.map((step) => translateText(step, locale)))
      : meal.steps,
  ]);
  return {
    ...meal,
    sourceName: meal.sourceName || meal.name,
    name,
    vibe,
    mode,
    tip,
    cleanup,
    time,
    ingredients: Array.isArray(meal.ingredients)
      ? meal.ingredients.slice()
      : meal.ingredients,
    steps,
  };
}

async function translatePage(page, locale) {
  const [title, displayTitle, description, steps, ingredients, html] =
    await Promise.all([
      translateText(page.title, locale),
      page.displayTitle
        ? translateText(page.displayTitle, locale)
        : page.displayTitle,
      page.description
        ? translateText(page.description, locale)
        : page.description,
      Array.isArray(page.steps)
        ? Promise.all(page.steps.map((step) => translateText(step, locale)))
        : page.steps,
      Array.isArray(page.ingredients)
        ? Promise.all(
            page.ingredients.map(async (item) => {
              if (typeof item === "string") return translateText(item, locale);
              if (item && typeof item === "object") {
                const next = { ...item };
                if (typeof item.single === "string")
                  next.single = await translateText(item.single, locale);
                if (typeof item.double === "string")
                  next.double = await translateText(item.double, locale);
                if (typeof item.name === "string")
                  next.name = await translateText(item.name, locale);
                return next;
              }
              return item;
            }),
          )
        : page.ingredients,
      page.html ? translateHtml(page.html, locale) : page.html,
    ]);
  return {
    ...page,
    title,
    displayTitle,
    description,
    steps,
    ingredients,
    html,
  };
}

async function translateDetails(details, locale) {
  const out = {};
  for (const [key, value] of Object.entries(details)) {
    if (!value || typeof value !== "object") {
      out[key] = value;
      continue;
    }
    const copy = { ...value };
    for (const field of ["familyNote", "approach", "note", "label", "title"]) {
      if (typeof copy[field] === "string") {
        copy[field] = await translateText(copy[field], locale);
      }
    }
    if (copy.amounts && typeof copy.amounts === "object") {
      const amounts = {};
      for (const [amountKey, amountVal] of Object.entries(copy.amounts)) {
        amounts[amountKey] =
          typeof amountVal === "string"
            ? await translateText(amountVal, locale)
            : amountVal;
      }
      copy.amounts = amounts;
    }
    out[key] = copy;
  }
  return out;
}

async function translateRecipes(recipes, locale) {
  if (!Array.isArray(recipes)) return recipes;
  return Promise.all(
    recipes.map(async (recipe) => {
      const next = { ...recipe };
      for (const field of ["title", "name", "description", "summary", "tip"]) {
        if (typeof next[field] === "string")
          next[field] = await translateText(next[field], locale);
      }
      if (Array.isArray(next.steps))
        next.steps = await Promise.all(
          next.steps.map((step) =>
            typeof step === "string"
              ? translateText(step, locale)
              : step,
          ),
        );
      if (Array.isArray(next.ingredients))
        next.ingredients = await Promise.all(
          next.ingredients.map(async (item) => {
            if (typeof item === "string") return translateText(item, locale);
            if (item && typeof item === "object") {
              return {
                ...item,
                name:
                  typeof item.name === "string"
                    ? await translateText(item.name, locale)
                    : item.name,
              };
            }
            return item;
          }),
        );
      return next;
    }),
  );
}

async function translateData(data, locale) {
  const out = { ...data };
  if (Array.isArray(data.ADHdityMeals)) {
    out.ADHdityMeals = new Array(data.ADHdityMeals.length);
    const batchSize = 8;
    for (let i = 0; i < data.ADHdityMeals.length; i += batchSize) {
      const slice = data.ADHdityMeals.slice(i, i + batchSize);
      const translated = await Promise.all(
        slice.map((meal) => translateMeal(meal, locale)),
      );
      translated.forEach((meal, offset) => {
        out.ADHdityMeals[i + offset] = meal;
      });
      console.log(
        `  ${locale} meals ${Math.min(i + batchSize, data.ADHdityMeals.length)}/${data.ADHdityMeals.length}`,
      );
    }
  }
  if (Array.isArray(data.ADHdityGroceryRuns)) {
    out.ADHdityGroceryRuns = await Promise.all(
      data.ADHdityGroceryRuns.map(async (run) => ({
        ...run,
        meal: run.meal ? await translateText(run.meal, locale) : run.meal,
        total: run.total ? await translateText(run.total, locale) : run.total,
        vibe: run.vibe ? await translateText(run.vibe, locale) : run.vibe,
        cleanup: run.cleanup
          ? await translateText(run.cleanup, locale)
          : run.cleanup,
        time: run.time ? await translateText(run.time, locale) : run.time,
        steps: Array.isArray(run.steps)
          ? await Promise.all(run.steps.map((step) => translateText(step, locale)))
          : run.steps,
        tip: run.tip ? await translateText(run.tip, locale) : run.tip,
        items: Array.isArray(run.items)
          ? await Promise.all(
              run.items.map(async (item) => {
                if (typeof item === "string")
                  return translateText(item, locale);
                if (item && typeof item === "object") {
                  return {
                    ...item,
                    name: item.name
                      ? await translateText(item.name, locale)
                      : item.name,
                    note: item.note
                      ? await translateText(item.note, locale)
                      : item.note,
                  };
                }
                return item;
              }),
            )
          : run.items,
      })),
    );
  }
  if (Array.isArray(data.ADHdityNewIngredients)) {
    out.ADHdityNewIngredients = await Promise.all(
      data.ADHdityNewIngredients.map(async (item) => {
        if (typeof item === "string") return translateText(item, locale);
        if (item && typeof item === "object") {
          return {
            ...item,
            key: item.key,
            label: item.label
              ? await translateText(item.label, locale)
              : item.label,
          };
        }
        return item;
      }),
    );
  }
  return out;
}

function writeJson(filePath, value) {
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  fs.writeFileSync(filePath, JSON.stringify(value, null, 2) + "\n");
}

async function main() {
  const only = process.argv
    .slice(2)
    .filter((arg) => TARGETS.includes(arg));
  const locales = only.length ? only : TARGETS;
  const pages = JSON.parse(
    fs.readFileSync(path.join(ROOT, "src/pages.json"), "utf8"),
  );
  const data = JSON.parse(
    fs.readFileSync(path.join(ROOT, "src/wordpress-tool/data.json"), "utf8"),
  );
  const details = JSON.parse(
    fs.readFileSync(
      path.join(ROOT, "src/wordpress-tool/recipe-details.json"),
      "utf8",
    ),
  );
  const recipes = JSON.parse(
    fs.readFileSync(path.join(ROOT, "src/recipes-fallback.json"), "utf8"),
  );

  for (const locale of locales) {
    console.log(`\n=== Translating ${locale} ===`);
    const dir = path.join(ROOT, "src/locales", locale);
    fs.mkdirSync(dir, { recursive: true });

    const translatedPages = [];
    for (let i = 0; i < pages.length; i++) {
      translatedPages.push(await translatePage(pages[i], locale));
      if (i % 5 === 0)
        console.log(`  ${locale} pages ${i + 1}/${pages.length}`);
    }
    writeJson(path.join(dir, "pages.json"), translatedPages);

    const translatedData = await translateData(data, locale);
    writeJson(path.join(dir, "data.json"), translatedData);

    console.log(`  ${locale} recipe-details…`);
    writeJson(
      path.join(dir, "recipe-details.json"),
      await translateDetails(details, locale),
    );

    console.log(`  ${locale} recipes-fallback…`);
    writeJson(
      path.join(dir, "recipes-fallback.json"),
      await translateRecipes(recipes, locale),
    );
    console.log(`=== Done ${locale} ===`);
    persistCache();
  }
  persistCache();
  console.log("\nAll locale content written to src/locales/");
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
