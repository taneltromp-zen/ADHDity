import recipeDetails from "./recipe-details.json" with { type: "json" };
// Adapted from the owner's published WPCode snippet 2028.
export function initPortions() {
  if (!Array.isArray(window.ADHdityMeals)) return;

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
  };
  var LABEL = {
    eggs: "Eggs",
    bread: "Bread",
    rice: "Rice",
    pasta: "Pasta",
    tuna: "Tuna",
    chicken: "Cooked chicken",
    beef: "Ground beef",
    cheese: "Cheese",
    milk: "Milk",
    yogurt: "Yogurt",
    potatoes: "Potatoes",
    onion: "Onion",
    garlic: "Garlic",
    beans: "Canned beans",
    frozenveg: "Frozen veggies",
    bacon: "Bacon",
    tomatoes: "Canned tomatoes",
    peanutbutter: "Peanut butter",
  };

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
          "1 palm-size piece (~120 g)",
          "3 palm-size pieces (~350 g, about ½ a rotisserie chicken)",
        ];
      case "beef":
        return solo
          ? ["⅓ lb (150 g)", "1 lb pack (450 g)"]
          : ["¼ lb (125 g)", "1 lb pack (450 g)"];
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
          return ["1 can (400 g)", "2–3 cans"];
        return ["½ can (200 g)", "1½ cans"];
      case "peanutbutter":
        if (/3 spoons/.test(t)) return ["3 tbsp", "9 tbsp"];
        return ["2 tbsp", "5–6 tbsp"];
      case "beans":
        if (/chili/.test(name)) return ["1 can", "2 cans"];
        return solo ? ["1 can", "2–3 cans"] : ["½ can", "2 cans"];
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
          return ["2 handfuls grated (~60 g)", "5 handfuls grated (~180 g)"];
        return ["1 handful grated (~30 g)", "3 handfuls grated (~100 g)"];
      case "milk":
        if (
          /splash|1 tablespoon/.test(t) &&
          !/soup|porridge|comfort bowl|milk toast/.test(name)
        )
          return ["a splash (2 tbsp)", "a big splash (⅓ mug)"];
        return ["1 mug", "3 mugs"];
      case "yogurt":
        return ["3 big spoons (~150 g)", "1 small tub (~450 g)"];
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
      return "Make 3 mugs, one after another. Each one takes the same time.";
    if (
      /patty|patties|slider|pancake|fritter|french toast|egg in a hole|pressed|press in a pan|between 2 bread|between bread|raft|fold|roll-up|crater/.test(
        t,
      )
    )
      return "Cook in 2–3 batches, or use your biggest pan. Too much at once = nothing gets crispy.";
    if (meal.ingredients.indexOf("potatoes") !== -1 && /microwave/.test(t))
      return "Microwave all potatoes together, about 1.5x the time (10–12 min). Poke with a fork: soft = done.";
    if (/crisp|press flat|leave (it|them) alone|char/.test(t))
      return "Use your biggest pan. A crowded pan steams instead of crisps.";
    if (meal.ingredients.indexOf("pasta") !== -1 && /boil/.test(t))
      return "Use your biggest pot. Cooking time stays the same.";
    return "";
  }

  window.ADHdityMeals = window.ADHdityMeals.map(function (meal) {
    if (SKIP.indexOf(meal.name) !== -1 || !Array.isArray(meal.ingredients)) {
      return Object.assign({}, meal, { portions: null });
    }
    var solo = meal.ingredients.length === 1;
    var one = [],
      three = [];
    meal.ingredients.forEach(function (ing) {
      var a = recipeDetails[meal.name]?.amounts[ing] || amount(ing, meal, solo);
      if (!a) return;
      one.push({
        ing: LABEL[ing] || ing,
        emoji: EMOJI[ing] || "•",
        amount: a[0],
      });
      three.push({
        ing: LABEL[ing] || ing,
        emoji: EMOJI[ing] || "•",
        amount: a[1],
      });
    });
    return Object.assign({}, meal, {
      portions: one.length
        ? {
            1: one,
            3: three,
            note3: recipeDetails[meal.name]?.familyNote || note3(meal),
          }
        : null,
    });
  });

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
        heading.textContent =
          "Ingredients · " + n + (n === 1 ? " person" : " people");
      wrap.innerHTML =
        '<div class="adh-por-toggle" role="group" aria-label="How many people">' +
        '<button type="button" data-n="1" aria-pressed="' +
        (n === 1) +
        '" class="' +
        (n === 1 ? "on" : "") +
        '"><span aria-hidden="true">👤 </span>Just me</button>' +
        '<button type="button" data-n="3" aria-pressed="' +
        (n === 3) +
        '" class="' +
        (n === 3 ? "on" : "") +
        '"><span aria-hidden="true">👨‍👩‍👧 </span>Family of 3</button>' +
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
