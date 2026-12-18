import fs from "node:fs";
import { withMetadata } from "./seo.mjs";
import { METHOD_PAGE } from "./method-page.mjs";
import { informationPages } from "../src/information-pages.js";
import sanitize from "sanitize-html";
import { load } from "cheerio";
const pages = JSON.parse(fs.readFileSync("source/pages.json"));
const media = JSON.parse(fs.readFileSync("docs/media-audit.json"));
const available = new Set(
  media.filter((x) => x.status === "downloaded").map((x) => x.path),
);
export function clean(html) {
  return sanitize(html, {
    allowedTags: [
      ...sanitize.defaults.allowedTags,
      "img",
      "input",
      "button",
      "section",
      "nav",
      "header",
      "footer",
      "label",
      "details",
      "summary",
    ],
    allowedAttributes: {
      "*": ["id", "class", "aria-label", "aria-labelledby", "aria-hidden"],
      label: ["for"],
      a: ["href", "title", "rel"],
      img: ["src", "alt", "width", "height", "loading"],
      input: ["type", "id"],
      button: ["type", "id", "data-step", "data-target"],
      li: ["data-single", "data-double"],
    },
    allowedSchemes: ["https", "mailto"],
    allowProtocolRelative: false,
    transformTags: {
      a: (tag, attrs) => {
        let href = attrs.href || "";
        if (href.startsWith("https://adhdity.com/"))
          href = new URL(href).pathname;
        if (href.startsWith("/easy-adhd-meals/"))
          href = href.replace("/easy-adhd-meals/", "/25-easy-adhd-meals/");
        return {
          tagName: tag,
          attribs: { ...attrs, href, rel: "noopener noreferrer" },
        };
      },
      img: (tag, attrs) => {
        let src = attrs.src || "";
        if (src.startsWith("https://adhdity.com/")) src = new URL(src).pathname;
        return {
          tagName: tag,
          attribs: { ...attrs, src, alt: attrs.alt || "", loading: "lazy" },
        };
      },
    },
  });
}
const output = pages.map((p) => {
  const $ = load(p.content_html);
  $("script,style,link,iframe,form,svg").remove();
  $('footer[aria-label="Footer links"]').remove();
  // The export flattened the cook overlay into the page. Rebuild it as a React component.
  const steps = $("[data-step]")
    .map((_, el) =>
      $(el)
        .text()
        .replace(/Start here/g, "")
        .trim()
        .replace(/^[^\p{L}]+/u, "")
        .trim(),
    )
    .get();
  const ingredients = $("#ingredientList li")
    .map((_, el) => ({
      single: $(el).attr("data-single") || $(el).text(),
      double: $(el).attr("data-double") || $(el).text(),
    }))
    .get();
  if (steps.length) {
    // Remove the flattened duplicate overlay while keeping authored recipe navigation.
    let h = $("body").html();
    h = h.replace(
      /(?:<!-- Cook Mode -->\s*)?(?:Cook mode|Quick mode)\s*<button[\s\S]*?id=["']exitCookModeBtn["'][\s\S]*?<\/button>[\s\S]*?id=["']cookNextBtn["'][\s\S]*?<\/button>/i,
      "",
    );
    $("body").html(h);
  }
  $('[data-target="rotationBox"]').parent().remove();
  $("[data-target]").each((_, el) => {
    const b = $(el),
      section = b.parent();
    b.replaceWith(`<summary>${b.text().trim()}</summary>`);
    section.replaceWith(`<details>${section.html()}</details>`);
  });
  $("button").each((_, el) => {
    const b = $(el),
      text = b.text().trim();
    if (!b.attr("id") && !b.attr("data-step")) {
      if (text === "Copy") b.attr("data-target", "copy");
      else if (text === "Listen") b.attr("data-target", "listen");
      else b.replaceWith(`<span>${text}</span>`);
    }
  });
  $("img").each((_, el) => {
    const im = $(el),
      url = im.attr("src") || "";
    if (url.includes("/wp-content/plugins/")) im.remove();
    else if (
      url.startsWith("https://adhdity.com/") &&
      !available.has(new URL(url).pathname)
    ) {
      im.replaceWith(
        `<p>Illustration unavailable: ${im.attr("alt") || "original media"}</p>`,
      );
    }
  });
  // Restore the semantic classes and wrappers expected by the owner's original CSS.
  let styleKind = "";
  if (steps.length) {
    styleKind = "adhdity-recipe";
    $("h1").addClass("adhdity-recipe__title");
    const hero = $("body").children("section").first();
    hero.addClass("adhdity-recipe__hero");
    const ctas = hero.children("button,a");
    if (ctas.length)
      ctas.wrapAll(
        '<div class="adhdity-recipe__ctaRow adhdity-recipe__ctaRow--top"></div>',
      );
    hero.children("p").addClass("adhdity-recipe__desc");
    hero
      .contents()
      .filter((_, node) => node.type === "text" && $(node).text().trim())
      .each((index, node) => {
        const text = $(node).text().trim();
        if (index === 0) {
          $(node).replaceWith(
            $('<span class="adhdity-recipe__eyebrow"></span>').text(
              text === text.toUpperCase() && /[A-Z]/.test(text)
                ? text.charAt(0) + text.slice(1).toLowerCase()
                : text,
            ),
          );
          return;
        }
        const marker = text.indexOf("Time");
        const sensory = marker >= 0 ? text.slice(0, marker) : text;
        if (sensory.trim()) {
          const wrap = $('<div class="adhdity-recipe__sensory"></div>');
          sensory
            .split(/\n|\s{2,}/)
            .map((s) => s.trim())
            .filter(Boolean)
            .forEach((s) => wrap.append($("<span></span>").text(s)));
          $(node).before(wrap);
        }
        if (marker >= 0) {
          const meta = text.slice(marker);
          const labels = ["Time", "Effort", "Cleanup", "Best for"];
          const grid = $('<div class="adhdity-recipe__gridmeta"></div>');
          labels.forEach((label, i) => {
            const start = meta.indexOf(label);
            if (start < 0) return;
            const next =
              i < labels.length - 1
                ? meta.indexOf(labels[i + 1], start + label.length)
                : -1;
            const value = meta
              .slice(start + label.length, next >= 0 ? next : undefined)
              .trim();
            const item = $('<div class="adhdity-meta"></div>');
            item.append(
              $('<span class="adhdity-meta__label"></span>').text(label),
            );
            item.append(
              $('<span class="adhdity-meta__value"></span>').text(value),
            );
            grid.append(item);
          });
          $(node).before(grid);
        }
        $(node).remove();
      });
    const ingredientSection = $("#ingredientList").closest("section");
    const ingredientHead = ingredientSection.children("h2,label");
    if (ingredientHead.length)
      ingredientHead.wrapAll('<div class="adhdity-panel__head"></div>');

    $("section").not(hero).addClass("adhdity-panel");
    $("#startCookModeBtn").addClass("adhdity-btn adhdity-btn--primary");
    $("#resetStepsBtn").addClass("adhdity-linkbtn");
    $("#ingredientList").addClass("adhdity-list");
    $("label").addClass("adhdity-toggle");
    $("ol").addClass("adhdity-detailList");
    $("details").addClass("adhdity-panel");
    $("summary").addClass("adhdity-accordion");
    $("[data-step]").each((index, el) => {
      const b = $(el);
      b.addClass("adhdity-step");
      const text = steps[index];
      b.empty();
      const row = $('<span class="adhdity-step__row"></span>');
      row.append(
        $('<span class="adhdity-step__num"></span>').text(String(index + 1)),
      );
      row.append($('<span class="adhdity-step__text"></span>').text(text));
      b.append(row);
    });
    const recipeNav = $('nav[aria-label="Recipe navigation"]');
    recipeNav.addClass("adhdity-recipe-nav");
    // The first and last recipe carry a bare "Previous / Start of list" text
    // node; drop it and give each real link an eyebrow and a title.
    recipeNav.contents().filter((_, n) => n.type === "text").remove();
    recipeNav.find("a").each((_, el) => {
      const a = $(el);
      const lines = a
        .text()
        .split("\n")
        .map((t) => t.trim())
        .filter(Boolean);
      const direction = lines.shift() || "";
      a.addClass("adhdity-recipe-nav__item")
        .toggleClass("adhdity-recipe-nav__item--prev", direction === "Previous")
        .empty()
        .append(
          $('<span class="adhdity-recipe-nav__eyebrow"></span>').text(direction),
          $('<span class="adhdity-recipe-nav__title"></span>').text(
            lines.join(" "),
          ),
        );
    });
    $("body").wrapInner('<div class="adhdity-recipe__shell"></div>');
  } else if (
    [
      "25-easy-adhd-meals",
      "executive-dysfunction-meals",
      "3-ingredient-meals",
      "5-minute-meals",
      "adhd-breakfast-ideas",
    ].includes(p.slug)
  ) {
    styleKind = "adhdity-seo";
    const root = $("body").children("section").first();
    root.addClass("seo-wrap");
    const crumbName = String(p.title || "")
      .replace(/\s*[|–-]\s*ADHDity\s*$/i, "")
      .trim();
    if (crumbName)
      $("body").prepend(
        `<nav class="breadcrumbs" aria-label="Breadcrumb"><ol class="breadcrumbs__list"><li class="breadcrumbs__item"><a href="/">Home</a></li><li class="breadcrumbs__item"><span aria-current="page">${crumbName}</span></li></ol></nav>`,
      );
    root.children("header").addClass("seo-hero");
    root.find("section").addClass("seo-section");
    $("article").addClass("seo-card");
    $("section").each((_, el) => {
      const articles = $(el).children("article");
      if (articles.length > 1) articles.wrapAll('<div class="seo-grid"></div>');
    });
    $("header a").addClass("seo-btn seo-btn--ghost");
    // ReadAloud supplies one aligned control; the old fixed WP button duplicates it.
    $("#seoSpeechBtn").remove();
    const recipeLinks = $("#meal-list").children("a");
    if (recipeLinks.length) {
      recipeLinks
        .addClass("recipe-directory-card")
        .wrapAll('<div class="recipe-directory-grid"></div>');
      $("#meal-list")
        .children("span")
        .wrapAll('<div class="recipe-directory-tags"></div>');
      $(".seo-hero").after($("#meal-list"));
      const ICONS = [
        [/egg/i, "1f95a"], [/cheese|quesadilla/i, "1f9c0"], [/yogurt|milk/i, "1f95b"],
        [/peanut|apple/i, "1f95c"], [/tuna|fish|salmon/i, "1f41f"], [/tomato/i, "1f345"],
        [/rice/i, "1f35a"], [/pasta|noodle|spaghetti/i, "1f35d"], [/potato|hash/i, "1f954"],
        [/bacon|ham|sausage/i, "1f953"], [/chicken|turkey/i, "1f357"], [/beef|burger/i, "1f969"],
        [/bean|lentil|chickpea/i, "1fad8"], [/spinach|broccoli|veg|salad|avocado/i, "1f966"],
        [/toast|wrap|bread|sandwich|roll|crackers|oats/i, "1f35e"],
      ];
      recipeLinks.each((_, el) => {
        const title = $(el).find("h3").text();
        const hit = ICONS.find(([re]) => re.test(title));
        $(el).prepend(
          `<img class="recipe-directory-card__icon" src="/wp-content/emoji/${hit ? hit[1] : "1f35a"}.svg" alt="" width="36" height="36" loading="lazy">`,
        );
      });
    }
    const HERO_ICON = {
      "5-minute-meals": "timer",
      "adhd-breakfast-ideas": "egg-fried",
      "executive-dysfunction-meals": "battery",
      "3-ingredient-meals": "basket",
      "25-easy-adhd-meals": "checklist",
    }[p.slug];
    if (HERO_ICON)
      $(".seo-hero").prepend(
        `<img class="hero-icon" src="/wp-content/icons/${HERO_ICON}.svg" alt="" width="56" height="56">`,
      );
    // Long explanatory sections sit behind one disclosure; the meal list and FAQ stay open.
    const extra = $(".seo-wrap > section.seo-section")
      .not("#meal-list, #faq")
      .filter((_, el) => !/Need more than/i.test($(el).find("h2").first().text()));
    if (extra.length > 2) {
      extra.first().before(
        '<details class="seo-more"><summary>Why these meals work, and how to use them</summary></details>',
      );
      $(".seo-more").append(extra);
    }
  } else if (p.slug === "support") {
    styleKind = "ar-support";
    $('section[aria-labelledby="arSupportTitle"]').addClass("ar-support__wrap");
    $("#arSupportTitle").addClass("ar-support__title");
    $("header").addClass("ar-support__head");
    $("header p").addClass("ar-support__sub");
    $("article").addClass("ar-supportcard");
    $("#arRecipeTitle").addClass("ar-supportcard__title");
    $('a[href^="mailto:"]').addClass("ar-supportbtn ar-supportbtn--primary");
  } else if (p.slug === "about") {
    styleKind = "original-about";
    $('section[aria-labelledby="arWhyTitle"]').addClass("ar-whw-section");
    $("#arWhyTitle").addClass("ar-whw-section__title");
    $("img").addClass("ar-story-intro__img");
  } else if (p.slug === "method") {
    styleKind = "original-method";
    $("body").html(METHOD_PAGE);
  }
  $("h1").first().wrap('<div class="page-title-row"></div>');
  $(".page-title-row").append('<div class="page-title-actions"></div>');
  let html = clean($("body").html());
  const path = new URL(p.url).pathname;
  return withMetadata({
    wp_id: p.wp_id,
    path,
    slug: p.slug,
    title: p.title,
    description: p.seo?.rank_math_description || "",
    html:
      p.slug.startsWith("membership-") ||
      ["password-reset", "thank-you"].includes(p.slug)
        ? ""
        : html,
    steps,
    ingredients,
    styleKind,
    blocked:
      p.slug.startsWith("membership-") ||
      ["password-reset", "thank-you"].includes(p.slug),
  });
});
fs.writeFileSync("src/pages.json", JSON.stringify(output));
fs.writeFileSync(
  "src/analytics-paths.json",
  JSON.stringify([
    ...output.map((p) => p.path),
    ...informationPages.map((p) => p.path),
    "/games/foureyes/",
    "/rotation/",
  ]),
);
fs.writeFileSync(
  "docs/route-inventory.json",
  JSON.stringify(
    output.map(({ html: _html, steps, ingredients: _ingredients, ...p }) => ({
      ...p,
      recipeSteps: steps.length,
    })),
    null,
    2,
  ),
);
console.log(
  `Prepared ${output.length} pages; ${output.filter((x) => x.steps.length).length} cook modes.`,
);
