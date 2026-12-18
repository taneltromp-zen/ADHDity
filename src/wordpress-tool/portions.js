import i18n from "../i18n/index.js";
import { loadRecipeDetails } from "../content/meal-data.js";
import { DEFAULT_LOCALE } from "../i18n/index.js";

function mealKey(meal) {
  return meal.sourceName || meal.name;
}

function ingLabel(ing) {
  const key = `ingredients.${ing}`;
  if (i18n.exists(key)) return i18n.t(key);
  const portionKey = `ingredients.portionLabels.${ing}`;
  if (i18n.exists(portionKey)) return i18n.t(portionKey);
  return null;
}
// Adapted from the owner's published WPCode snippet 2028.
export async function initPortions() {
  if (!Array.isArray(window.ADHdityMeals)) return;
  const locale = window.__ADHDITY_LOCALE__ || DEFAULT_LOCALE;
  const recipeDetails = await loadRecipeDetails(locale);

  // Recipes where amounts add nothing: sauces, drinks, toppings, tiny snacks.
  var SKIP = [
    "Instant Toast",
    "Sizzled Garlic Oil",
    "Garlic Butter Sauce",
    "Easy Flavor Base (Soffritto) (8 min)",
    "3-Minute Garlic Yogurt Dip",
    "5-Minute Cheese Sauce",
    "Cheese Milk Melt Bowl",
    "Quick Charred Onion",
    "Cinnamon Honey Warm Milk",
    "2-Minute Lassi (Easy)",
    "Pan-Crisped Cheese",
    "Garlic Bread Rub",
    "Garlic Toast Chips",
    "3-Minute Yogurt Onion Raita",
    "Bacon Gravy (Pour on Anything)",
    "Garlic Peanut Sauce",
    "Garlic Bacon Crumble",
    "Warm Peanut Butter Dip Plate",
    "Sweet-Salty Bacon PB Dippers",
    "Cheese & PB Snack Plate",
  ];

  var EMOJI = {
    eggs: "🥚",
    bread: "🍞",
    rice: "🍚",
    pasta: "🍝",
    tuna: "🐟",
    chicken: "🍗",
    beef: "🥩",
    cheese: "🧀",
    milk: "🥛",
    yogurt: "🥣",
    potatoes: "🥔",
    onion: "🧅",
    garlic: "🧄",
    beans: "🫘",
    frozenveg: "🥦",
    bacon: "🥓",
    tomatoes: "🥫",
    peanutbutter: "🥜",
    tortillas: "🫓",
    noodles: "🍜",
  };
  function labelFor(ing) {
    return (
      ingLabel(ing) ||
      (i18n.exists("ingredients.portionLabels." + ing)
        ? i18n.t("ingredients.portionLabels." + ing)
        : ing)
    );
  }

  function translateAmount(text) {
    if (!text) return text;
    const map = i18n.t("portions.amountMap", { returnObjects: true });
    if (map && typeof map === "object" && map[text]) return map[text];
    return text;
  }

  // Show metric + US kitchen units together (Europe and U.S. friendly).
  function formatOz(grams) {
    if (grams >= 425 && grams <= 475) return "1 lb";
    if (grams >= 850 && grams <= 950) return "2 lb";
    const oz = grams / 28.35;
    if (oz >= 15.5) {
      const lb = Math.round((oz / 16) * 2) / 2;
      return Number.isInteger(lb) ? `${lb} lb` : `${lb} lb`;
    }
    const rounded = Math.round(oz * 2) / 2;
    return Number.isInteger(rounded) ? `${rounded} oz` : `${rounded} oz`;
  }

  function formatUsVolume(ml) {
    const cup = ml / 240;
    const cupLabels = [
      [0.25, "¼ cup"],
      [1 / 3, "⅓ cup"],
      [0.5, "½ cup"],
      [2 / 3, "⅔ cup"],
      [0.75, "¾ cup"],
      [1, "1 cup"],
      [1.25, "1¼ cups"],
      [1.5, "1½ cups"],
      [2, "2 cups"],
      [2.5, "2½ cups"],
      [3, "3 cups"],
    ];
    for (const [value, label] of cupLabels) {
      if (Math.abs(cup - value) <= 0.1) return label;
    }
    const flOz = Math.round((ml / 29.57) * 2) / 2;
    return Number.isInteger(flOz) ? `${flOz} fl oz` : `${flOz} fl oz`;
  }

  function toAgnosticUnits(text) {
    if (!text || typeof text !== "string") return text;
    // Already dual (oz, lb, cup, fl oz) — leave as written.
    if (/\b(?:oz|lbs?|cups?|fl\.?\s*oz)\b/i.test(text)) return text;
    let out = text;
    // grams → g / oz|lb
    out = out.replace(
      /(~?)(\d+(?:[.,]\d+)?)\s*g\b(?!\s*\/)/gi,
      function (_, approx, raw) {
        const grams = parseFloat(String(raw).replace(",", "."));
        if (!Number.isFinite(grams)) return `${approx}${raw} g`;
        const us = formatOz(grams);
        const prefix = approx && !/^~/.test(us) ? "~" : "";
        return `${approx}${raw} g / ${prefix}${us}`;
      },
    );
    // milliliters → ml / cup|fl oz
    out = out.replace(
      /(~?)(\d+(?:[.,]\d+)?)\s*ml\b(?!\s*\/)/gi,
      function (_, approx, raw) {
        const ml = parseFloat(String(raw).replace(",", "."));
        if (!Number.isFinite(ml)) return `${approx}${raw} ml`;
        const us = formatUsVolume(ml);
        const prefix = approx && !/^~/.test(us) ? "~" : "";
        return `${approx}${raw} ml / ${prefix}${us}`;
      },
    );
    return out;
  }

  function displayAmount(text) {
    return toAgnosticUnits(translateAmount(text));
  }

  function text(meal) {
    return [meal.name]
      .concat(meal.steps || [], meal.tip || "")
      .join(" ")
      .toLowerCase();
  }

  // Returns [amountFor1, amountFor3] for one ingredient in one meal.
  function amount(ing, meal, solo) {
    var t = text(meal),
      name = meal.name.toLowerCase();
    switch (ing) {
      case "rice":
        if (
          /cooked rice|leftover/.test(t) &&
          !/^cook rice|cook rice \(/.test((meal.steps[0] || "").toLowerCase())
        )
          return ["1 mug cooked rice", "3 mugs cooked rice"];
        return [
          "½ mug dry rice + 1 mug water",
          "1½ mugs dry rice + 3 mugs water",
        ];
      case "pasta":
        return [
          "1 big handful (100 g / 3.5 oz)",
          "3 big handfuls (300 g / ⅔ of a 1 lb pack)",
        ];
      case "eggs":
        if (/\b1 egg\b|an egg\b|1 beaten egg/.test(t))
          return ["1 egg", "3 eggs"];
        return solo ? ["2 eggs", "6 eggs"] : ["2 eggs", "5–6 eggs"];
      case "bread":
        if (/crumb/.test(name)) return ["1 slice", "3 slices"];
        return ["2 slices", "6 slices"];
      case "tuna":
        return solo ? ["1 can", "3 cans"] : ["1 can", "2–3 cans"];
      case "chicken":
        return [
          "1 palm-size piece (~120 g / 4 oz)",
          "3 palm-size pieces (~350 g / 12 oz, about ½ a rotisserie chicken)",
        ];
      case "beef":
        return solo
          ? ["⅓ lb / 150 g", "1 lb pack / 450 g"]
          : ["¼ lb / 125 g", "1 lb pack / 450 g"];
      case "potatoes":
        if (/small potato/.test(t))
          return ["1 small potato (or 3–4 baby potatoes)", "3 small potatoes"];
        return solo
          ? ["1 large potato", "3 large potatoes"]
          : ["1 medium potato", "3 medium potatoes"];
      case "bacon":
        return solo
          ? ["4 strips", "12 strips (1 pack)"]
          : ["3 strips", "8–9 strips (about ½ pack)"];
      case "tomatoes":
        if (solo || /soup|chili/.test(name))
          return ["1 can (400 g / 14 oz)", "2–3 cans"];
        return ["½ can (200 g / 7 oz)", "1½ cans"];
      case "peanutbutter":
        if (/3 spoons/.test(t)) return ["3 tbsp", "9 tbsp"];
        return ["2 tbsp", "5–6 tbsp"];
      case "beans":
        if (/chili/.test(name)) return ["1 can", "2 cans"];
        return solo ? ["1 can", "2–3 cans"] : ["½ can", "2 cans"];
      case "tortillas":
        return ["1–2 tortillas", "5–6 tortillas"];
      case "noodles":
        return ["1 pack", "3 packs"];
      case "frozenveg":
        return solo
          ? ["2 big handfuls", "½ bag"]
          : ["1 big handful", "⅓ bag (3 big handfuls)"];
      case "onion":
        if (/soup/.test(name)) return ["1 onion", "3 onions"];
        return ["½ onion", "1½ onions"];
      case "garlic":
        return ["1 clove", "3 cloves"];
      case "cheese":
        if (/mac|grilled cheese|cheese sauce|cheesy mash/.test(name))
          return [
            "2 handfuls grated (~60 g / 2 oz)",
            "5 handfuls grated (~180 g / 6 oz)",
          ];
        return [
          "1 handful grated (~30 g / 1 oz)",
          "3 handfuls grated (~100 g / 3.5 oz)",
        ];
      case "milk":
        if (
          /splash|1 tablespoon/.test(t) &&
          !/soup|porridge|comfort bowl|milk toast/.test(name)
        )
          return ["a splash (2 tbsp)", "a big splash (⅓ mug / ~80 ml)"];
        return ["1 mug (~240 ml / 1 cup)", "3 mugs (~720 ml / 3 cups)"];
      case "yogurt":
        return [
          "3 big spoons (~150 g / 5 oz)",
          "1 small tub (~450 g / 1 lb)",
        ];
    }
    return null;
  }

  // One practical tip for cooking 3 portions, only where it changes the method.
  function note3(meal) {
    var t = text(meal),
      name = meal.name.toLowerCase();
    if (
      /mug/.test(name) ||
      (/\bmug\b/.test((meal.steps || [])[0] || "") && /microwave/.test(t))
    )
      return i18n.t("portions.noteMugs");
    if (
      /patty|patties|slider|pancake|fritter|french toast|egg in a hole|pressed|press in a pan|between 2 bread|between bread|raft|fold|roll-up|crater/.test(
        t,
      )
    )
      return i18n.t("portions.noteBatches");
    if (meal.ingredients.indexOf("potatoes") !== -1 && /microwave/.test(t))
      return i18n.t("portions.notePotatoes");
    if (/crisp|press flat|leave (it|them) alone|char/.test(t))
      return i18n.t("portions.noteCrisp");
    if (meal.ingredients.indexOf("pasta") !== -1 && /boil/.test(t))
      return i18n.t("portions.notePasta");
    return "";
  }

  var sourceMeals = window.ADHdityMeals;
  var withPortions = new Array(sourceMeals.length);
  var CHUNK = 40;
  function yieldMain() {
    if (
      typeof scheduler !== "undefined" &&
      typeof scheduler.yield === "function"
    ) {
      return scheduler.yield();
    }
    return new Promise(function (resolve) {
      setTimeout(resolve, 0);
    });
  }
  for (var start = 0; start < sourceMeals.length; start += CHUNK) {
    var end = Math.min(start + CHUNK, sourceMeals.length);
    for (var i = start; i < end; i++) {
      var meal = sourceMeals[i];
      var key = mealKey(meal);
      if (SKIP.indexOf(key) !== -1 || !Array.isArray(meal.ingredients)) {
        withPortions[i] = Object.assign({}, meal, { portions: null });
        continue;
      }
      var solo = meal.ingredients.length === 1;
      var one = [],
        three = [];
      meal.ingredients.forEach(function (ing) {
        var a = recipeDetails[key]?.amounts[ing] || amount(ing, meal, solo);
        if (!a) return;
        one.push({
          ing: labelFor(ing),
          emoji: EMOJI[ing] || "•",
          amount: displayAmount(a[0]),
        });
        three.push({
          ing: labelFor(ing),
          emoji: EMOJI[ing] || "•",
          amount: displayAmount(a[1]),
        });
      });
      withPortions[i] = Object.assign({}, meal, {
        portions: one.length
          ? {
              1: one,
              3: three,
              note3: recipeDetails[key]?.familyNote || note3(meal),
            }
          : null,
      });
    }
    if (end < sourceMeals.length) await yieldMain();
  }
  window.ADHdityMeals = withPortions;

  // ---------- UI ----------
  var KEY = "adhdity_people";
  function getPeople() {
    try {
      return localStorage.getItem(KEY) === "3" ? 3 : 1;
    } catch {
      return 1;
    }
  }
  function setPeople(n) {
    try {
      localStorage.setItem(KEY, String(n));
    } catch {
      /* Storage unavailable. */
    }
  }

  window.ADHdityRenderPortions = function (meal, el) {
    if (!el) return;
    el.innerHTML = "";
    if (!meal || !meal.portions) return; // nothing to show → no clutter
    var wrap = document.createElement("div");
    wrap.className = "adh-por";

    function draw() {
      var n = getPeople(),
        p = meal.portions;
      const heading = el
        .closest(".needs-block")
        ?.querySelector(".rc-ingredients-title");
      if (heading)
        heading.textContent = i18n.t("portions.ingredientsHeading", {
          count: n,
          people:
            n === 1 ? i18n.t("portions.person") : i18n.t("portions.people"),
        });
      wrap.innerHTML =
        '<div class="adh-por-toggle" role="group" aria-label="' +
        i18n.t("portions.howManyAria") +
        '">' +
        '<button type="button" data-n="1" aria-pressed="' +
        (n === 1) +
        '" class="' +
        (n === 1 ? "on" : "") +
        '"><span aria-hidden="true">👤 </span>' +
        i18n.t("portions.justMe") +
        "</button>" +
        '<button type="button" data-n="3" aria-pressed="' +
        (n === 3) +
        '" class="' +
        (n === 3 ? "on" : "") +
        '"><span aria-hidden="true">👨‍👩‍👧 </span>' +
        i18n.t("portions.familyOf3") +
        "</button>" +
        "</div>" +
        '<ul class="adh-por-list">' +
        p[n]
          .map(function (x) {
            return (
              '<li><b><span aria-hidden="true">' +
              x.emoji +
              " </span>" +
              x.ing +
              "</b><span>" +
              x.amount +
              "</span></li>"
            );
          })
          .join("") +
        "</ul>" +
        (n === 3 && p.note3
          ? '<div class="adh-por-note"><span aria-hidden="true">💡 </span>' +
            p.note3 +
            "</div>"
          : "");
      wrap.querySelectorAll("button").forEach(function (b) {
        b.onclick = function () {
          setPeople(+b.getAttribute("data-n"));
          draw();
          var f = wrap.querySelector(
            'button[data-n="' + b.getAttribute("data-n") + '"]',
          );
          if (f) f.focus();
        };
      });
    }
    draw();
    el.appendChild(wrap);
  };
}
