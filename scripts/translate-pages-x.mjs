/**
 * Translate editorial pages with google-translate-api-x.
 * Usage: node scripts/translate-pages-x.mjs [fr|de|es...]
 */
import fs from "node:fs";
import path from "node:path";
import { load } from "cheerio";
import { translate } from "google-translate-api-x";

const ROOT = process.cwd();
const asked = process.argv.slice(2).filter((x) => ["fr", "de", "es"].includes(x));
const LOCALES = asked.length ? asked : ["es"]; // fr/de pages already generated

function writeJson(file, value) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, JSON.stringify(value, null, 2) + "\n");
}

async function translateBatch(texts, locale) {
  const input = texts.map((t) => String(t ?? ""));
  if (!input.length) return [];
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
        for (const [token, value] of maps[index].protectedMap) {
          text = text.split(token).join(value);
        }
        return text;
      });
    } catch (error) {
      console.warn(`page batch fail (${locale}):`, error.message);
      await new Promise((r) => setTimeout(r, 800 * (attempt + 1)));
    }
  }
  return input;
}

async function translateHtml(html, locale) {
  if (!html) return html;
  const $ = load(html, { decodeEntities: false });
  const nodes = [];
  $("*")
    .contents()
    .each((_, node) => {
      if (node.type === "text" && String(node.data || "").trim()) nodes.push(node);
    });
  const attrs = [];
  $("[alt],[aria-label],[title],[placeholder]").each((_, el) => {
    for (const attr of ["alt", "aria-label", "title", "placeholder"]) {
      const value = $(el).attr(attr);
      if (value?.trim()) attrs.push({ el, attr, value });
    }
  });
  const chunkSize = 40;
  for (let i = 0; i < nodes.length; i += chunkSize) {
    const slice = nodes.slice(i, i + chunkSize);
    const translated = await translateBatch(
      slice.map((n) => n.data),
      locale,
    );
    slice.forEach((node, index) => {
      node.data = translated[index];
    });
    await new Promise((r) => setTimeout(r, 60));
  }
  for (let i = 0; i < attrs.length; i += chunkSize) {
    const slice = attrs.slice(i, i + chunkSize);
    const translated = await translateBatch(
      slice.map((a) => a.value),
      locale,
    );
    slice.forEach((job, index) => {
      $(job.el).attr(job.attr, translated[index]);
    });
  }
  if (!/^\s*<html/i.test(html)) {
    return $("body").length ? $("body").html() || $.root().html() : $.root().html();
  }
  return $.root().html();
}

async function translatePage(page, locale) {
  const meta = await translateBatch(
    [page.title, page.displayTitle || "", page.description || ""],
    locale,
  );
  const steps = Array.isArray(page.steps)
    ? await translateBatch(page.steps, locale)
    : page.steps;
  let ingredients = page.ingredients;
  if (Array.isArray(page.ingredients)) {
    const singles = page.ingredients.map((item) =>
      typeof item === "string" ? item : item?.single || item?.name || "",
    );
    const doubles = page.ingredients.map((item) =>
      typeof item === "object" && item?.double ? item.double : "",
    );
    const tSingle = await translateBatch(singles, locale);
    const tDouble = await translateBatch(doubles, locale);
    ingredients = page.ingredients.map((item, index) => {
      if (typeof item === "string") return tSingle[index];
      return {
        ...item,
        single: item.single ? tSingle[index] : item.single,
        double: item.double ? tDouble[index] : item.double,
        name: item.name ? tSingle[index] : item.name,
      };
    });
  }
  return {
    ...page,
    title: meta[0],
    displayTitle: page.displayTitle ? meta[1] : page.displayTitle,
    description: page.description ? meta[2] : page.description,
    steps,
    ingredients,
    html: page.html ? await translateHtml(page.html, locale) : page.html,
  };
}

async function main() {
  const pages = JSON.parse(
    fs.readFileSync(path.join(ROOT, "src/pages.json"), "utf8"),
  );
  for (const locale of LOCALES) {
    console.log(`\n=== Pages ${locale} ===`);
    const dir = path.join(ROOT, "src/locales", locale);
    const existingPath = path.join(dir, "pages.json");
    const existing = fs.existsSync(existingPath)
      ? JSON.parse(fs.readFileSync(existingPath, "utf8"))
      : [];
    const out = Array.isArray(existing) ? existing.slice() : [];
    for (let i = 0; i < pages.length; i++) {
      const prev = out[i];
      const already =
        prev &&
        prev.path === pages[i].path &&
        prev.title &&
        prev.title !== pages[i].title &&
        prev.html &&
        prev.html !== pages[i].html;
      if (already) {
        console.log(`  ${locale} pages ${i + 1}/${pages.length} (resume)`);
        continue;
      }
      out[i] = await translatePage(pages[i], locale);
      console.log(`  ${locale} pages ${i + 1}/${pages.length}`);
      if ((i + 1) % 5 === 0) writeJson(existingPath, out.slice(0, i + 1));
      await new Promise((r) => setTimeout(r, 120));
    }
    writeJson(path.join(dir, "pages.json"), out.slice(0, pages.length));
    console.log(`=== Done pages ${locale} ===`);
  }
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
