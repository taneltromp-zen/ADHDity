import { INGREDIENTS, ingredientButtonHTML, softHyphens } from "./initial-layout.js";
import {
  getSupportPreferences,
  matchesSupport,
  familiarNames,
  extrasMentioned,
} from "./support.js";
import i18n from "../i18n/index.js";

function t(key, options) {
  return i18n.t(key, options);
}
// Adapted from the owner's published WPCode snippet 874.
export function initIngredientTool() {
  "use strict";

  const root = document.getElementById("adhdityTool");
  if (!root) return;
  if (root.dataset.init === "1") return;
  root.dataset.init = "1";

  // -----------------------------
  // CONFIG
  // -----------------------------
  const MAX_INGREDIENTS = 2;

  // -----------------------------
  // INGREDIENTS (UI list)
  // -----------------------------

  // -----------------------------
  // DATA (live window refs — catalogs may arrive after first paint)
  // -----------------------------
  const meals = () => window.ADHdityMeals || [];
  const groceryRuns = () => window.ADHdityGroceryRuns || [];

  // -----------------------------
  // STATE
  // -----------------------------
  let selected = {};
  let selectedOrder = [];
  let results = [];
  let resultIdx = 0;
  let nothingMode = false;
  let groceryIdx = 0;
  let ctaScrollTimer;
  let prefsRelaxed = false;

  // -----------------------------
  // DOM
  // -----------------------------
  const infoEl = root.querySelector("#selectionInfo");
  const cookBtn = root.querySelector("#cookBtn");
  const clearBtn = root.querySelector("#clearBtn");
  const resultArea = root.querySelector("#resultArea");
  const nothingBtn = root.querySelector("#nothingBtn");
  const grid = root.querySelector("#ingredientGrid");

  if (!infoEl || !cookBtn || !clearBtn || !resultArea || !nothingBtn || !grid)
    return;

  // -----------------------------
  // SCROLL HELPERS
  // -----------------------------
  function scrollToCTA() {
    if (!cookBtn) return;

    try {
      cookBtn.scrollIntoView({
        behavior:
          getSupportPreferences().lessMotion ||
          window.matchMedia("(prefers-reduced-motion: reduce)").matches
            ? "instant"
            : "smooth",
        block: "center",
      });
    } catch {
      /* Browser capability unavailable. */
    }
  }

  function safeScroll() {
    clearTimeout(ctaScrollTimer);
    // Wait for the original portions/save controls and card layout to settle.
    requestAnimationFrame(() =>
      requestAnimationFrame(() => {
        resultArea.scrollIntoView({
          behavior:
            getSupportPreferences().lessMotion ||
            window.matchMedia("(prefers-reduced-motion: reduce)").matches
              ? "instant"
              : "smooth",
          block: "start",
        });
      }),
    );
  }

  // -----------------------------
  // ING GRID UI
  // -----------------------------
  INGREDIENTS.forEach(function (ing) {
    const btn =
      grid.querySelector(`[data-id="${ing.id}"]`) ||
      document.createElement("button");
    if (!btn.classList.contains("ing-btn")) {
      btn.className = "ing-btn";
      btn.type = "button";
      btn.dataset.id = ing.id;
      btn.setAttribute("aria-pressed", "false");
      const label = i18n.exists("ingredients." + ing.id)
        ? t("ingredients." + ing.id)
        : ing.name;
      btn.innerHTML = ingredientButtonHTML(ing, softHyphens(label));
      grid.appendChild(btn);
    } else {
      const labelEl = btn.querySelector(".label");
      if (labelEl) {
        labelEl.textContent = i18n.exists("ingredients." + ing.id)
          ? softHyphens(t("ingredients." + ing.id))
          : ing.name;
      }
    }
    btn.disabled = false;

    btn.addEventListener("click", function () {
      toggle(ing.id, btn);
    });
  });

  // -----------------------------
  // SELECTION HELPERS
  // -----------------------------
  function removeSelected(id) {
    if (!selected[id]) return;

    delete selected[id];

    const idx = selectedOrder.indexOf(id);
    if (idx !== -1) selectedOrder.splice(idx, 1);

    const btn = grid.querySelector(`.ing-btn[data-id="${id}"]`);
    if (btn) {
      btn.classList.remove("selected");
      btn.setAttribute("aria-pressed", "false");
    }
  }

  function toggle(id, btn) {
    clearTimeout(ctaScrollTimer);
    const adding = !selected[id];
    if (nothingMode) {
      nothingMode = false;
      nothingBtn.classList.remove("active");
      nothingBtn.setAttribute("aria-pressed", "false");
      resultArea.innerHTML = "";
    }

    if (selected[id]) {
      removeSelected(id);
    } else {
      if (selectedOrder.length >= MAX_INGREDIENTS) {
        const oldest = selectedOrder[0];
        removeSelected(oldest);
      }

      selected[id] = true;
      selectedOrder.push(id);
      btn.classList.add("selected");
      btn.setAttribute("aria-pressed", "true");
    }

    syncUI();

    if (adding && selectedOrder.length === 2) {
      ctaScrollTimer = setTimeout(function () {
        if (selectedOrder.length === 2 && !nothingMode) scrollToCTA();
      }, 120);
    }
  }

  function announce(message) {
    const status = root.querySelector("#mealStatus");
    if (!status || !message) return;
    status.textContent = "";
    requestAnimationFrame(() => {
      status.textContent = message;
    });
  }

  function focusResult() {
    const heading = resultArea.querySelector(".meal-name, .no-result p");
    if (heading) {
      if (!heading.hasAttribute("tabindex")) heading.tabIndex = -1;
      heading.focus({ preventScroll: true });
    } else {
      resultArea.focus({ preventScroll: true });
    }
  }

  function syncUI() {
    const n = selectedOrder.length;

    // Translation already includes the count — do not prefix another number.
    infoEl.textContent =
      n > 0
        ? t("tool.ingredientsSelected", { count: n })
        : t("tool.selectFoodHint");

    cookBtn.disabled = n === 0;
    clearBtn.classList.toggle("visible", n > 0);
    clearBtn.hidden = n === 0;
  }

  const resumeBtn = document.createElement("button");
  resumeBtn.type = "button";
  resumeBtn.className = "resume-meal";
  resumeBtn.hidden = true;
  resumeBtn.textContent = t("tool.resumeLastMeal");
  cookBtn.before(resumeBtn);
  let resumeState = null;
  try {
    resumeState = JSON.parse(
      sessionStorage.getItem("adhdity_cook_resume_v1") || "null",
    );
  } catch {
    /* Storage optional. */
  }
  if (
    resumeState &&
    typeof resumeState.name === "string" &&
    Array.isArray(resumeState.ingredients) &&
    Date.now() - resumeState.savedAt < 12 * 60 * 60 * 1000 &&
    meals().some((m) => m.name === resumeState.name)
  )
    resumeBtn.hidden = false;
  let restoreCompleted = 0;
  resumeBtn.onclick = () => {
    const meal = meals().find((m) => m.name === resumeState?.name);
    if (!meal) return;
    selected = {};
    selectedOrder = meal.ingredients.slice();
    selectedOrder.forEach((id) => (selected[id] = true));
    root.querySelectorAll(".ing-btn").forEach((b) => {
      const on = Boolean(selected[b.dataset.id]);
      b.classList.toggle("selected", on);
      b.setAttribute("aria-pressed", String(on));
    });
    syncUI();
    results = [{ meal }];
    resultIdx = 0;
    restoreCompleted = Number.isInteger(resumeState.completed)
      ? resumeState.completed
      : 0;
    renderMeal();
    safeScroll();
  };
  // -----------------------------
  // BUTTON EVENTS
  // -----------------------------
  clearBtn.addEventListener("click", function (event) {
    clearTimeout(ctaScrollTimer);
    selected = {};
    selectedOrder = [];
    nothingMode = false;
    nothingBtn.classList.remove("active");
    nothingBtn.setAttribute("aria-pressed", "false");

    const btns = root.querySelectorAll(".ing-btn");
    btns.forEach(function (btn) {
      btn.classList.remove("selected");
      btn.setAttribute("aria-pressed", "false");
    });

    resultArea.innerHTML = "";
    resumeBtn.hidden = !resumeState;
    resultArea.dataset.rewardFired = "0";
    results = [];
    syncUI();
    announce(t("tool.selectionCleared"));
    // The button hides itself: continue at the first food (detail 0 = keyboard).
    grid
      .querySelector(".ing-btn")
      ?.focus({ preventScroll: event.detail !== 0 });
  });

  nothingBtn.addEventListener("click", async function () {
    clearTimeout(ctaScrollTimer);
    selected = {};
    selectedOrder = [];

    const btns = root.querySelectorAll(".ing-btn");
    btns.forEach(function (btn) {
      btn.classList.remove("selected");
      btn.setAttribute("aria-pressed", "false");
    });

    syncUI();

    nothingMode = true;
    nothingBtn.classList.add("active");
    nothingBtn.setAttribute("aria-pressed", "true");
    if (!groceryRuns().length && typeof window.ADHdityEnsureMeals === "function") {
      try {
        await window.ADHdityEnsureMeals();
      } catch {
        /* falls through to the missing message */
      }
    }
    groceryIdx = Math.floor(Math.random() * Math.max(1, groceryRuns().length));

    renderGrocery();
    safeScroll();
  });

  cookBtn.addEventListener("click", async function () {
    if (typeof window.ADHdityEnsureMeals === "function") {
      cookBtn.disabled = true;
      try {
        await window.ADHdityEnsureMeals();
      } finally {
        cookBtn.disabled = selectedOrder.length === 0 && !nothingMode;
      }
    }
    if (!meals().length) {
      resultArea.innerHTML = `
        <div class="no-result">
          <span class="big-emoji" aria-hidden="true">⚠️</span>
          <p>${esc(t("tool.mealsNotLoaded"))}<br>${esc(t("tool.mealsNotLoadedHint"))}</p>
        </div>
      `;
      announce(t("tool.mealsNotLoaded"));
      focusResult();
      return;
    }

    const prefs = getSupportPreferences();
    let all = findMeals(true);
    prefsRelaxed = false;
    // Preferences like "no heat" can wipe common combos (eggs + bread).
    // Fall back to ingredient matches so every pantry combo still gets meals.
    if (
      !all.length &&
      (prefs.effort !== "any" || prefs.lessWashing || prefs.familiar)
    ) {
      all = findMeals(false);
      prefsRelaxed = all.length > 0;
    }
    const buckets = {};

    all.forEach(function (r) {
      const n = r.meal.ingredients.length;
      if (!buckets[n]) buckets[n] = [];
      buckets[n].push(r);
    });

    results = [];

    const counts = Object.keys(buckets)
      .map(Number)
      .sort(function (a, b) {
        return b - a;
      });

    counts.forEach(function (n) {
      const choices = shuffle(buckets[n]);
      results = results.concat(choices);
    });
    if (prefs.familiar && !prefsRelaxed) {
      const saved = familiarNames();
      results.sort(
        (a, b) =>
          Number(saved.has(b.meal.name)) - Number(saved.has(a.meal.name)),
      );
    }

    resultIdx = 0;
    renderMeal();
    safeScroll();
  });

  // -----------------------------
  // REWARD
  // -----------------------------
  function fireReward() {
    if (resultArea.dataset.rewardFired === "1") return;
    resultArea.dataset.rewardFired = "1";

    if (
      getSupportPreferences().lessMotion ||
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    )
      return;
    const toast = document.createElement("div");
    toast.className = "adhdity-reward-toast";
    // Spoken through #mealStatus: a region added with its text is often missed.
    toast.setAttribute("aria-hidden", "true");
    announce(t("tool.rewardDone"));
    toast.textContent = t("tool.rewardDone");

    toast.style.position = "fixed";
    toast.style.bottom = "24px";
    toast.style.left = "50%";
    toast.style.transform = "translateX(-50%)";
    toast.style.background = "#111";
    toast.style.color = "#fff";
    toast.style.padding = "10px 14px";
    toast.style.borderRadius = "999px";
    toast.style.fontSize = "14px";
    toast.style.fontWeight = "700";
    toast.style.zIndex = "9999";
    toast.style.opacity = "0";
    toast.style.transition = "opacity .2s ease";

    document.body.appendChild(toast);

    requestAnimationFrame(function () {
      toast.style.opacity = "1";
    });

    setTimeout(function () {
      toast.style.opacity = "0";
      setTimeout(function () {
        if (toast.parentNode) toast.parentNode.removeChild(toast);
      }, 200);
    }, 1800);

    if (navigator.vibrate) {
      navigator.vibrate(40);
    }
  }

  // -----------------------------
  // GROCERY MODE
  // -----------------------------
  function renderGrocery() {
    const runs = groceryRuns();
    if (!runs.length) {
      resultArea.innerHTML = `
        <div class="no-result">
          <span class="big-emoji">⚠️</span>
          <p>${esc(t("tool.groceryRunsMissing"))}</p>
        </div>
      `;
      return;
    }

    const run = runs[groceryIdx];

    let itemsHTML = "";
    run.items.forEach(function (item) {
      itemsHTML += `
        <li>
          <span class="item-name">
            <span class="item-emoji">${esc(item.emoji)}</span> ${esc(item.name)}
          </span>
          <span class="item-price">${esc(item.price)}</span>
        </li>
      `;
    });

    let stepsHTML = "";
    run.steps.forEach(function (s, index) {
      stepsHTML += `
        <button class="adhdity-step" type="button" data-step="${index + 1}">
          <span class="adhdity-step__row">
            <span class="adhdity-step__num">${index + 1}</span>
            <span class="adhdity-step__text">${esc(s)}</span>
            <span class="step-action" aria-hidden="true">${esc(t("tool.markDone"))}</span>
          </span>
        </button>
      `;
    });

    const tipHTML = run.tip
      ? `
        <div class="tip-box">
          <span class="tip-icon">💡</span>
          <span class="tip-text">${esc(run.tip)}</span>
        </div>
      `
      : "";

    const whyHTML = run.vibe
      ? `
        <div class="why-block">
          <p class="brain-reason"><strong>${esc(t("tool.whyItWorks"))}</strong> ${esc(run.vibe)}</p>
        </div>
      `
      : "";

    const counter = t("tool.groceryOptionsCounter", {
      current: groceryIdx + 1,
      total: runs.length,
    });

    resultArea.innerHTML = `
      <div class="grocery-card">
        <h2 class="meal-name">${esc(run.meal)}</h2>

        <div class="quick-meta" aria-label="${esc(t("tool.recipeQuickFactsAria"))}">
          <div class="quick-meta__item">
            <span class="quick-meta__icon">⏱</span>
            <span class="quick-meta__text">${esc(run.time)}</span>
          </div>
          <div class="quick-meta__item">
            <span class="quick-meta__icon">🧽</span>
            <span class="quick-meta__text">${esc(run.cleanup)}</span>
          </div>
        </div>

        <div class="needs-block">
          <p class="card-label">${esc(t("tool.groceryListLabel"))}</p>
          <ul class="grocery-items">${itemsHTML}</ul>

          <div class="grocery-total">
            <span>${esc(t("tool.total"))}</span>
            <span>${esc(run.total)}</span>
          </div>
        </div>

        <section class="adhdity-panel" id="stepsSection">
          <div class="adhdity-panel__head">
            <h2>${esc(t("tool.stepsDoneTitle", { count: run.steps.length }))}</h2>
            <button class="adhdity-linkbtn" id="resetStepsBtn" type="button" hidden>${esc(t("tool.reset"))}</button>
          </div>

          <div class="adhdity-progressWrap">
            <div class="adhdity-progressText" id="progressText"></div>
            <div class="adhdity-progressBar">
              <div class="adhdity-progressBar__fill" id="progressFill"></div>
            </div>
          </div>

          <div class="adhdity-steps" id="stepList">
            ${stepsHTML}
          </div>
        </section>

        ${tipHTML}
        ${whyHTML}

        <div class="card-footer">
          <span>${counter}</span>
        </div>
      </div>

      ${
        runs.length > 1
          ? `
          <button class="another-btn" id="anotherGroceryBtn" type="button">
            <span class="ri">↻</span> ${esc(t("tool.showAnotherGrocery"))}
          </button>
        `
          : ""
      }
    `;

    resultArea.dataset.rewardFired = "0";

    const ab = root.querySelector("#anotherGroceryBtn");
    if (ab) {
      ab.addEventListener("click", function () {
        groceryIdx = (groceryIdx + 1) % groceryRuns().length;
        renderGrocery();
        safeScroll();
      });
    }

    initResultSteps();
    announce(t("tool.groceryReady", { name: run.meal }));
    focusResult();
  }

  // -----------------------------
  // MEAL SEARCH
  // -----------------------------
  function findMeals(usePrefs = true) {
    const have = selectedOrder.slice();
    const prefs = getSupportPreferences();
    const out = [];

    meals().forEach(function (meal) {
      const missing = [];

      meal.ingredients.forEach(function (id) {
        if (have.indexOf(id) === -1) missing.push(id);
      });

      if (missing.length !== 0) return;
      if (usePrefs && !matchesSupport(meal, prefs)) return;
      out.push({ meal: meal });
    });

    out.sort(function (a, b) {
      return b.meal.ingredients.length - a.meal.ingredients.length;
    });

    return out;
  }

  function shuffle(arr) {
    const a = arr.slice();

    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      const t = a[i];
      a[i] = a[j];
      a[j] = t;
    }

    return a;
  }

  function ingName(id) {
    const key = `ingredients.${id}`;
    if (i18n.exists(key)) return t(key);
    for (let i = 0; i < INGREDIENTS.length; i++) {
      if (INGREDIENTS[i].id === id) return INGREDIENTS[i].name;
    }
    return id;
  }

  // -----------------------------
  // MEAL CARD (v2 — calmer layout)
  // -----------------------------
  const ICON_CLOCK =
    '<svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="12" r="9"></circle><path d="M12 7v5l3 2"></path></svg>';
  const ICON_BULB =
    '<svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-3.5 10.9c.6.5 1 1.2 1 2.1h5c0-.9.4-1.6 1-2.1A6 6 0 0 0 12 3z"></path></svg>';
  const ICON_AGAIN =
    '<svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 12a8 8 0 1 1-2.3-5.6"></path><path d="M20 4v5h-5"></path></svg>';

  function shortDesc(vibe) {
    const parts = String(vibe || "").match(/[^.!?]+[.!?]+/g) || [];
    return parts.slice(0, 2).join(" ").replace(/\s+/g, " ").trim();
  }

  function showPortions(meal) {
    const mealNeeds = resultArea.querySelector(".card-tags");
    if (!mealNeeds || !meal.portions || !window.ADHdityRenderPortions) return;
    const host = document.createElement("div");
    host.className = "adh-por-host";
    mealNeeds.replaceWith(host);
    window.ADHdityRenderPortions(meal, host);
  }

  // A quick user can open a recipe before the amounts have loaded.
  window.addEventListener("adhdity-portions-ready", () => {
    const name = resultArea.querySelector(".meal-name")?.textContent;
    const meal = name && meals().find((m) => m.name === name);
    if (meal) showPortions(meal);
  });

  function renderMeal() {
    if (!results.length) {
      resultArea.innerHTML = `
        <div class="no-result">
          <span class="big-emoji" aria-hidden="true">🤔</span>
          <p>${esc(t("tool.noMatch"))}</p><button type="button" class="reset-support">${esc(t("tool.resetFilters"))}</button>
        </div>
      `;
      resultArea.querySelector(".reset-support").onclick = () => {
        root.dispatchEvent(new Event("adhdity-reset-filters"));
        cookBtn.click();
      };
      announce(t("tool.noMatch"));
      focusResult();
      return;
    }

    // Amounts are added to the catalog after it loads: use the latest copy.
    const found = results[resultIdx].meal;
    const meal = meals().find((m) => m.name === found.name) || found;

    let tags = "";
    meal.ingredients.forEach(function (id) {
      tags += `<span class="card-tag">${esc(ingName(id))}</span>`;
    });

    let steps = "";
    meal.steps.forEach(function (s, index) {
      steps += `
        <button class="adhdity-step" type="button" data-step="${index + 1}">
          <span class="adhdity-step__row">
            <span class="adhdity-step__num">${index + 1}</span>
            <span class="adhdity-step__text">${esc(s)}</span>
            <span class="step-action" aria-hidden="true">${esc(t("tool.markDone"))}</span>
          </span>
        </button>
      `;
    });

    const desc = shortDesc(meal.vibe);
    const extras = extrasMentioned(meal);
    const extrasHTML = extras.length
      ? `<div class="recipe-extras"><strong>${esc(t("tool.alsoUsedTitle"))}</strong><ul>${extras.map((item) => `<li>${esc(item)}</li>`).join("")}</ul><p>${esc(t("tool.alsoUsedHint"))}</p></div>`
      : "";

    const tipHTML = meal.tip
      ? `
        <div class="tip-box rc-tip">
          <span class="rc-tip-icon">${ICON_BULB}</span>
          <div class="rc-tip-body">
            <span class="rc-tip-label">${esc(t("tool.proTip"))}</span>
            <span class="tip-text">${esc(meal.tip)}</span>
          </div>
        </div>
      `
      : "";

    const prefsNote = prefsRelaxed
      ? `<p class="prefs-relaxed">${esc(t("tool.prefsRelaxed"))} <button type="button" class="reset-support adhdity-linkbtn">${esc(t("tool.resetFilters"))}</button></p>`
      : "";

    resultArea.innerHTML = `
      <div class="result-card rc-v2">
        <p class="recipe-eyebrow">${esc(t("tool.yourMealIdea"))}</p>
        <div class="rc-head">
          <h2 class="meal-name">${esc(meal.name)}</h2>
          <div class="recipe-listen-slot"></div>
        </div>
        ${prefsNote}
        ${desc ? `<p class="rc-desc">${esc(desc)}</p>` : ""}

        <div class="rc-chips" aria-label="${esc(t("tool.recipeQuickFactsAria"))}">
          <span class="rc-chip">${ICON_CLOCK}${esc(meal.time)}</span>
          <span class="rc-chip">${esc(meal.cleanup)}</span>
        </div>

        <section class="needs-block rc-section">
          <h3 class="card-label rc-h rc-ingredients-title">${esc(t("tool.ingredientsTitle"))}</h3>
          <div class="card-tags">${tags}</div>
          ${extrasHTML}
          <p class="recipe-amount-hint">${esc(t("tool.amountHint"))}</p>
        </section>

        <section class="adhdity-panel rc-steps" id="stepsSection">
          <div class="adhdity-panel__head">
            <h2>${esc(t("tool.makeInSteps", { count: meal.steps.length }))}</h2>
            <button class="adhdity-linkbtn" id="resetStepsBtn" type="button" hidden>${esc(t("tool.reset"))}</button>
          </div>

          <div class="adhdity-progressWrap">
            <div class="adhdity-progressText" id="progressText"></div>
            <div class="adhdity-progressBar">
              <div class="adhdity-progressBar__fill" id="progressFill"></div>
            </div>
          </div>

          <p class="recipe-step-hint">${esc(t("tool.stepHint"))}</p>
          <div class="adhdity-steps" id="stepList">
            ${steps}
          </div>
        </section>

        ${tipHTML}
      </div>

      ${
        results.length > 1
          ? `
          <button class="another-btn rc-another" id="anotherBtn" type="button">
            ${ICON_AGAIN} ${esc(t("tool.anotherIdea"))} <span class="rc-count">${esc(t("tool.ideaCounter", { current: resultIdx + 1, total: results.length }))}</span>
          </button>
        `
          : ""
      }
    `;

    showPortions(meal);
    resultArea.dataset.rewardFired = "0";

    const ab = root.querySelector("#anotherBtn");
    if (ab) {
      ab.addEventListener("click", function () {
        resultIdx = (resultIdx + 1) % results.length;
        renderMeal();
        safeScroll();
      });
    }
    const relaxReset = resultArea.querySelector(".prefs-relaxed .reset-support");
    if (relaxReset) {
      relaxReset.addEventListener("click", function () {
        root.dispatchEvent(new Event("adhdity-reset-filters"));
        cookBtn.click();
      });
    }

    initResultSteps();
    const foundMessage = t("tool.mealFound", {
      name: meal.name,
      current: resultIdx + 1,
      total: results.length,
    });
    announce(
      prefsRelaxed
        ? `${t("tool.prefsRelaxed")} ${foundMessage}`
        : foundMessage,
    );
    focusResult();
  }

  // -----------------------------
  // STEP LOGIC
  // -----------------------------
  function initResultSteps() {
    const stepList = resultArea.querySelector("#stepList");
    const progressText = resultArea.querySelector("#progressText");
    const progressFill = resultArea.querySelector("#progressFill");
    const resetBtn = resultArea.querySelector("#resetStepsBtn");

    if (!stepList || !progressText || !progressFill) return;

    progressText.setAttribute("role", "status");
    progressText.setAttribute("aria-live", "polite");
    progressText.setAttribute("aria-atomic", "true");

    const steps = Array.from(stepList.querySelectorAll(".adhdity-step"));
    if (!steps.length) return;

    let completed = Math.max(0, Math.min(restoreCompleted, steps.length));
    restoreCompleted = 0;

    function updateUI() {
      const name = resultArea.querySelector(".meal-name")?.textContent;
      const meal = meals().find((m) => m.name === name);
      if (meal && completed < steps.length) {
        resumeState = {
          name,
          ingredients: meal.ingredients,
          completed,
          savedAt: Date.now(),
        };
        try {
          sessionStorage.setItem(
            "adhdity_cook_resume_v1",
            JSON.stringify(resumeState),
          );
        } catch {
          /* Storage optional. */
        }
        resumeBtn.hidden = true;
      }
      if (meal && completed === steps.length) {
        try {
          sessionStorage.removeItem("adhdity_cook_resume_v1");
        } catch {
          /* Storage optional. */
        }
        resumeState = null;
        resumeBtn.hidden = true;
      }
      steps.forEach(function (step, index) {
        const stepNum = index + 1;
        step.classList.remove("is-start", "is-active", "is-done");
        step.setAttribute(
          "aria-pressed",
          stepNum <= completed ? "true" : "false",
        );

        if (completed === 0 && stepNum === 1) {
          step.classList.add("is-start");
        } else if (stepNum <= completed) {
          step.classList.add("is-done");
        } else if (stepNum === completed + 1) {
          step.classList.add("is-active");
        }
      });

      if (resultArea.querySelector(".focus-cooking"))
        window.dispatchEvent(new Event("adhdity-reading-context"));
      if (completed >= steps.length) {
        progressText.textContent = t("tool.progressDone");
        fireReward();
      } else {
        progressText.textContent = t("tool.progressStep", {
          current: completed + 1,
          total: steps.length,
        });
      }

      progressFill.style.width = (completed / steps.length) * 100 + "%";

      if (resetBtn) {
        resetBtn.hidden = completed === 0;
      }
    }

    steps.forEach(function (step, index) {
      step.addEventListener("click", function () {
        const stepNum = index + 1;

        if (stepNum === completed + 1) {
          completed = stepNum;
          updateUI();
          if (resultArea.querySelector(".focus-cooking"))
            (
              steps[completed] ||
              resultArea.querySelector(".cooking-help__focus")
            )?.focus({ preventScroll: true });
        }
      });
    });

    if (resetBtn) {
      resetBtn.addEventListener("click", function () {
        completed = 0;
        resultArea.dataset.rewardFired = "0";
        updateUI();
        steps[0].focus({ preventScroll: true });
      });
    }

    updateUI();
  }

  // -----------------------------
  // UTIL
  // -----------------------------
  function esc(s) {
    return String(s)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#039;");
  }

  grid.setAttribute("aria-busy", "false");
  grid.setAttribute("aria-label", t("tool.foodsAria"));
  syncUI();
}
