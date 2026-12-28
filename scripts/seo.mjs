import { load } from "cheerio";
import { recipeMinutes } from "../src/recipe-links.js";
import {
  DEFAULT_LOCALE,
  localePath,
  ORIGIN as SITE_ORIGIN,
  stripLocale,
  SUPPORTED_LOCALES,
} from "../src/i18n/index.js";

export const ORIGIN = SITE_ORIGIN;
export const HOME_TITLE =
  "ADHDity Meal Rescue | Low-Energy Meals for ADHD & Autism";
export const HOME_DESCRIPTION =
  "Too tired to decide what to eat? Pick 1–2 foods you have. Find a simple meal, save familiar favourites, or choose no-heat and fewer-dish options.";

const OG_LOCALE = {
  en: "en_US",
  fr: "fr_FR",
  de: "de_DE",
  es: "es_ES",
};

const RECIPE_LABEL = {
  en: "Recipe",
  fr: "Recette",
  de: "Rezept",
  es: "Receta",
};

const descriptions = {
  "/": HOME_DESCRIPTION,
  "/about/":
    "Meet ADHDity, a meal finder created by an ADHD parent to make cooking easier on low-energy days, with familiar foods and fewer dinner decisions.",
  "/support/":
    "Support ADHDity or contact the creator. Share a recipe, ask for help, or help keep simple meal ideas available for low-energy days.",
  "/method/":
    "How ADHDity labels recipes by steps, preparation and cleanup, so you can choose a meal that fits the energy you have today.",
  "/25-easy-adhd-meals/":
    "Explore easy ADHD meal ideas with ingredients, short instructions and practical cooking tips for days when deciding what to eat feels difficult.",
  "/3-ingredient-meals/":
    "Only a few ingredients and little energy? Explore three-ingredient meal ideas with short instructions and familiar foods.",
  "/5-minute-meals/":
    "Need food fast without a long recipe? Explore five-minute meal ideas with familiar ingredients and clear steps. Times are estimates.",
  "/adhd-breakfast-ideas/":
    "Breakfast feels like too much? Find simple ADHD breakfast ideas with familiar foods, little preparation and short instructions for tired mornings.",
  "/executive-dysfunction-meals/":
    "Hungry but stuck on starting? Explore executive dysfunction meal ideas with familiar ingredients, short steps and less preparation.",
};
const titles = {
  "/": HOME_TITLE,
  "/about/": "About ADHDity | Made for Low-Energy Cooking",
  "/support/": "Support & Contact | ADHDity",
  "/method/": "How ADHDity Chooses Meals | Our Method",
  "/25-easy-adhd-meals/": "25 Easy ADHD Meals for Low-Energy Days | ADHDity",
  "/3-ingredient-meals/": "3-Ingredient Meals for Low-Energy ADHD Days | ADHDity",
  "/5-minute-meals/": "5-Minute Meals for ADHD Brains | ADHDity",
  "/adhd-breakfast-ideas/": "ADHD Breakfast Ideas for Tired Mornings | ADHDity",
  "/executive-dysfunction-meals/":
    "Executive Dysfunction Meals: Low-Effort Ideas | ADHDity",
};

const PRODUCT_KEYWORDS = [
  "ADHDity",
  "ADHDity Meal Rescue",
  "ADHD meal finder",
  "low-energy meals",
  "executive dysfunction meals",
  "ADHD cooking",
];

// Breadcrumb and step names in the language of the page.
const LABELS = {
  en: { home: "Home", recipes: "Recipes", step: "Step" },
  fr: { home: "Accueil", recipes: "Recettes", step: "Étape" },
  de: { home: "Startseite", recipes: "Rezepte", step: "Schritt" },
  es: { home: "Inicio", recipes: "Recetas", step: "Paso" },
};
const GUIDES = [
  "/25-easy-adhd-meals/",
  "/3-ingredient-meals/",
  "/5-minute-meals/",
  "/adhd-breakfast-ideas/",
  "/executive-dysfunction-meals/",
];

