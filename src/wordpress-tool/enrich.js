import i18n from "../i18n/index.js";

const PATTERN_KEYS = {
  Melt: "melt",
  Crisp: "crisp",
  "Hot + Cold": "hotCold",
  Scoop: "scoop",
  "Soft Comfort": "softComfort",
  "Quick Protein": "quickProtein",
};

function yieldMain() {
  if (typeof scheduler !== "undefined" && typeof scheduler.yield === "function") {
    return scheduler.yield();
  }
  return new Promise((resolve) => setTimeout(resolve, 0));
}

export async function enrichMeals() {
  function hasIng(meal, key) {
    return (
      Array.isArray(meal.ingredients) && meal.ingredients.indexOf(key) !== -1
    );
  }

  function textBlob(meal) {
    return [
      meal.name || "",
      meal.vibe || "",
      ...(meal.steps || []),
      meal.tip || "",
    ]
      .join(" ")
      .toLowerCase();
  }

  function capitalizeSentences(str) {
    return String(str || "")
      .toLowerCase()
      .replace(/(^\s*[a-zà-ž]|[.!?]\s+[a-zà-ž])/g, function (match) {
        return match.toUpperCase();
      });
  }

  function inferPattern(meal) {
    var t = textBlob(meal);

    // Hot + Cold contrast
    if (
      hasIng(meal, "yogurt") &&
      (hasIng(meal, "eggs") ||
        hasIng(meal, "beans") ||
        hasIng(meal, "potatoes") ||
        hasIng(meal, "chicken") ||
        hasIng(meal, "frozenveg") ||
        hasIng(meal, "rice") ||
        hasIng(meal, "bacon") ||
        hasIng(meal, "tomatoes"))
    ) {
      return "Hot + Cold";
    }

    // Melt meals
    if (
      hasIng(meal, "cheese") &&
      (hasIng(meal, "bread") ||
        hasIng(meal, "beans") ||
        hasIng(meal, "potatoes") ||
        hasIng(meal, "rice") ||
        hasIng(meal, "pasta") ||
        hasIng(meal, "tuna") ||
        hasIng(meal, "chicken") ||
        hasIng(meal, "bacon") ||
        hasIng(meal, "tomatoes"))
    ) {
      return "Melt";
    }

    // Scoop / hand-food / dip-friendly
    if (
      hasIng(meal, "bread") &&
      (hasIng(meal, "beans") ||
        hasIng(meal, "tuna") ||
        hasIng(meal, "chicken") ||
        hasIng(meal, "beef") ||
        hasIng(meal, "bacon") ||
        hasIng(meal, "tomatoes"))
    ) {
      return "Scoop";
    }

    // Crisp pan / crispy edge style
    if (
      /crispy|crisp|fried|toast|toasty|skillet|hash|pancake|patty|golden|pressed/.test(
        t,
      )
    ) {
      return "Crisp";
    }

    // Soft comfort
    if (
      hasIng(meal, "rice") ||
      hasIng(meal, "pasta") ||
      hasIng(meal, "potatoes") ||
      hasIng(meal, "milk") ||
      hasIng(meal, "tomatoes") ||
      /butter/.test(t)
    ) {
      return "Soft Comfort";
    }

    // Default
    return "Quick Protein";
  }

  function inferSensory(meal, pattern) {
    var t = textBlob(meal);
    var sensory = [];

    function addSense(value) {
      if (sensory.indexOf(value) === -1) sensory.push(value);
    }

    // Heat
    if (!/cold|cool/.test(t)) addSense("hot");
    if (pattern === "Hot + Cold") addSense("cold");

    // Crunch / crisp
    if (
      pattern === "Crisp" ||
      hasIng(meal, "bread") ||
      hasIng(meal, "bacon") ||
      /toast|crispy|crisp|golden|fried/.test(t)
    ) {
      addSense("crunchy");
    }

    // Creamy / melty / soft
    if (
      hasIng(meal, "cheese") ||
      hasIng(meal, "milk") ||
      hasIng(meal, "yogurt") ||
      hasIng(meal, "peanutbutter") ||
      /creamy|melty|melt|soft|butter/.test(t)
    ) {
      addSense("creamy");
    }

    // Protein
    if (
      hasIng(meal, "eggs") ||
      hasIng(meal, "tuna") ||
      hasIng(meal, "chicken") ||
      hasIng(meal, "beef") ||
      hasIng(meal, "beans") ||
      hasIng(meal, "yogurt") ||
      hasIng(meal, "cheese") ||
      hasIng(meal, "bacon") ||
      hasIng(meal, "peanutbutter")
    ) {
      addSense("protein");
    }

    return sensory;
  }

  function buildRescueLine(meal, pattern, sensory) {
    var parts = [];
    if (sensory.indexOf("hot") !== -1) parts.push(i18n.t("enrich.sensory.hot"));
    if (sensory.indexOf("crunchy") !== -1)
      parts.push(i18n.t("enrich.sensory.crunchy"));
    if (sensory.indexOf("creamy") !== -1)
      parts.push(i18n.t("enrich.sensory.creamy"));
    if (sensory.indexOf("cold") !== -1)
      parts.push(i18n.t("enrich.sensory.cold"));

    var sensoryLine = parts.length
      ? parts.join(" + ")
      : i18n.t("enrich.sensory.lowEffort");
    var key = PATTERN_KEYS[pattern];
    var patternLine = key
      ? i18n.t("enrich.patternLine." + key)
      : i18n.t("enrich.patternLine.default");

    return sensoryLine + ". " + patternLine + ".";
  }

  function buildResult(meal, pattern, sensory) {
    var key = PATTERN_KEYS[pattern];
    if (key && i18n.exists("enrich.result." + key))
      return i18n.t("enrich.result." + key);
    if (sensory.indexOf("protein") !== -1)
      return i18n.t("enrich.result.protein");
    return i18n.t("enrich.result.default");
  }

  function buildBrainReason(meal, pattern, sensory) {
    var key = PATTERN_KEYS[pattern];
    if (key && i18n.exists("enrich.brainReason." + key))
      return i18n.t("enrich.brainReason." + key);
    if (sensory.indexOf("protein") !== -1)
      return i18n.t("enrich.brainReason.protein");
    return i18n.t("enrich.brainReason.default");
  }

  function normalizeStep(step) {
    if (!step) return "";
    return String(step)
      .replace(/\s+/g, " ")
      .replace(/\s+([.,!?])/g, "$1")
      .trim();
  }

  function buildDoThis(meal) {
    return (meal.steps || []).map(normalizeStep);
  }

  function buildWhatYouNeed(meal) {
    return (meal.ingredients || []).slice();
  }

  function buildDisplayVibe(meal, pattern, sensory) {
    var oldVibe = String(meal.vibe || "")
      .replace(/\.$/, "")
      .trim();
    var rescue = String(buildRescueLine(meal, pattern, sensory) || "").trim();
    return oldVibe + ". " + capitalizeSentences(rescue);
  }

  if (!Array.isArray(window.ADHdityMeals)) {
    window.ADHdityMeals = [];
  }

  var recipeDetails = window.__ADHDITY_RECIPE_DETAILS__ || {};
  var source = window.ADHdityMeals;
  var enriched = new Array(source.length);
  var CHUNK = 40;

  for (var start = 0; start < source.length; start += CHUNK) {
    var end = Math.min(start + CHUNK, source.length);
    for (var i = start; i < end; i++) {
      var meal = source[i];
      var detailKey = meal.sourceName || meal.name;
      if (recipeDetails[detailKey]) {
        enriched[i] = Object.assign({}, meal, {
          whatYouNeed: buildWhatYouNeed(meal),
          doThis: buildDoThis(meal),
          result: meal.vibe,
          brainReason: "",
        });
      } else {
        var pattern = inferPattern(meal);
        var sensory = inferSensory(meal, pattern);
        enriched[i] = Object.assign({}, meal, {
          pattern: pattern,
          sensory: sensory,
          whatYouNeed: buildWhatYouNeed(meal),
          doThis: buildDoThis(meal),
          result: buildResult(meal, pattern, sensory),
          brainReason: buildBrainReason(meal, pattern, sensory),
          vibe: buildDisplayVibe(meal, pattern, sensory),
        });
      }
    }
    if (end < source.length) await yieldMain();
  }

  window.ADHdityMeals = enriched;
}
