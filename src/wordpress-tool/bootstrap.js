import { loadOriginalContent } from "./content.js";
import { initPortions } from "./portions.js";
import { preferDinner } from "./prefer-dinner.js";
import { initIngredientTool } from "./logic.js";
import { initializePremium } from "./premium.js";
import "./premium.css";
import { initSupportControls } from "./support-controls.js";
import "./support.css";
import "./recipe-card.css";
import { loadMealData, loadRecipeDetails } from "../content/meal-data.js";
import { DEFAULT_LOCALE, ensureI18n } from "../i18n/index.js";
import i18n from "../i18n/index.js";
import { normalizeMealContent } from "./normalize-meal-content.js";
import { rememberRecipeDetails } from "./support.js";

function yieldMain() {
  if (typeof scheduler !== "undefined" && typeof scheduler.yield === "function") {
    return scheduler.yield();
  }
  return new Promise((resolve) => setTimeout(resolve, 0));
}

function initMascotBird() {
  const bird = document.querySelector("#adhdityTool .mascot-bird");
  if (!bird || bird.dataset.birdInit) return;
  bird.dataset.birdInit = "1";
  bird.setAttribute("role", "button");
  bird.setAttribute("tabindex", "0");
  bird.setAttribute("aria-label", i18n.t("home.birdAria"));

  let restTimer = 0;
  let startledTimer = 0;
  let perched = false;

  // Only the in-app Reduce movement toggle (default Off) stops the bird.
  const motionReduced = () =>
    document.documentElement.dataset.lessMotion === "true";

  const warmFlap = () => {
    const flap = bird.querySelector(".mascot-bird__flap");
    if (flap?.dataset.src) {
      flap.src = flap.dataset.src;
      delete flap.dataset.src;
    }
  };

  const stopFlights = () => {
    window.clearTimeout(restTimer);
    window.clearTimeout(startledTimer);
    bird.classList.remove("is-ready", "is-startled");
  };

  const startFlights = () => {
    if (motionReduced() || perched) {
      stopFlights();
      return;
    }
    window.clearTimeout(restTimer);
    warmFlap();
    bird.classList.remove("is-ready", "is-startled");
    // Restart CSS iterations from the perched pose.
    void bird.offsetWidth;
    bird.classList.add("is-ready");
  };

  const syncMotionPref = () => {
    if (motionReduced()) stopFlights();
    else startFlights();
  };

  if (typeof window.requestIdleCallback === "function") {
    window.requestIdleCallback(syncMotionPref, { timeout: 900 });
  } else {
    window.setTimeout(syncMotionPref, 350);
  }
  window.addEventListener("adhdity-support-change", syncMotionPref);

  // After 5 full flights, perch for a minute, then fly again.
  bird.addEventListener("animationend", (event) => {
    if (event.animationName !== "mascot-bird-flight") return;
    if (event.target !== bird) return;
    bird.classList.remove("is-ready", "is-startled");
    window.clearTimeout(restTimer);
    window.clearTimeout(startledTimer);
    if (motionReduced()) return;
    restTimer = window.setTimeout(startFlights, 60_000);
  });

  const startle = () => {
    if (motionReduced()) return;
    perched = false;
    startFlights();
    bird.classList.add("is-startled");
    window.clearTimeout(startledTimer);
    // Keep 2× speed for one fast flight loop (12s).
    startledTimer = window.setTimeout(() => {
      bird.classList.remove("is-startled");
    }, 12000);
  };
  bird.addEventListener("pointerdown", startle);
  // Keyboard focus must stay visible, so the bird sits still while focused.
  bird.addEventListener("focus", () => {
    if (!bird.matches(":focus-visible")) return;
    perched = true;
    stopFlights();
  });
  bird.addEventListener("blur", () => {
    if (!perched) return;
    perched = false;
    syncMotionPref();
  });
  bird.addEventListener("keydown", (event) => {
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      startle();
    }
  });
}

function revealIngredientGrid() {
  const grid = document.getElementById("ingredientGrid");
  if (!grid) return;
  const aria = i18n.t("home.ingredientsAria");
  if (aria && aria !== "home.ingredientsAria") {
    grid.setAttribute("aria-label", aria);
  }
  grid.setAttribute("aria-busy", "true");
}

function unlockIngredientGrid() {
  const grid = document.getElementById("ingredientGrid");
  if (!grid) return;
  grid.setAttribute("aria-busy", "false");
  grid.querySelectorAll(".ing-btn").forEach((btn) => {
    btn.disabled = false;
  });
}

