import fs from "node:fs";
const catalog = JSON.parse(fs.readFileSync("src/wordpress-tool/data.json"));
// Keep the historical import stable; additions have their own data-only seed.
const data = { ...catalog, ADHdityMeals: catalog.ADHdityMeals.slice(0, 391) };
// Historical baseline stays intact; the targeted safety correction is in 006.
const legacyEgg = data.ADHdityMeals.find(
  (meal) => meal.name === "Quick Egg Salad Mash",
);
legacyEgg.steps = [...legacyEgg.steps];
legacyEgg.steps[0] =
  "Hard-boil 2 eggs (or microwave them in water 8 min, peel).";
legacyEgg.time = "9 min";
const sql = `-- Published ingredient tool content only. No WordPress users, forms, logs or credentials.
BEGIN;
CREATE TABLE IF NOT EXISTS public.ingredient_meals (
  name text PRIMARY KEY,
  source_order integer NOT NULL UNIQUE,
  ingredients text[] NOT NULL CHECK (cardinality(ingredients) BETWEEN 1 AND 2),
  vibe text NOT NULL,
  mode text NOT NULL,
  steps text[] NOT NULL CHECK (cardinality(steps) > 0),
  tip text NOT NULL,
  cleanup text NOT NULL,
  time text NOT NULL
);
CREATE TABLE IF NOT EXISTS public.ingredient_grocery_runs (
  source_order integer PRIMARY KEY,
  meal text NOT NULL UNIQUE,
  items jsonb NOT NULL CHECK (jsonb_typeof(items) = 'array' AND jsonb_array_length(items) > 0),
  total text NOT NULL,
  vibe text NOT NULL,
  steps text[] NOT NULL CHECK (cardinality(steps) > 0),
  tip text NOT NULL,
  cleanup text NOT NULL,
  time text NOT NULL
);
ALTER TABLE public.ingredient_meals ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ingredient_grocery_runs ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.ingredient_meals, public.ingredient_grocery_runs FROM PUBLIC, anon, authenticated;
GRANT SELECT ON public.ingredient_meals, public.ingredient_grocery_runs TO anon, authenticated;
DO $policies$ BEGIN
IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND tablename='ingredient_meals' AND policyname='published_ingredient_meals') THEN
  CREATE POLICY published_ingredient_meals ON public.ingredient_meals FOR SELECT TO anon, authenticated USING (true);
END IF;
IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND tablename='ingredient_grocery_runs' AND policyname='published_ingredient_grocery_runs') THEN
  CREATE POLICY published_ingredient_grocery_runs ON public.ingredient_grocery_runs FOR SELECT TO anon, authenticated USING (true);
END IF;
END $policies$;
INSERT INTO public.ingredient_meals (name, source_order, ingredients, vibe, mode, steps, tip, cleanup, time)
SELECT name, source_order, ingredients, vibe, mode, steps, tip, cleanup, time
FROM jsonb_to_recordset($meals$${JSON.stringify(data.ADHdityMeals.map((m, source_order) => ({ ...m, source_order })))}$meals$::jsonb)
AS x(name text, source_order integer, ingredients text[], vibe text, mode text, steps text[], tip text, cleanup text, time text)
ON CONFLICT (name) DO UPDATE SET source_order=EXCLUDED.source_order, ingredients=EXCLUDED.ingredients, vibe=EXCLUDED.vibe, mode=EXCLUDED.mode, steps=EXCLUDED.steps, tip=EXCLUDED.tip, cleanup=EXCLUDED.cleanup, time=EXCLUDED.time;
INSERT INTO public.ingredient_grocery_runs (source_order, meal, items, total, vibe, steps, tip, cleanup, time)
SELECT source_order, meal, items, total, vibe, steps, tip, cleanup, time
FROM jsonb_to_recordset($runs$${JSON.stringify(data.ADHdityGroceryRuns.map((m, source_order) => ({ ...m, source_order })))}$runs$::jsonb)
AS x(source_order integer, meal text, items jsonb, total text, vibe text, steps text[], tip text, cleanup text, time text)
ON CONFLICT (source_order) DO UPDATE SET meal=EXCLUDED.meal, items=EXCLUDED.items, total=EXCLUDED.total, vibe=EXCLUDED.vibe, steps=EXCLUDED.steps, tip=EXCLUDED.tip, cleanup=EXCLUDED.cleanup, time=EXCLUDED.time;
COMMIT;
`;
fs.writeFileSync("database/004-original-ingredient-tool.sql", sql);
console.log(
  "Generated migration:",
  data.ADHdityMeals.length,
  "meals,",
  data.ADHdityGroceryRuns.length,
  "grocery runs.",
);