const compact = (s) => s.replace(/\s+/g, " ").trim();
function limit(s, max = 158) {
  s = compact(s);
  if (s.length <= max) return s;
  return s.slice(0, max - 1).replace(/\s+\S*$/, "") + "…";
}

function cleanBrand(value) {
  return String(value || "")
    .replace(/__MARQUE_\d+__/g, "ADHDity")
    .replace(/__MARCA_\d+__/g, "ADHDity")
    .replace(/__BRAND_\d+__/g, "ADHDity");
}

export function withMetadata(page, locale = DEFAULT_LOCALE) {
  const $ = load(page.html || ""),
    name = compact($("h1").first().text()) || cleanBrand(page.title).split("|")[0].trim();
  const recipeLabel = RECIPE_LABEL[locale] || RECIPE_LABEL.en;
  const pageTitle = cleanBrand(page.title);
  const pageDescription = cleanBrand(page.description || "");
  // EN keeps curated SEO titles/descriptions; locales keep translated page copy.
  const minutes = page.steps?.length ? recipeMinutes(page) : null;
  const title = minutes
    ? `${name} ${recipeLabel} (${minutes} Min) | ADHDity`
    : locale === DEFAULT_LOCALE
      ? titles[page.path] ||
        pageTitle ||
        (page.steps?.length ? `${name} ${recipeLabel} | ADHDity` : name)
      : pageTitle ||
        titles[page.path] ||
        (page.steps?.length ? `${name} ${recipeLabel} | ADHDity` : name);
  let intro = compact($("p").first().text());
  const clearSummaries = {
    "egg-toast-melt": "Warm egg and melted cheese on toast.",
    "cheesy-tortilla-wrap-adhdity":
      "A warm tortilla folded around melted cheese.",
    "cheese-wrap": "A warm wrap with melted cheese.",
    "yogurt-honey-crunch": "Cold yogurt with honey and a crunchy topping.",
    "crackers-cheese-plate":
      "Crackers, cheese and fruit served as a cold snack plate.",
    "turkey-cheese-roll":
      "Ready-to-eat turkey wrapped around cheese, without cooking.",
    "banana-peanut-butter":
      "Banana topped with peanut butter, without cooking.",
    "sloppy-joe-pan": "Saucy ground beef served on toasted buns.",
    "creamy-chicken-veggie-pasta":
      "Pasta, chicken and vegetables with a cream cheese sauce.",
  };
  if (locale === DEFAULT_LOCALE) {
    intro = clearSummaries[page.slug] || intro;
  }
  const fallbackDescription = page.blocked
    ? "Manage ADHDity Premium access or get help with your purchase. Use the official checkout and activation page."
    : page.steps?.length
      ? `${name}: ${intro} Ingredients and ${page.steps.length} clear steps for low-energy cooking.`
      : `${name}. ${intro}`;
  const description =
    locale === DEFAULT_LOCALE
      ? descriptions[page.path] || pageDescription || fallbackDescription
      : pageDescription || descriptions[page.path] || fallbackDescription;
  return {
    ...page,
    displayTitle: page.steps?.length
      ? `${name} | ADHDity`
      : cleanBrand(page.displayTitle || page.title),
    title: cleanBrand(title),
    description: limit(cleanBrand(description)),
  };
}

export function hreflangLinks(path = "/", { escape } = {}) {
  const esc =
    escape ||
    ((s) =>
      String(s)
        .replaceAll("&", "&amp;")
        .replaceAll("<", "&lt;")
        .replaceAll('"', "&quot;"));
  const base = stripLocale(path);
  let html = "";
  for (const locale of SUPPORTED_LOCALES) {
    html += `<link rel="alternate" hreflang="${locale}" href="${esc(ORIGIN + localePath(locale, base))}">`;
  }
  html += `<link rel="alternate" hreflang="x-default" href="${esc(ORIGIN + localePath(DEFAULT_LOCALE, base))}">`;
  return html;
}