export async function initializeOriginalTool() {
  const root = document.getElementById("adhdityTool");
  if (!root || root.dataset.legacyInit) return;
  root.dataset.legacyInit = "loading";

  const locale = window.__ADHDITY_LOCALE__ || DEFAULT_LOCALE;
  ensureI18n(locale);

  // Interactive picker first — do not parse meal catalogs on first paint.
  // That work is the main Lighthouse TBT cost.
  window.ADHdityMeals = window.ADHdityMeals || [];
  window.ADHdityGroceryRuns = window.ADHdityGroceryRuns || [];
  window.__ADHDITY_RECIPE_DETAILS__ = window.__ADHDITY_RECIPE_DETAILS__ || {};
  revealIngredientGrid();
  initSupportControls();
  initIngredientTool();
  initMascotBird();
  void initializePremium();
  // Unlock only after click handlers exist (avoids lost taps during boot).
  unlockIngredientGrid();
  root.dataset.legacyInit = "1";
  root.dataset.contentSource = "pending";

  let mealsPromise = null;
  const ensureMeals = () => {
    if (root.dataset.mealsReady === "1") return Promise.resolve();
    if (mealsPromise) return mealsPromise;
    mealsPromise = (async () => {
      const mealData = await loadMealData(locale);
      await yieldMain();
      const source = Array.isArray(mealData?.ADHdityMeals)
        ? mealData.ADHdityMeals
        : [];
      const cloned = new Array(source.length);
      const CHUNK = 100;
      for (let i = 0; i < source.length; i += CHUNK) {
        const end = Math.min(i + CHUNK, source.length);
        for (let j = i; j < end; j += 1) {
          const meal = source[j];
          cloned[j] = {
            ...meal,
            ingredients: Array.isArray(meal.ingredients)
              ? meal.ingredients.slice()
              : meal.ingredients,
            steps: Array.isArray(meal.steps) ? meal.steps.slice() : meal.steps,
          };
        }
        await yieldMain();
      }
      const content = normalizeMealContent({
        ADHdityMeals: cloned,
        ADHdityGroceryRuns: Array.isArray(mealData?.ADHdityGroceryRuns)
          ? mealData.ADHdityGroceryRuns.map((run) => ({ ...run }))
          : [],
      });
      window.ADHdityMeals = content.ADHdityMeals;
      window.ADHdityGroceryRuns = content.ADHdityGroceryRuns;
      // Enrich is display polish — skip bulk pass; matching does not need it.
      preferDinner();
      root.dataset.mealsReady = "1";
      root.dataset.contentSource = "bundled";

      void import("./planner.js").then((mod) => {
        mod.initPlanner();
        if (location.hash === "#adhdityPlanner") {
          document.getElementById("adhdityPlanner")?.scrollIntoView({ block: "start" });
        }
      });
      void loadRecipeDetails(locale).then(async (recipeDetails) => {
        window.__ADHDITY_RECIPE_DETAILS__ = recipeDetails;
        rememberRecipeDetails(recipeDetails);
        await initPortions();
        window.dispatchEvent(new Event("adhdity-portions-ready"));
      });
      if (locale === DEFAULT_LOCALE) {
        void loadOriginalContent(mealData, {
          url: import.meta.env.VITE_SUPABASE_URL,
          key: import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY,
        }).then(({ source: remoteSource }) => {
          root.dataset.contentSource = remoteSource;
        });
      }
    })();
    return mealsPromise;
  };
  window.ADHdityEnsureMeals = ensureMeals;

  // "Saved meals" links to #adhdityPlanner: the planner is built after meals
  // load, so load them now and scroll once it exists.
  const openPlanner = () => {
    if (location.hash !== "#adhdityPlanner") return;
    const el = document.getElementById("adhdityPlanner");
    if (el) el.scrollIntoView({ block: "start" });
    else void ensureMeals();
  };
  openPlanner();
  window.addEventListener("hashchange", openPlanner);

  // Prefetch catalogs only after a real user gesture (keeps lab TBT low).
  const armPrefetch = () => {
    void ensureMeals();
  };
  root.addEventListener("pointerdown", armPrefetch, {
    once: true,
    passive: true,
  });
  root.addEventListener("keydown", armPrefetch, { once: true });

  document.addEventListener("click", async (event) => {
    const button = event.target.closest(".adhdity-copy");
    if (!button) return;
    const label = button.querySelector("span");
    try {
      await navigator.clipboard.writeText("https://adhdity.com/");
      if (label) label.textContent = i18n.t("copy.copied");
      button.classList.add("copied");
      setTimeout(() => {
        if (label) label.textContent = i18n.t("copy.copy");
        button.classList.remove("copied");
      }, 1500);
    } catch {
      if (label) label.textContent = i18n.t("copy.domainFallback");
    }
  });
}