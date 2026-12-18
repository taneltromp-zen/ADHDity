/**
 * Re-translate meal fields that are still English after a partial run.
 * Uses Google first, then MyMemory fallback, with low concurrency.
 */
import fs from "node:fs";
import path from "node:path";

const ROOT = process.cwd();
const LOCALES = process.argv.slice(2).filter((x) =>
  ["fr", "de", "es"].includes(x),
);
const targets = LOCALES.length ? LOCALES : ["fr", "de", "es"];
const CONCURRENCY = 2;
let active = 0;
const queue = [];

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

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const cache = new Map();

async function googleTranslate(text, locale) {
  const url =
    "https://translate.googleapis.com/translate_a/single?client=gtx&sl=en&tl=" +
    encodeURIComponent(locale) +
    "&dt=t&q=" +
    encodeURIComponent(text);
  const res = await fetch(url);
  if (!res.ok) throw new Error(`google ${res.status}`);
  const data = await res.json();
  return Array.isArray(data?.[0])
    ? data[0].map((part) => part?.[0] || "").join("")
    : text;
}

async function myMemoryTranslate(text, locale) {
  const url =
    "https://api.mymemory.translated.net/get?langpair=en|" +
    encodeURIComponent(locale) +
    "&q=" +
    encodeURIComponent(text.slice(0, 450));
  const res = await fetch(url);
  if (!res.ok) throw new Error(`mymemory ${res.status}`);
  const data = await res.json();
  const out = data?.responseData?.translatedText;
  if (!out || /MYMEMORY WARNING/i.test(out)) throw new Error("mymemory quota");
  return out;
}

async function translateText(text, locale) {
  const input = String(text ?? "");
  if (!input.trim()) return input;
  const key = `${locale}::${input}`;
  if (cache.has(key)) return cache.get(key);

  const protectedMap = new Map();
  let safe = input.replace(/ADHDity/g, () => {
    const token = `__BRAND_${protectedMap.size}__`;
    protectedMap.set(token, "ADHDity");
    return token;
  });

  const translated = await runLimited(async () => {
    for (let attempt = 0; attempt < 5; attempt++) {
      try {
        const out = await googleTranslate(safe, locale);
        await sleep(80);
        return out;
      } catch {
        try {
          const out = await myMemoryTranslate(safe, locale);
          await sleep(120);
          return out;
        } catch {
          await sleep(400 * (attempt + 1));
        }
      }
    }
    return safe;
  });

  let out = translated;
  for (const [token, value] of protectedMap) out = out.split(token).join(value);
  cache.set(key, out);
  return out;
}

function looksEnglish(value, english) {
  if (value == null || value === "") return false;
  if (english == null) return false;
  return String(value) === String(english);
}

async function fixMeal(meal, english, locale) {
  const next = { ...meal, sourceName: meal.sourceName || english.name };
  const fields = ["name", "vibe", "mode", "tip", "cleanup", "time"];
  for (const field of fields) {
    if (looksEnglish(next[field], english[field])) {
      next[field] = await translateText(english[field], locale);
    }
  }
  if (Array.isArray(english.steps)) {
    next.steps = [];
    for (let i = 0; i < english.steps.length; i++) {
      const current = Array.isArray(meal.steps) ? meal.steps[i] : null;
      next.steps[i] = looksEnglish(current, english.steps[i])
        ? await translateText(english.steps[i], locale)
        : current ?? (await translateText(english.steps[i], locale));
    }
  }
  next.ingredients = Array.isArray(english.ingredients)
    ? english.ingredients.slice()
    : meal.ingredients;
  return next;
}

async function main() {
  const english = JSON.parse(
    fs.readFileSync(path.join(ROOT, "src/wordpress-tool/data.json"), "utf8"),
  );
  for (const locale of targets) {
    const file = path.join(ROOT, "src/locales", locale, "data.json");
    if (!fs.existsSync(file)) {
      console.log(`skip missing ${file}`);
      continue;
    }
    const data = JSON.parse(fs.readFileSync(file, "utf8"));
    let fixed = 0;
    for (let i = 0; i < data.ADHdityMeals.length; i++) {
      const en = english.ADHdityMeals[i];
      const before = JSON.stringify(data.ADHdityMeals[i]);
      data.ADHdityMeals[i] = await fixMeal(data.ADHdityMeals[i], en, locale);
      if (JSON.stringify(data.ADHdityMeals[i]) !== before) fixed += 1;
      if (i % 20 === 0) {
        console.log(`${locale} checked ${i + 1}/${data.ADHdityMeals.length}`);
        fs.writeFileSync(file, JSON.stringify(data, null, 2) + "\n");
      }
    }
    if (Array.isArray(data.ADHdityGroceryRuns)) {
      for (let i = 0; i < data.ADHdityGroceryRuns.length; i++) {
        const en = english.ADHdityGroceryRuns[i];
        const run = { ...data.ADHdityGroceryRuns[i] };
        for (const field of ["meal", "vibe", "tip", "cleanup", "time", "total"]) {
          if (en?.[field] && looksEnglish(run[field], en[field])) {
            run[field] = await translateText(en[field], locale);
          }
        }
        if (Array.isArray(en?.steps)) {
          run.steps = [];
          for (let s = 0; s < en.steps.length; s++) {
            const cur = data.ADHdityGroceryRuns[i].steps?.[s];
            run.steps[s] = looksEnglish(cur, en.steps[s])
              ? await translateText(en.steps[s], locale)
              : cur ?? (await translateText(en.steps[s], locale));
          }
        }
        if (Array.isArray(en?.items)) {
          run.items = await Promise.all(
            en.items.map(async (item, idx) => {
              if (typeof item === "string") {
                const cur = data.ADHdityGroceryRuns[i].items?.[idx];
                return looksEnglish(cur, item)
                  ? translateText(item, locale)
                  : cur ?? translateText(item, locale);
              }
              return item;
            }),
          );
        }
        data.ADHdityGroceryRuns[i] = run;
      }
    }
    fs.writeFileSync(file, JSON.stringify(data, null, 2) + "\n");
    console.log(`${locale}: updated ${fixed} meals`);
  }
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