export function structuredData(page, locale = DEFAULT_LOCALE) {
  if (page.blocked) return null;
  const url = ORIGIN + localePath(locale, page.path),
    labels = LABELS[locale] || LABELS.en,
    name = (page.steps?.length ? page.displayTitle : page.title)
      .split("|")[0]
      .trim();
  const graph = [
    {
      "@type": "Organization",
      "@id": ORIGIN + "/#organization",
      name: "ADHDity",
      alternateName: "ADHDity Meal Rescue",
      url: ORIGIN + "/",
      logo: ORIGIN + "/apple-touch-icon.png?v=transparent-2",
      email: "info@adhdity.com",
      knowsAbout: PRODUCT_KEYWORDS,
      contactPoint: {
        "@type": "ContactPoint",
        contactType: "customer support",
        email: "info@adhdity.com",
        url: ORIGIN + "/support/",
        availableLanguage: ["en", "fr", "de", "es"],
      },
      address: {
        "@type": "PostalAddress",
        addressCountry: "EE",
      },
    },
    {
      "@type": "WebSite",
      "@id": ORIGIN + "/#website",
      name: "ADHDity",
      alternateName: "ADHDity Meal Rescue",
      url: ORIGIN + "/",
      inLanguage: locale,
      keywords: PRODUCT_KEYWORDS.join(", "),
      publisher: { "@id": ORIGIN + "/#organization" },
    },
    {
      "@type": "WebPage",
      "@id": url + "#webpage",
      url,
      name: page.title,
      description: page.description,
      inLanguage: locale,
      isPartOf: { "@id": ORIGIN + "/#website" },
    },
  ];
  if (page.path === "/")
    graph.push({
      "@type": "WebApplication",
      "@id": ORIGIN + "/#meal-finder",
      name: "ADHDity Meal Rescue",
      alternateName: "ADHD meal finder",
      url,
      description: page.description,
      applicationCategory: "LifestyleApplication",
      operatingSystem: "Any",
      browserRequirements:
        "JavaScript is required for the interactive meal finder.",
      keywords: PRODUCT_KEYWORDS.join(", "),
      offers: {
        "@type": "Offer",
        price: "0",
        priceCurrency: "EUR",
        description: "Free meal finder with optional Premium planning",
      },
      publisher: { "@id": ORIGIN + "/#organization" },
    });
  else {
    const items = [
      {
        "@type": "ListItem",
        position: 1,
        name: labels.home,
        item: ORIGIN + localePath(locale, "/"),
      },
    ];
    if (page.steps?.length)
      items.push({
        "@type": "ListItem",
        position: 2,
        name: labels.recipes,
        item: ORIGIN + localePath(locale, "/25-easy-adhd-meals/"),
      });
    items.push({
      "@type": "ListItem",
      position: items.length + 1,
      name,
      item: url,
    });
    graph.push({
      "@type": "BreadcrumbList",
      "@id": url + "#breadcrumbs",
      itemListElement: items,
    });
  }
  if (GUIDES.includes(page.path)) {
    const $ = load(page.html || "");
    const paths = [
      ...new Set(
        $('a[href^="/25-easy-adhd-meals/"]')
          .map((_, a) => $(a).attr("href"))
          .get()
          .filter((href) => href !== "/25-easy-adhd-meals/"),
      ),
    ];
    if (paths.length)
      graph.push({
        "@type": "ItemList",
        "@id": url + "#recipes",
        numberOfItems: paths.length,
        itemListElement: paths.map((path, i) => ({
          "@type": "ListItem",
          position: i + 1,
          url: ORIGIN + localePath(locale, path),
        })),
      });
    // Only the questions a visitor can read on the page.
    const questions = $("#faq details")
      .map((_, el) => ({
        "@type": "Question",
        name: compact($(el).children("summary").text()),
        acceptedAnswer: {
          "@type": "Answer",
          text: compact($(el).children().not("summary").text()),
        },
      }))
      .get()
      .filter((q) => q.name && q.acceptedAnswer.text);
    if (questions.length)
      graph.push({
        "@type": "FAQPage",
        "@id": url + "#faq",
        inLanguage: locale,
        mainEntity: questions,
      });
  }
  if (page.steps?.length && page.ingredients?.length) {
    const recipeId = url + "#recipe";
    graph.find((x) => x["@type"] === "WebPage").mainEntity = {
      "@id": recipeId,
    };
    graph.push({
      "@type": "Recipe",
      "@id": recipeId,
      name,
      url,
      description: page.description,
      inLanguage: locale,
      author: { "@id": ORIGIN + "/#organization" },
      mainEntityOfPage: { "@id": url + "#webpage" },
      image: [ORIGIN + "/apple-touch-icon.png?v=transparent-2"],
      recipeCategory: "Main course",
      recipeCuisine: "Home cooking",
      keywords: "easy ADHD meal, low-energy meal, " + name,
      ...(recipeMinutes(page) && { totalTime: `PT${recipeMinutes(page)}M` }),
      recipeIngredient: page.ingredients.map((x) => x.single),
      recipeInstructions: page.steps.map((text, i) => ({
        "@type": "HowToStep",
        position: i + 1,
        name: `${labels.step} ${i + 1}`,
        url: url + "#step-" + (i + 1),
        text,
      })),
    });
  }
  return { "@context": "https://schema.org", "@graph": graph };
}
export const jsonLD = (value) =>
  JSON.stringify(value)
    .replace(/</g, "\\u003c")
    .replace(/>/g, "\\u003e")
    .replace(/&/g, "\\u0026");
