import fs from "node:fs";
const recipes = JSON.parse(fs.readFileSync("src/recipes-fallback.json"));
const pages = JSON.parse(fs.readFileSync("src/pages.json"));
const q = (s) =>
  s == null ? "null" : "'" + String(s).replaceAll("'", "''") + "'";
const j = (x) => q(JSON.stringify(x)) + "::jsonb";
let sql = `-- Audited public content only. Review project identity and take a private backup before applying.\n-- Idempotent: upserts supplied IDs, does not delete extra rows, users, or WordPress data.\nbegin;\ncreate table if not exists public.recipes (\n id integer primary key, name text not null, recipe_type text not null check(recipe_type in ('meat','vegan')),\n category text, emoji text, steps integer not null check(steps>=0), dishes integer not null check(dishes>=0),\n prep_min integer not null check(prep_min>=0), cook_min integer not null check(cook_min>=0),\n bad_brain_score integer not null check(bad_brain_score between 1 and 3),\n gluten_free boolean not null default false, lactose_free boolean not null default false,\n tags jsonb not null default '[]'::jsonb, adhd_note text, ingredients jsonb not null default '[]'::jsonb,\n instructions jsonb not null default '[]'::jsonb, tip text, servings integer, original_data jsonb not null\n);\ncreate table if not exists public.site_pages (\n wp_id bigint primary key, slug text not null unique, title text not null, content_html text not null default '',\n original_url text, seo_title text, seo_description text, imported_at timestamptz not null default now()\n);\n`;
const cols = [
  "id",
  "name",
  "recipe_type",
  "category",
  "emoji",
  "steps",
  "dishes",
  "prep_min",
  "cook_min",
  "bad_brain_score",
  "gluten_free",
  "lactose_free",
  "tags",
  "adhd_note",
  "ingredients",
  "instructions",
  "tip",
  "servings",
  "original_data",
];
for (const r of recipes) {
  const vals = [
    r.id,
    q(r.name),
    q(r.type),
    q(r.category),
    q(r.emoji),
    r.steps,
    r.dishes,
    r.prepMin,
    r.cookMin,
    r.badBrainScore,
    r.glutenFree,
    r.lactoseFree,
    j(r.tags),
    q(r.adhdNote),
    j(r.ingredients),
    j(r.instructions),
    q(r.tip),
    r.servings ?? "null",
    j(r),
  ];
  sql += `insert into public.recipes (${cols.join(",")}) values (${vals.join(",")}) on conflict (id) do update set ${cols
    .slice(1)
    .map((c) => `${c}=excluded.${c}`)
    .join(",")};\n`;
}
for (const p of pages) {
  const html = p.blocked
    ? "<h1>Membership</h1><p>Original membership service configuration is required.</p>"
    : p.html;
  sql += `insert into public.site_pages (wp_id,slug,title,content_html,original_url,seo_title,seo_description) values (${p.wp_id},${q(p.slug)},${q(p.title)},${q(html)},${q("https://adhdity.com" + p.path)},${q(p.title)},${q(p.description)}) on conflict (wp_id) do update set slug=excluded.slug,title=excluded.title,content_html=excluded.content_html,original_url=excluded.original_url,seo_title=excluded.seo_title,seo_description=excluded.seo_description;\n`;
}
for (const table of ["recipes", "site_pages"])
  sql += `alter table public.${table} enable row level security;\nrevoke all privileges on table public.${table} from public,anon,authenticated;\ngrant select on table public.${table} to anon,authenticated;\ndrop policy if exists "ADHDity public read" on public.${table};\ncreate policy "ADHDity public read" on public.${table} for select to anon,authenticated using(true);\n`;
sql += "commit;\n";
fs.writeFileSync("database/003-audited-public-content.sql", sql);
console.log(
  "Generated audited public content migration. No remote database changes made.",
);
