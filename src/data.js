import fallback from "./recipes-fallback.json" with { type: "json" };
export const LOCAL_RECIPES = fallback;
export function normalize(x) {
  const r = {
    id: x.id,
    name: x.name,
    type: x.recipe_type ?? x.type,
    emoji: x.emoji ?? "🍽️",
    category: x.category ?? "",
    steps: x.steps,
    dishes: x.dishes,
    prepMin: x.prep_min ?? x.prepMin,
    cookMin: x.cook_min ?? x.cookMin,
    badBrainScore: x.bad_brain_score ?? x.badBrainScore,
    glutenFree: x.gluten_free ?? x.glutenFree,
    lactoseFree: x.lactose_free ?? x.lactoseFree,
    ingredients: x.ingredients,
    instructions: x.instructions,
    adhdNote: x.adhd_note ?? x.adhdNote,
    tip: x.tip ?? "",
    tags: x.tags ?? [],
    servings: x.servings,
  };
  if (
    !Number.isInteger(r.id) ||
    typeof r.name !== "string" ||
    !["meat", "vegan"].includes(r.type) ||
    ![r.steps, r.dishes, r.prepMin, r.cookMin].every(
      (v) => Number.isFinite(v) && v >= 0,
    ) ||
    ![1, 2, 3].includes(r.badBrainScore) ||
    ![r.glutenFree, r.lactoseFree].every((v) => typeof v === "boolean") ||
    ![r.ingredients, r.instructions].every(
      (a) =>
        Array.isArray(a) && a.length && a.every((v) => typeof v === "string"),
    )
  )
    throw Error("Invalid recipe data");
  // Local audited instructions override these IDs until the remote safety patch is verified.
  const audited = fallback.find((v) => v.id === r.id);
  if (audited && audited.name === r.name) {
    r.instructions = audited.instructions;
    r.adhdNote = audited.adhdNote;
    r.tip = audited.tip;
  }
  return r;
}
export function validateRecipes(rows) {
  if (
    !Array.isArray(rows) ||
    rows.length !== 30 ||
    new Set(rows.map((x) => x.id)).size !== 30
  )
    throw Error("Expected 30 unique recipes");
  return rows.map(normalize);
}
export function nextRecipe(
  recipes,
  excluded = [],
  previousId = null,
  random = Math.random,
) {
  const unseen = recipes.filter((r) => !excluded.includes(r.id));
  const pool = unseen.length
    ? unseen
    : recipes.filter((r) => recipes.length === 1 || r.id !== previousId);
  return pool.length ? pool[Math.floor(random() * pool.length)] : null;
}
export function ingredientMatches(recipe, foods) {
  return foods.every((food) =>
    recipe.ingredients.some((i) => i.toLowerCase().includes(food)),
  );
}
export function readList() {
  try {
    const a = JSON.parse(localStorage.getItem("adhdity-grocery") || "[]");
    return Array.isArray(a)
      ? a.filter((x) => typeof x === "string").slice(0, 500)
      : [];
  } catch {
    return [];
  }
}
