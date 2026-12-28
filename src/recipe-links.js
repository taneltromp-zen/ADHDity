export const RECIPES_PATH = "/25-easy-adhd-meals/";

/** Minutes from the label above the recipe title, such as "HOT MEAL • 5 MIN • 1 PAN". */
export function recipeMinutes(page) {
  const label = String(page.html || "").match(
    /adhdity-recipe__eyebrow">([^<]*)</,
  )?.[1];
  return Number(label?.match(/(\d+)\s*min/i)?.[1]) || null;
}

export function recipeName(page) {
  return String(page.displayTitle || page.title || "")
    .split("|")[0]
    .trim();
}

/** The next recipes in the same size group: quick bites or filling dinners. */
export function relatedRecipes(page, recipes, count = 4) {
  const dinner = (p) => recipeMinutes(p) > 10;
  const group = recipes.filter((p) => dinner(p) === dinner(page));
  const start = group.findIndex((p) => p.path === page.path);
  if (start < 0) return group.slice(0, count);
  return Array.from(
    { length: Math.min(count, group.length - 1) },
    (_, i) => group[(start + 1 + i) % group.length],
  );
}
