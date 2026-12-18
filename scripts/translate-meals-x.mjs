/**
 * Reliable meal translator using google-translate-api-x (batched).
 * Usage: node scripts/translate-meals-x.mjs [fr|de|es...]
 */
import fs from "node:fs";
import path from "node:path";
import { translate } from "google-translate-api-x";

const ROOT = process.cwd();
const asked = process.argv.slice(2).filter((x) => ["fr", "de", "es"].includes(x));
const LOCALES = asked.length ? asked : ["fr", "de", "es"];

function writeJson(file, value) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, JSON.stringify(value, null, 2) + "\n");
}

async function translateBatch(texts, locale) {
  const input = texts.map((t) => String(t ?? ""));
  if (!input.length) return [];
  // Protect brand tokens
  const maps = input.map((text) => {
    const protectedMap = new Map();
    const safe = text.replace(/ADHDity/g, () => {
      const token = `__BRAND_${protectedMap.size}__`;
      protectedMap.set(token, "ADHDity");
      return token;
    });
    return { safe, protectedMap };
  });
  for (let attempt = 0; attempt < 5; attempt++) {
    try {
      const result = await translate(
        maps.map((m) => m.safe),
        {
          from: "en",
          to: locale,
          forceBatch: true,
          rejectOnPartialFail: false,
        },
      );
      const list = Array.isArray(result) ? result : [result];
      return list.map((item, index) => {
        let text = item?.text ?? maps[index].safe;
        if (!text) text = maps[index].safe;
        for (const [token, value] of maps[index].protectedMap) {
          text = text.split(token).join(value);
        }
        return text;
      });
    } catch (error) {
      console.warn(`batch fail (${locale}) attempt ${attempt + 1}:`, error.message);
      await new Promise((r) => setTimeout(r, 800 * (attempt + 1)));
    }
  }
  return input;
}

async function translateMeal(meal, locale) {
  const steps = Array.isArray(meal.steps) ? meal.steps : [];
  const fields = [
    meal.name,
    meal.vibe,
    meal.mode,
    meal.tip,
    meal.cleanup,
    meal.time,
    ...steps,
  ];
  const translated = await translateBatch(fields, locale);
  return {
    ...meal,
    sourceName: meal.sourceName || meal.name,
    name: translated[0],
    vibe: translated[1],
    mode: translated[2],
    tip: translated[3],
    cleanup: translated[4],
    time: translated[5],
    steps: translated.slice(6),
    ingredients: Array.isArray(meal.ingredients)
      ? meal.ingredients.slice()
      : meal.ingredients,
  };
}

async function translateRuns(runs, locale) {
  if (!Array.isArray(runs)) return runs;
  const out = [];
  for (const run of runs) {
    const steps = Array.isArray(run.steps) ? run.steps : [];
    const items = Array.isArray(run.items)
      ? run.items.map((item) =>
          typeof item === "string" ? item : item?.name || "",
        )
      : [];
    const fields = [
      run.meal,
      run.vibe,
      run.tip,
      run.cleanup,
      run.time,
      run.total,
      ...steps,
      ...items,
    ];
    const translated = await translateBatch(fields, locale);
    let i = 0;
    const next = {
      ...run,
      meal: translated[i++],
      vibe: translated[i++],
      tip: translated[i++],
      cleanup: translated[i++],
      time: translated[i++],
      total: translated[i++],
      steps: steps.map(() => translated[i++]),
    };
    if (Array.isArray(run.items)) {
      next.items = run.items.map((item) => {
        const value = translated[i++];
        return typeof item === "string" ? value : { ...item, name: value };
      });
    }
    out.push(next);
  }
  return out;
}

async function translateDetails(details, locale) {
  const out = {};
  const entries = Object.entries(details);
  for (let i = 0; i < entries.length; i += 20) {
    const slice = entries.slice(i, i + 20);
    const notes = slice.map(([, value]) => value?.familyNote || "");
    const translatedNotes = await translateBatch(notes, locale);
    slice.forEach(([key, value], index) => {
      out[key] = {
        ...value,
        familyNote: value?.familyNote
          ? translatedNotes[index]
          : value?.familyNote,
      };
    });
    console.log(`  ${locale} details ${Math.min(i + 20, entries.length)}/${entries.length}`);
  }
  return out;
}

async function main() {
  const english = JSON.parse(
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

  for (const locale of LOCALES) {
    console.log(`\n=== Meals ${locale} ===`);
    const dir = path.join(ROOT, "src/locales", locale);
    fs.mkdirSync(dir, { recursive: true });
    const existingPath = path.join(dir, "data.json");
    const existing = fs.existsSync(existingPath)
      ? JSON.parse(fs.readFileSync(existingPath, "utf8"))
      : null;
    const meals = [];
    for (let i = 0; i < english.ADHdityMeals.length; i++) {
      const prev = existing?.ADHdityMeals?.[i];
      const already =
        prev &&
        prev.sourceName === english.ADHdityMeals[i].name &&
        prev.name &&
        prev.name !== english.ADHdityMeals[i].name &&
        Array.isArray(prev.steps) &&
        prev.steps[0] &&
        prev.steps[0] !== english.ADHdityMeals[i].steps?.[0];
      meals.push(
        already ? prev : await translateMeal(english.ADHdityMeals[i], locale),
      );
      if ((i + 1) % 10 === 0 || i === english.ADHdityMeals.length - 1) {
        console.log(
          `  ${locale} meals ${i + 1}/${english.ADHdityMeals.length}${already ? " (resume)" : ""}`,
        );
        writeJson(path.join(dir, "data.json"), {
          ...english,
          ADHdityMeals: meals.concat(
            english.ADHdityMeals.slice(meals.length),
          ),
        });
      }
      await new Promise((r) => setTimeout(r, already ? 0 : 120));
    }
    const data = {
      ...english,
      ADHdityMeals: meals,
      ADHdityGroceryRuns: await translateRuns(
        english.ADHdityGroceryRuns,
        locale,
      ),
    };
    writeJson(path.join(dir, "data.json"), data);
    writeJson(path.join(dir, "recipe-details.json"), await translateDetails(details, locale));

    const translatedRecipes = [];
    for (const recipe of recipes) {
      const steps = Array.isArray(recipe.steps) ? recipe.steps : [];
      const fields = [
        recipe.title || recipe.name,
        recipe.description || recipe.summary || "",
        recipe.tip || "",
        ...steps.map((s) => (typeof s === "string" ? s : s?.text || "")),
      ];
      const translated = await translateBatch(fields, locale);
      translatedRecipes.push({
        ...recipe,
        title: recipe.title ? translated[0] : recipe.title,
        name: recipe.name ? translated[0] : recipe.name,
        description: recipe.description ? translated[1] : recipe.description,
        summary: recipe.summary ? translated[1] : recipe.summary,
        tip: recipe.tip ? translated[2] : recipe.tip,
        steps: steps.map((step, index) =>
          typeof step === "string"
            ? translated[3 + index]
            : { ...step, text: translated[3 + index] },
        ),
      });
    }
    writeJson(path.join(dir, "recipes-fallback.json"), translatedRecipes);
    console.log(`=== Done meals ${locale} ===`);
  }
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
