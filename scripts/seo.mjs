import { load } from "cheerio";
export const ORIGIN = "https://adhdity.com";
export const HOME_TITLE =
  "ADHDity Meal Rescue | Low-Energy Meals for ADHD & Autism";
export const HOME_DESCRIPTION =
  "Too tired to decide what to eat? Pick 1–2 foods you have. Find a simple meal, save familiar favourites, or choose no-heat and fewer-dish options.";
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
};
const compact = (s) => s.replace(/\s+/g, " ").trim();
function limit(s, max = 158) {
  s = compact(s);
  if (s.length <= max) return s;
  return s.slice(0, max - 1).replace(/\s+\S*$/, "") + "…";
}
export function withMetadata(page) {
  const $ = load(page.html || ""),
    name = compact($("h1").first().text()) || page.title.split("|")[0].trim();
  const title =
    titles[page.path] ||
    (page.steps?.length ? `${name} Recipe | ADHDity` : page.title);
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
  intro = clearSummaries[page.slug] || intro;
  const description =
    descriptions[page.path] ||
    (page.blocked
      ? "Manage ADHDity Premium access or get help with your purchase. Use the official checkout and activation page."
      : page.steps?.length
        ? `${name}: ${intro} Ingredients and ${page.steps.length} clear steps for low-energy cooking.`
        : page.description || `${name}. ${intro}`);
  return {
    ...page,
    displayTitle: page.displayTitle || page.title,
    title,
    description: limit(description),
  };
}
export function structuredData(page) {
  if (page.blocked) return null;
  const url = ORIGIN + page.path,
    name = page.title
      .split("|")[0]
      .replace(/ Recipe$/, "")
      .trim();
  const graph = [
    {
      "@type": "Organization",
      "@id": ORIGIN + "/#organization",
      name: "ADHDity",
      url: ORIGIN + "/",
      logo: ORIGIN + "/apple-touch-icon.png?v=transparent-2",
    },
    {
      "@type": "WebSite",
      "@id": ORIGIN + "/#website",
      name: "ADHDity",
      alternateName: "ADHDity Meal Rescue",
      url: ORIGIN + "/",
      inLanguage: "en",
      publisher: { "@id": ORIGIN + "/#organization" },
    },
    {
      "@type": "WebPage",
      "@id": url + "#webpage",
      url,
      name: page.title,
      description: page.description,
      inLanguage: "en",
      isPartOf: { "@id": ORIGIN + "/#website" },
      datePublished: "2025-06-01",
      dateModified: "2026-12-07",
      author: { "@id": ORIGIN + "/#organization" },
    },
  ];
  if (page.path === "/") {
    graph.push({
      "@type": "FAQPage",
      mainEntity: [
        { "@type": "Question", name: "What is ADHDity?", acceptedAnswer: { "@type": "Answer", text: "ADHDity is a meal finder for low-energy days. Pick 1–2 foods you have and get a simple meal idea with short steps." } },
        { "@type": "Question", name: "Does it work for ADHD and autism?", acceptedAnswer: { "@type": "Answer", text: "Yes. It is built for decision fatigue, including ADHD and autistic users. It is not medical treatment." } },
        { "@type": "Question", name: "Do I need to create an account?", acceptedAnswer: { "@type": "Answer", text: "No. Preferences and saved meals stay on your device. Premium features are optional." } }
      ]
    });
    graph.push({
      "@type": "WebApplication",
      "@id": ORIGIN + "/#meal-finder",
      name: "ADHDity Meal Rescue",
      url,
      description: page.description,
      applicationCategory: "LifestyleApplication",
      operatingSystem: "Any",
      browserRequirements:
        "JavaScript is required for the interactive meal finder.",
      publisher: { "@id": ORIGIN + "/#organization" },
      datePublished: "2025-06-01",
      dateModified: "2026-12-07",
    });
  } else {
    const items = [
      { "@type": "ListItem", position: 1, name: "Home", item: ORIGIN + "/" },
    ];
    if (page.steps?.length)
      items.push({
        "@type": "ListItem",
        position: 2,
        name: "Easy ADHD Meals",
        item: ORIGIN + "/25-easy-adhd-meals/",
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
      inLanguage: "en",
      author: { "@id": ORIGIN + "/#organization" },
      mainEntityOfPage: { "@id": url + "#webpage" },
      image: [ORIGIN + "/apple-touch-icon.png?v=transparent-2"],
      recipeCategory: "Main course",
      recipeCuisine: "Home cooking",
      keywords: "easy ADHD meal, low-energy meal, " + name,
      recipeIngredient: page.ingredients.map((x) => x.single),
      recipeInstructions: page.steps.map((text, i) => ({
        "@type": "HowToStep",
        position: i + 1,
        name: "Step " + (i + 1),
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
export function headMetadata(page, { indexable = true } = {}) {
  const esc = (s) =>
    String(s)
      .replaceAll("&", "&amp;")
      .replaceAll("<", "&lt;")
      .replaceAll('"', "&quot;");
  const url = ORIGIN + page.path,
    image = ORIGIN + "/apple-touch-icon.png?v=transparent-2",
    data = structuredData(page);
  const tags = [
    ["name", "description", page.description],
    ["property", "og:title", page.title],
    ["property", "og:description", page.description],
    ["property", "og:url", url],
    ["property", "og:type", "website"],
    ["property", "og:site_name", "ADHDity"],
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
  return (
    `<link rel="canonical" href="${esc(url)}">` +
    tags
      .map(
        ([kind, key, value]) =>
          `<meta ${kind}="${key}" content="${esc(value)}">`,
      )
      .join("") +
    (data ? `<script type="application/ld+json">${jsonLD(data)}</script>` : "")
  );
}