export function headMetadata(
  page,
  { indexable = true, locale = DEFAULT_LOCALE } = {},
) {
  const esc = (s) =>
    String(s)
      .replaceAll("&", "&amp;")
      .replaceAll("<", "&lt;")
      .replaceAll('"', "&quot;");
  const url = ORIGIN + localePath(locale, page.path),
    image = ORIGIN + "/apple-touch-icon.png?v=transparent-2",
    data = structuredData(page, locale);
  const ogLocale = OG_LOCALE[locale] || OG_LOCALE.en;
  const tags = [
    ["name", "description", page.description],
    ["name", "keywords", PRODUCT_KEYWORDS.join(", ")],
    ["property", "og:title", page.title],
    ["property", "og:description", page.description],
    ["property", "og:url", url],
    ["property", "og:type", "website"],
    ["property", "og:site_name", "ADHDity"],
    ["property", "og:locale", ogLocale],
    ["property", "og:image", image],
    ["property", "og:image:alt", "ADHDity cat-and-bird logo"],
    ["name", "twitter:card", "summary"],
    ["name", "twitter:title", page.title],
    ["name", "twitter:description", page.description],
    ["name", "twitter:image", image],
    ["name", "twitter:image:alt", "ADHDity cat-and-bird logo"],
    [
      "name",
      "robots",
      page.blocked || !indexable
        ? "noindex, nofollow"
        : "index, follow, max-image-preview:large",
    ],
  ];
  const alternateMd =
    page.path === "/"
      ? `<link rel="alternate" type="text/markdown" title="LLM-friendly version" href="${esc(ORIGIN + "/index.md")}">`
      : "";
  return (
    `<link rel="canonical" href="${esc(url)}">` +
    hreflangLinks(page.path, { escape: esc }) +
    alternateMd +
    tags
      .map(
        ([kind, key, value]) =>
          `<meta ${kind}="${key}" content="${esc(value)}">`,
      )
      .join("") +
    (data ? `<script type="application/ld+json">${jsonLD(data)}</script>` : "")
  );
}
