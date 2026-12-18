import fs from "node:fs";
import { loadEnv } from "vite";
import { validateRecipes } from "../src/data.js";
const env = { ...loadEnv("production", process.cwd(), ""), ...process.env };
const url = env.VITE_SUPABASE_URL;
const key = env.VITE_SUPABASE_PUBLISHABLE_KEY;
if (url !== "https://gnqqxtqpsryejvtitwqz.supabase.co" || !key)
  throw Error(
    "Configure the intended Supabase URL and publishable key in environment settings. No credentials are printed.",
  );
const results = {
  checkedAt: new Date().toISOString(),
  project: url,
  rls: "NOT VERIFIED: run database/004-verify.sql with authorized administrative access",
  tables: {},
};
for (const [table, expected, select] of [
  [
    "recipes",
    30,
    "id,name,recipe_type,category,emoji,steps,dishes,prep_min,cook_min,bad_brain_score,gluten_free,lactose_free,tags,adhd_note,ingredients,instructions,tip,servings",
  ],
  ["site_pages", 50, "wp_id,slug,title,original_url,seo_title,seo_description"],
]) {
  const response = await fetch(`${url}/rest/v1/${table}?select=${select}`, {
    headers: { apikey: key, Prefer: "count=exact" },
    signal: AbortSignal.timeout(20000),
  });
  if (!response.ok)
    throw Error(
      `${table} request failed with status ${response.status}; credentials and response body withheld.`,
    );
  const data = await response.json();
  const count = Number(response.headers.get("content-range")?.split("/")[1]);
  if (count !== expected || data.length !== expected)
    throw Error(
      `${table}: expected ${expected} rows, received ${data.length}, count header ${count}`,
    );
  if (table === "recipes") {
    validateRecipes(data);
    const local = JSON.parse(fs.readFileSync("src/recipes-fallback.json"));
    if (
      data.some(
        (r) =>
          JSON.stringify(r.instructions) !==
          JSON.stringify(local.find((l) => l.id === r.id)?.instructions),
      )
    )
      throw Error(
        "Remote safety instructions differ from audited recipes; apply reviewed migration first.",
      );
  }
  if (table === "site_pages") {
    const local = JSON.parse(fs.readFileSync("src/pages.json"));
    if (
      local.some(
        (p) =>
          !data.some(
            (r) =>
              r.wp_id === p.wp_id &&
              r.original_url === "https://adhdity.com" + p.path,
          ),
      )
    )
      throw Error("Page URLs differ from source inventory");
  }
  results.tables[table] = {
    count,
    publicRead: true,
    selectedColumnsVerified: true,
  };
}
fs.writeFileSync(
  "docs/remote-verification.json",
  JSON.stringify(results, null, 2),
);
console.log(JSON.stringify(results, null, 2));
