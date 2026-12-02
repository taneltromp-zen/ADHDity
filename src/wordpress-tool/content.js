const mealFields = [
  "name",
  "ingredients",
  "vibe",
  "mode",
  "steps",
  "tip",
  "cleanup",
  "time",
];
const runFields = [
  "meal",
  "items",
  "total",
  "vibe",
  "steps",
  "tip",
  "cleanup",
  "time",
];
function canonicalRows(rows, fields) {
  if (!Array.isArray(rows)) return null;
  return rows.map((row) =>
    Object.fromEntries(fields.map((field) => [field, row[field]])),
  );
}
export function validateOriginalContent(meals, runs, fallback) {
  const normalizedMeals = canonicalRows(meals, mealFields);
  const normalizedRuns = canonicalRows(runs, runFields);
  // Accept only the complete audited content version, including food-safety fixes.
  // Changes to public content must pass the same source review before release.
  if (
    JSON.stringify(normalizedMeals) !==
      JSON.stringify(canonicalRows(fallback.ADHdityMeals, mealFields)) ||
    JSON.stringify(normalizedRuns) !==
      JSON.stringify(canonicalRows(fallback.ADHdityGroceryRuns, runFields))
  )
    return null;
  return { ADHdityMeals: normalizedMeals, ADHdityGroceryRuns: normalizedRuns };
}
export async function loadOriginalContent(
  fallback,
  { url, key, request = fetch, timeout = 2000 } = {},
) {
  if (url && key) {
    try {
      const options = {
        headers: { apikey: key },
        signal: AbortSignal.timeout(timeout),
      };
      const [mealsResponse, runsResponse] = await Promise.all([
        request(
          url +
            "/rest/v1/ingredient_meals?select=" +
            mealFields.join(",") +
            "&order=source_order",
          options,
        ),
        request(
          url +
            "/rest/v1/ingredient_grocery_runs?select=" +
            runFields.join(",") +
            "&order=source_order",
          options,
        ),
      ]);
      if (!mealsResponse.ok || !runsResponse.ok)
        throw Error("Content unavailable");
      const content = validateOriginalContent(
        await mealsResponse.json(),
        await runsResponse.json(),
        fallback,
      );
      if (content) return { content, source: "supabase" };
    } catch {
      /* The audited local content also works when offline or during an outage. */
    }
  }
  return { content: structuredClone(fallback), source: "bundled" };
}