const addedRows = catalog.ADHdityMeals.slice(391, 491).map((meal, index) => ({
  ...meal,
  source_order: 391 + index,
}));
fs.writeFileSync(
  "database/005-community-inspired-meals.sql",
  `-- Add reviewed published meal ideas. Existing recipes, policies and grants stay intact.
BEGIN;
INSERT INTO public.ingredient_meals (name, source_order, ingredients, vibe, mode, steps, tip, cleanup, time)
SELECT name, source_order, ingredients, vibe, mode, steps, tip, cleanup, time
FROM jsonb_to_recordset($recipes$${JSON.stringify(addedRows)}$recipes$::jsonb)
AS x(name text, source_order integer, ingredients text[], vibe text, mode text, steps text[], tip text, cleanup text, time text)
ON CONFLICT (name) DO NOTHING;
COMMIT;
`,
);
console.log("Generated additive seed:", addedRows.length, "meals.");

const latestRows = catalog.ADHdityMeals.slice(491, 541).map((meal, index) => ({
  ...meal,
  source_order: 491 + index,
}));
const safeEgg = JSON.parse(
  fs.readFileSync("src/wordpress-tool/data.json"),
).ADHdityMeals.find((meal) => meal.name === "Quick Egg Salad Mash");
fs.writeFileSync(
  "database/006-fifty-more-meals.sql",
  `-- 50 additional published preparations and a targeted whole-egg microwave correction.
BEGIN;
INSERT INTO public.ingredient_meals (name, source_order, ingredients, vibe, mode, steps, tip, cleanup, time)
SELECT name, source_order, ingredients, vibe, mode, steps, tip, cleanup, time
FROM jsonb_to_recordset($recipes$${JSON.stringify(latestRows)}$recipes$::jsonb)
AS x(name text, source_order integer, ingredients text[], vibe text, mode text, steps text[], tip text, cleanup text, time text)
ON CONFLICT (name) DO NOTHING;
UPDATE public.ingredient_meals SET steps = ARRAY(SELECT jsonb_array_elements_text($steps$${JSON.stringify(safeEgg.steps)}$steps$::jsonb)), time = '16 min'
WHERE name = 'Quick Egg Salad Mash' AND source_order = 214;
COMMIT;
`,
);
console.log("Generated latest additive seed:", latestRows.length, "meals.");

const hundredRows = catalog.ADHdityMeals.slice(541).map((meal, index) => ({
  ...meal,
  source_order: 541 + index,
}));
fs.writeFileSync(
  "database/007-hundred-more-meals.sql",
  `-- 100 additional reviewed published meal ideas. Data only; existing rows and privileges remain unchanged.
BEGIN;
INSERT INTO public.ingredient_meals (name, source_order, ingredients, vibe, mode, steps, tip, cleanup, time)
SELECT name, source_order, ingredients, vibe, mode, steps, tip, cleanup, time
FROM jsonb_to_recordset($recipes$${JSON.stringify(hundredRows)}$recipes$::jsonb)
AS x(name text, source_order integer, ingredients text[], vibe text, mode text, steps text[], tip text, cleanup text, time text)
ON CONFLICT (name) DO NOTHING;
COMMIT;
`,
);
console.log("Generated further additive seed:", hundredRows.length, "meals.");
