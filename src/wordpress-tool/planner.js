// Adapted from the owner's published WPCode snippet 2026.
import i18n from "../i18n/index.js";

export function initPlanner() {
  "use strict";

  function tr(key, options) {
    return i18n.t(key, options);
  }

  var root = document.getElementById("adhdityTool");
  if (!root) return;
  if (root.dataset.plannerInit === "1") return;
  root.dataset.plannerInit = "1";

  var MEALS = window.ADHdityMeals || [];
  if (!MEALS.length) return;

  // -----------------------------
  // CONFIG
  // -----------------------------
  var STORAGE_KEY = "adhdity_planner_v1";
  var DAYS = ["mon", "tue", "wed", "thu", "fri"].map(function (d) {
    return tr("days." + d);
  });
  var MODE_RANK = { "Full Shutdown": 0, "Low Energy": 1, Functional: 2 };
  MODE_RANK[tr("modes.fullShutdown")] = 0;
  MODE_RANK[tr("modes.lowEnergy")] = 1;
  MODE_RANK[tr("modes.functional")] = 2;
  var BASICS = tr("planner.basicsPantry");
  var FREE_SAVES = 5; // free users can save this many meals

  // Ingredients are read from the tool's own buttons, so new ingredients
  // added to the tool show up here automatically. This list is only a fallback.
  var FALLBACK_INGREDIENTS = [
    "eggs",
    "tuna",
    "chicken",
    "beef",
    "bread",
    "rice",
    "pasta",
    "potatoes",
    "cheese",
    "milk",
    "yogurt",
    "onion",
    "garlic",
    "beans",
    "frozenveg",
    "bacon",
    "tomatoes",
    "peanutbutter",
    "tortillas",
    "noodles",
  ].map(function (id) {
    return {
      id: id,
      name: i18n.exists("ingredients." + id)
        ? tr("ingredients." + id)
        : id,
      emoji: "",
    };
  });

  function prettyName(id) {
    return String(id)
      .replace(/[-_]+/g, " ")
      .replace(/\b\w/g, function (c) {
        return c.toUpperCase();
      });
  }

  var EMOJI_BY_ID = {};
  FALLBACK_INGREDIENTS.forEach(function (f) {
    EMOJI_BY_ID[f.id] = f.emoji;
  });
  var EMOJI_GUESS = [
    [/bacon/i, "🥓"],
    [/tomato/i, "🍅"],
    [/peanut/i, "🫙"],
    [/tortilla|wrap/i, "🫓"],
    [/egg/i, "🥚"],
    [/tuna|fish|salmon/i, "🐟"],
    [/chicken/i, "🍗"],
    [/beef|mince|steak/i, "🥩"],
    [/bread|toast/i, "🍞"],
    [/rice/i, "🍚"],
    [/pasta|noodle/i, "🍝"],
    [/potato/i, "🥔"],
    [/cheese/i, "🧀"],
    [/milk/i, "🥛"],
    [/yog/i, "🥣"],
    [/onion/i, "🧅"],
    [/garlic/i, "🧄"],
    [/bean/i, "🫘"],
    [/veg|broccoli/i, "🥦"],
    [/sausage|hot ?dog/i, "🌭"],
    [/corn/i, "🌽"],
    [/banana/i, "🍌"],
    [/apple/i, "🍎"],
    [/oat/i, "🥣"],
    [/butter/i, "🧈"],
    [/ham/i, "🍖"],
  ];

  // true if the string contains an emoji (not plain text like "Eggs")
  function isEmoji(str) {
    return !!str && /[\u2190-\u2BFF\u2600-\u27BF\uD83C-\uDBFF]/.test(str);
  }

  function pickEmoji(id, name, found) {
    if (found) return found;
    if (EMOJI_BY_ID[id]) return EMOJI_BY_ID[id];
    var hay = id + " " + name;
    for (var i = 0; i < EMOJI_GUESS.length; i++) {
      if (EMOJI_GUESS[i][0].test(hay)) return EMOJI_GUESS[i][1];
    }
    return "🍽️";
  }

  function readToolIngredients() {
    var out = [];
    var btns = root.querySelectorAll("#ingredientGrid .ing-btn[data-id]");
    Array.prototype.forEach.call(btns, function (b) {
      var id = b.getAttribute("data-id");
      if (!id) return;
      var labelEl = b.querySelector(".label");
      var img = b.querySelector(".emoji img, img");
      var emojiEl = b.querySelector(".emoji");
      var name = labelEl
        ? labelEl.textContent.replace(/\u00AD/g, "").trim()
        : prettyName(id);
      var alt = img ? img.getAttribute("alt") || "" : "";
      var txt = emojiEl ? emojiEl.textContent.trim() : "";
      out.push({
        id: id,
        name: name,
        emoji: pickEmoji(
          id,
          name,
          isEmoji(alt) ? alt : isEmoji(txt) ? txt : "",
        ),
      });
    });
    return out;
  }

  var INGREDIENTS = readToolIngredients();
  if (!INGREDIENTS.length) INGREDIENTS = FALLBACK_INGREDIENTS.slice();

  var ING = {};
  INGREDIENTS.forEach(function (i) {
    ING[i.id] = i;
  });

  // Safety net: any ingredient a meal uses but the list is missing
  MEALS.forEach(function (m) {
    (m.ingredients || []).forEach(function (id) {
      if (ING[id]) return;
      var fb = FALLBACK_INGREDIENTS.filter(function (f) {
        return f.id === id;
      })[0];
      var item = fb || {
        id: id,
        name: prettyName(id),
        emoji: pickEmoji(id, prettyName(id), ""),
      };
      INGREDIENTS.push(item);
      ING[id] = item;
    });
  });

  var BY_NAME = {};
  MEALS.forEach(function (m) {
    BY_NAME[m.name] = m;
  });

  // -----------------------------
  // STATE (localStorage)
  // -----------------------------
  function emptyState() {
    return { safe: [], plan: [], pantry: [], checked: [] };
  }

  function loadState() {
    var s = emptyState();
    try {
      var raw = JSON.parse(localStorage.getItem(STORAGE_KEY));
      if (raw && typeof raw === "object") {
        ["safe", "plan", "pantry", "checked"].forEach(function (k) {
          if (Array.isArray(raw[k])) s[k] = raw[k];
        });
      }
    } catch {
      /* Browser capability unavailable. */
    }
    // Drop meals that were renamed or removed from the data file
    s.safe = s.safe.filter(function (n) {
      return BY_NAME[n];
    });
    s.plan = s.plan.filter(function (n) {
      return BY_NAME[n];
    });
    s.pantry = s.pantry.filter(function (id) {
      return ING[id];
    });
    return s;
  }

  function saveState() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      /* Browser capability unavailable. */
    }
  }

  var state = loadState();

  // -----------------------------
  // HELPERS
  // -----------------------------
  function esc(s) {
    return String(s)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#039;");
  }

  function shuffle(arr) {
    var a = arr.slice();
    for (var i = a.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var t = a[i];
      a[i] = a[j];
      a[j] = t;
    }
    return a;
  }

  function minutes(m) {
    var n = parseInt(String(m.time || ""), 10);
    return isNaN(n) ? 30 : n;
  }

  function dishCount(m) {
    var s = String(m.cleanup || "");
    if (/^0\b/.test(s)) return 0;
    var total = 0;
    (s.match(/\d+/g) || []).forEach(function (d) {
      total += parseInt(d, 10);
    });
    return total || 1;
  }

  // Lower = easier. Energy mode matters most, then time, then dishes.
  function effort(m) {
    var modeKey = m.modeKey || m.mode;
    var mode = Object.hasOwn(MODE_RANK, modeKey)
      ? MODE_RANK[modeKey]
      : Object.hasOwn(MODE_RANK, m.mode)
        ? MODE_RANK[m.mode]
        : 1;
    return mode * 100 + minutes(m) + dishCount(m) * 3;
  }

  function isSaved(name) {
    return state.safe.indexOf(name) !== -1;
  }

  // -----------------------------
  // PREMIUM (same logic as the Premium Paywall snippet)
  // -----------------------------
  function hasPaywall() {
    var p = window.ADHdityPremium;
    return !!(p && typeof p.isPremium === "function");
  }

  function isPremium() {
    if (!hasPaywall()) return true; // paywall snippet off = everything open
    return window.ADHdityPremium.isPremium();
  }

  function openPaywall(reason) {
    if (document.getElementById("adhdity-paywall-modal")) return;
    var p = window.ADHdityPremium;
    if (p && typeof p.showPaywall === "function")
      p.showPaywall(reason || "planner");
  }

  function requirePremium() {
    if (isPremium()) return true;
    openPaywall();
    return false;
  }

  // Counts one meal toward the free limit. Returns false if blocked.
  function countFreeMeal() {
    if (isPremium()) return true;
    var p = window.ADHdityPremium;
    if (p && typeof p.trackMeal === "function") return p.trackMeal() !== false;
    return true;
  }

  function lockHTML(title, text) {
    return (
      '<div class="adp-locked">' +
      '<p class="adp-locked__title">🔒 ' +
      title +
      "</p>" +
      '<p class="adp-note">' +
      text +
      "</p>" +
      '<button class="adp-btn" type="button" data-unlock>' +
      tr("planner.unlockPremium") +
      "</button>" +
      "</div>"
    );
  }

  function bindUnlock(container) {
    container.querySelectorAll("[data-unlock]").forEach(function (b) {
      b.addEventListener("click", function () {
        openPaywall("planner");
      });
    });
  }

  function toggleSaved(name) {
    var i = state.safe.indexOf(name);
    if (i === -1 && !isPremium() && state.safe.length >= FREE_SAVES) {
      openPaywall("saves");
      return false;
    }
    if (i === -1) state.safe.push(name);
    else state.safe.splice(i, 1);
    saveState();
    renderAll();
    syncStars();
    return true;
  }

  // Native emoji — instant, no /wp-content/emoji/*.svg network fetches.
  function ingIconHTML(id) {
    var i = ING[id];
    if (!i || !i.emoji) return "";
    return (
      '<span class="adp-ico" aria-hidden="true">' + esc(i.emoji) + "</span>"
    );
  }

  function ingHTML(id) {
    var i = ING[id];
  var label = i18n.exists("ingredients." + id)
      ? tr("ingredients." + id)
      : i
        ? i.name
        : id;
    return i ? ingIconHTML(id) + " " + esc(label) : esc(id);
  }

  function mealMeta(m) {
    return "⏱ " + esc(m.time || "") + "   🧽 " + esc(m.cleanup || "");
  }

  // Ingredients + tappable steps + tip for one meal
  function mealDetail(m) {
    return (
      '<div class="adp-detail">' +
      '<div class="adp-tags">' +
      m.ingredients
        .map(function (id) {
          return '<span class="adp-tag">' + ingHTML(id) + "</span>";
        })
        .join("") +
      "</div>" +
      "<ol>" +
      m.steps
        .map(function (st) {
          return (
            '<li><button class="adp-step" type="button" aria-pressed="false">' +
            esc(st) +
            "</button></li>"
          );
        })
        .join("") +
      "</ol>" +
      (m.tip
        ? '<div class="adp-tip"><span class="adp-tip__icon">💡</span><span>' +
          esc(m.tip) +
          "</span></div>"
        : "") +
      '<p class="adp-note">' +
      tr("planner.detailStepHint") +
      "</p>" +
      "</div>"
    );
  }

  function bindStepTicks(container) {
    container.querySelectorAll(".adp-detail li").forEach(function (li) {
      var step = li.querySelector(".adp-step");
      step.addEventListener("click", function () {
        var done = li.classList.toggle("is-done");
        step.setAttribute("aria-pressed", String(done));
      });
    });
  }

  // -----------------------------
  // STYLES — load 13-planner.css once (skips if PHP enqueue already added it)
  // -----------------------------

  // -----------------------------
  // SHELL
  // -----------------------------
  var shell = document.createElement("section");
  shell.className = "adp";
  shell.id = "adhdityPlanner";
  shell.innerHTML =
    '<h2 class="adp-title">' +
    tr("planner.title") +
    "</h2>" +
    '<p class="adp-sub">' +
    tr("planner.subtitle") +
    "</p>" +
    '<div class="adp-tabs" role="tablist">' +
    '<button class="adp-tab" role="tab" data-tab="safe" type="button"></button>' +
    '<button class="adp-tab" role="tab" data-tab="plan" type="button">' +
    tr("planner.tabPlan") +
    "</button>" +
    '<button class="adp-tab" role="tab" data-tab="grocery" type="button">' +
    tr("planner.tabGrocery") +
    "</button>" +
    '<button class="adp-tab" role="tab" data-tab="tired" type="button">' +
    tr("planner.tabTired") +
    "</button>" +
    "</div>" +
    '<div class="adp-panel" data-panel="safe"></div>' +
    '<div class="adp-panel" data-panel="plan" hidden></div>' +
    '<div class="adp-panel" data-panel="grocery" hidden></div>' +
    '<div class="adp-panel" data-panel="tired" hidden></div>';

  root.parentNode.insertBefore(shell, root.nextSibling);

  // Status regions must exist before their text changes, or screen readers
  // may not announce it (WCAG 4.1.3).
  var plannerStatus = document.createElement("p");
  plannerStatus.id = "adpStatus";
  plannerStatus.className = "ar-sr-only";
  plannerStatus.setAttribute("role", "status");
  plannerStatus.setAttribute("aria-live", "polite");
  shell.appendChild(plannerStatus);
  var toastHost = document.createElement("div");
  toastHost.id = "adpToasts";
  toastHost.setAttribute("role", "status");
  toastHost.setAttribute("aria-live", "polite");
  document.body.appendChild(toastHost);

  var sayTimer = 0;
  function say(message, delay) {
    clearTimeout(sayTimer);
    plannerStatus.textContent = "";
    if (!message) return;
    sayTimer = setTimeout(function () {
      plannerStatus.textContent = message;
    }, delay || 60);
  }

  // Rendering replaces buttons. Put focus back on the same control, or on
  // its closest remaining neighbour (WCAG 2.4.3).
  var FOCUS_ATTRS = ["data-open", "data-remove", "data-cook", "data-swap", "data-pantry", "data-got", "data-goto", "data-unlock"];
  function keepFocus(render) {
    var el = document.activeElement;
    var panel = el && el.closest ? el.closest("#adhdityPlanner .adp-panel") : null;
    if (!panel) return render();
    var attr = FOCUS_ATTRS.filter(function (a) {
      return el.hasAttribute(a);
    })[0];
    var value = attr && el.getAttribute(attr);
    var id = el.id;
    var list = attr
      ? Array.prototype.slice.call(panel.querySelectorAll("[" + attr + "]"))
      : [];
    var index = list.indexOf(el);
    var result = render();
    if (el.isConnected) return result;
    var next = id ? document.getElementById(id) : null;
    if (!next && attr) {
      list = Array.prototype.slice.call(panel.querySelectorAll("[" + attr + "]"));
      next =
        list.filter(function (b) {
          return b.getAttribute(attr) === value;
        })[0] || list[Math.min(index, list.length - 1)];
    }
    if (!next || next.disabled) next = panel.querySelector("#adpSearch, button, a[href], input");
    if (next) next.focus({ preventScroll: true });
    return result;
  }

  var panels = {};
  Array.prototype.forEach.call(
    shell.querySelectorAll(".adp-panel"),
    function (p) {
      panels[p.getAttribute("data-panel")] = p;
    },
  );
  var tabs = shell.querySelectorAll(".adp-tab");

  function showTab(name) {
    Array.prototype.forEach.call(tabs, function (t) {
      t.setAttribute(
        "aria-selected",
        t.getAttribute("data-tab") === name ? "true" : "false",
      );
    });
    Object.keys(panels).forEach(function (k) {
      panels[k].hidden = k !== name;
    });
  }

  Array.prototype.forEach.call(tabs, function (t) {
    t.addEventListener("click", function () {
      showTab(t.getAttribute("data-tab"));
    });
  });

  function toast(msg) {
    toastHost.replaceChildren();
    var el = document.createElement("div");
    el.className = "adp-toast";
    el.textContent = msg;
    toastHost.appendChild(el);
    setTimeout(function () {
      if (el.parentNode) el.parentNode.removeChild(el);
    }, 5000);
  }

  // -----------------------------
  // 1. MY SAFE FOODS
  // -----------------------------
  var searchQuery = "";
  var openSafe = "";

  function renderSafe() {
    var p = panels.safe;
    var n = state.safe.length;

    var listHTML = n
      ? '<ul class="adp-list">' +
        state.safe
          .map(function (name) {
            var m = BY_NAME[name];
            var open = openSafe === name;
            return (
              "<li>" +
              '<div class="adp-row">' +
              '<button class="adp-open" type="button" data-open="' +
              esc(name) +
              '" aria-expanded="' +
              open +
              '">' +
              '<span class="adp-row__name">' +
              esc(name) +
              '<span class="adp-chev" aria-hidden="true">▾</span></span>' +
              '<span class="adp-row__meta">' +
              mealMeta(m) +
              "</span>" +
              "</button>" +
              '<button class="adp-icon" type="button" data-remove="' +
              esc(name) +
              '" aria-label="' +
              esc(tr("planner.removeAria", { name: name })) +
              '">✕</button>' +
              "</div>" +
              (open ? mealDetail(m) : "") +
              "</li>"
            );
          })
          .join("") +
        "</ul>"
      : "";

    var hintHTML;
    if (n === 0) {
      hintHTML =
        '<p class="adp-note"><strong>' +
        tr("planner.emptySafeTitle") +
        "</strong> " +
        tr("planner.emptySafeBody") +
        "</p>" +
        '<p class="adp-note">' +
        tr("planner.emptySafeHow") +
        "</p>";
    } else if (n < 5) {
      hintHTML =
        '<p class="adp-note">' + tr("planner.savedCountMin5", { count: n }) + "</p>";
    } else if (n < 10) {
      hintHTML =
        '<p class="adp-note">' + tr("planner.savedCountSweet", { count: n }) + "</p>";
    } else {
      hintHTML =
        '<p class="adp-note">' + tr("planner.savedCountNice", { count: n }) + "</p>";
    }

    if (!isPremium()) {
      var left = Math.max(0, FREE_SAVES - n);
      if (left > 0) {
        hintHTML +=
          '<p class="adp-note adp-free-count">' +
          tr("planner.freeSaves", { used: n, max: FREE_SAVES }) +
          ' <button class="adp-linkbtn" type="button" data-unlock>' +
          tr("planner.getUnlimited") +
          "</button></p>";
      } else {
        hintHTML +=
          '<div class="adp-locked adp-locked--inline">' +
          '<p class="adp-locked__title">🔒 ' +
          tr("planner.lockedSavesTitle") +
          "</p>" +
          '<p class="adp-note">' +
          tr("planner.lockedSavesBody") +
          "</p>" +
          '<button class="adp-btn" type="button" data-unlock>' +
      tr("planner.unlockPremium") +
      "</button>" +
          "</div>";
      }
    }

    p.innerHTML =
      hintHTML +
      listHTML +
      '<label class="adp-h3" for="adpSearch">' +
      tr("planner.addMealLabel") +
      "</label>" +
      '<input class="adp-search" id="adpSearch" type="search" placeholder="' +
      esc(tr("planner.searchPlaceholder")) +
      '" autocomplete="off" value="' +
      esc(searchQuery) +
      '">' +
      '<ul class="adp-list" id="adpSearchResults"></ul>';

    p.querySelectorAll("[data-remove]").forEach(function (b) {
      b.addEventListener("click", function () {
        if (toggleSaved(b.getAttribute("data-remove")) !== false)
          toast(tr("planner.toastRemoved"));
      });
    });
    p.querySelectorAll("[data-open]").forEach(function (b) {
      b.addEventListener("click", function () {
        var name = b.getAttribute("data-open");
        openSafe = openSafe === name ? "" : name;
        keepFocus(renderSafe);
      });
    });
    bindStepTicks(p);
    bindUnlock(p);

    var input = p.querySelector("#adpSearch");
    input.addEventListener("input", function () {
      searchQuery = input.value;
      renderSearchResults();
      var found = panels.safe.querySelectorAll("[data-add]").length;
      say(
        !searchQuery.trim()
          ? ""
          : found
            ? tr("planner.searchFound", { count: found })
            : tr("planner.noSearchMatch"),
        500,
      );
    });
    renderSearchResults();
  }

  function renderSearchResults() {
    var out = panels.safe.querySelector("#adpSearchResults");
    if (!out) return;
    var q = searchQuery.trim().toLowerCase();
    if (!q) {
      out.innerHTML = "";
      return;
    }

    var hits = MEALS.filter(function (m) {
      if (isSaved(m.name)) return false;
      var hay =
        m.name.toLowerCase() +
        " " +
        m.ingredients
          .map(function (id) {
            return (ING[id] ? ING[id].name : id).toLowerCase();
          })
          .join(" ");
      return hay.indexOf(q) !== -1;
    }).slice(0, 8);

    out.innerHTML = hits.length
      ? hits
          .map(function (m) {
            return (
              '<li class="adp-row">' +
              '<div class="adp-row__main"><span class="adp-row__name">' +
              esc(m.name) +
              "</span>" +
              '<span class="adp-row__meta">' +
              mealMeta(m) +
              "</span></div>" +
              '<button class="adp-icon" type="button" data-add="' +
              esc(m.name) +
              '" aria-label="' +
              esc(tr("planner.saveAria", { name: m.name })) +
              '">+</button>' +
              "</li>"
            );
          })
          .join("")
      : '<li class="adp-note">' + tr("planner.noSearchMatch") + "</li>";

    out.querySelectorAll("[data-add]").forEach(function (b) {
      b.addEventListener("click", function () {
        if (toggleSaved(b.getAttribute("data-add")) === false) return;
        toast(tr("planner.toastSaved"));
        var inp = panels.safe.querySelector("#adpSearch");
        if (inp) {
          inp.focus();
        }
      });
    });
  }

  // -----------------------------
  // 2. PLAN MY WEEK
  // -----------------------------
  var openCook = -1;

  function makePlan() {
    if (!requirePremium()) return;
    var pool = shuffle(state.safe);
    var plan = [];
    while (plan.length < DAYS.length && pool.length) {
      plan.push(pool[plan.length % pool.length]);
    }
    state.plan = plan;
    state.checked = [];
    openCook = -1;
    saveState();
  }

  function swapDay(i) {
    if (!requirePremium()) return;
    var others = state.safe.filter(function (n) {
      return state.plan.indexOf(n) === -1;
    });
    if (!others.length)
      others = state.safe.filter(function (n) {
        return n !== state.plan[i];
      });
    if (!others.length) return;
    state.plan[i] = others[Math.floor(Math.random() * others.length)];
    state.checked = [];
    saveState();
    renderAll();
    say(DAYS[i] + ": " + state.plan[i]);
  }

  function renderPlan() {
    var p = panels.plan;
    var n = state.safe.length;

    if (!isPremium()) {
      p.innerHTML = lockHTML(
        tr("planner.lockPlanTitle"),
        tr("planner.lockPlanBody"),
      );
      bindUnlock(p);
      return;
    }

    if (!n) {
      p.innerHTML =
        '<p class="adp-note">' +
        tr("planner.planNeedSaves") +
        "</p>" +
        '<button class="adp-btn" type="button" data-goto="safe">' +
        tr("planner.goSafeFoods") +
        "</button>";
      p.querySelector("[data-goto]").addEventListener("click", function () {
        showTab("safe");
      });
      return;
    }

    var repeatNote =
      n < DAYS.length
        ? '<p class="adp-note">' + tr("planner.repeatNote", { count: n }) + "</p>"
        : "";

    var rows = state.plan
      .map(function (name, i) {
        var m = BY_NAME[name];
        var open = openCook === i;
        return (
          "<li>" +
          '<div class="adp-row">' +
          '<span class="adp-day">' +
          DAYS[i] +
          "</span>" +
          '<button class="adp-open" type="button" data-cook="' +
          i +
          '" aria-expanded="' +
          open +
          '">' +
          '<span class="adp-row__name">' +
          esc(name) +
          '<span class="adp-chev" aria-hidden="true">▾</span></span>' +
          '<span class="adp-row__meta">' +
          mealMeta(m) +
          "</span>" +
          "</button>" +
          '<button class="adp-icon" type="button" data-swap="' +
          i +
          '" aria-label="' +
          esc(tr("planner.swapAria", { day: DAYS[i] })) +
          '">↻</button>' +
          "</div>" +
          (open ? mealDetail(m) : "") +
          "</li>"
        );
      })
      .join("");

    p.innerHTML =
      repeatNote +
      '<div class="adp-actions">' +
      '<button class="adp-btn" type="button" id="adpMakePlan">' +
      (state.plan.length ? tr("planner.newWeek") : tr("planner.planWeek")) +
      "</button>" +
      (state.plan.length
        ? '<button class="adp-btn adp-btn--ghost" type="button" data-goto="grocery">' +
          tr("planner.seeGrocery") +
          "</button>"
        : "") +
      "</div>" +
      (rows ? '<ul class="adp-list">' + rows + "</ul>" : "");

    p.querySelector("#adpMakePlan").addEventListener("click", function () {
      makePlan();
      renderAll();
      if (state.plan.length) say(tr("planner.planReady"));
    });
    var go = p.querySelector("[data-goto]");
    if (go)
      go.addEventListener("click", function () {
        showTab("grocery");
      });

    p.querySelectorAll("[data-swap]").forEach(function (b) {
      b.addEventListener("click", function () {
        swapDay(parseInt(b.getAttribute("data-swap"), 10));
      });
    });
    p.querySelectorAll("[data-cook]").forEach(function (b) {
      b.addEventListener("click", function () {
        var i = parseInt(b.getAttribute("data-cook"), 10);
        openCook = openCook === i ? -1 : i;
        keepFocus(renderPlan);
      });
    });
    bindStepTicks(p);
  }

  // -----------------------------
  // 3. GROCERY LIST
  // -----------------------------
  function groceryItems() {
    var counts = {};
    state.plan.forEach(function (name) {
      var m = BY_NAME[name];
      if (!m) return;
      m.ingredients.forEach(function (id) {
        counts[id] = (counts[id] || 0) + 1;
      });
    });
    var ids = INGREDIENTS.map(function (i) {
      return i.id;
    }).filter(function (id) {
      return counts[id];
    });
    return {
      buy: ids.filter(function (id) {
        return state.pantry.indexOf(id) === -1;
      }),
      have: ids.filter(function (id) {
        return state.pantry.indexOf(id) !== -1;
      }),
      counts: counts,
    };
  }

  function groceryText() {
    var g = groceryItems();
    var lines = [tr("planner.listHeader"), ""];
    g.buy.forEach(function (id) {
      lines.push(
        "☐ " +
          (ING[id] ? ING[id].name : id) +
          (g.counts[id] > 1
            ? " " + tr("planner.mealsMultiplier", { count: g.counts[id] })
            : ""),
      );
    });
    lines.push(tr("planner.basicsLine", { basics: BASICS }));
    lines.push("", tr("planner.thisWeek"));
    state.plan.forEach(function (name, i) {
      lines.push(DAYS[i] + ": " + name);
    });
    return lines.join("\n");
  }

  function copyText(text) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      return navigator.clipboard.writeText(text);
    }
    return new Promise(function (resolve, reject) {
      try {
        var ta = document.createElement("textarea");
        ta.value = text;
        ta.style.position = "fixed";
        ta.style.opacity = "0";
        document.body.appendChild(ta);
        ta.select();
        document.execCommand("copy");
        document.body.removeChild(ta);
        resolve();
      } catch (e) {
        reject(e);
      }
    });
  }

  function renderGrocery() {
    var p = panels.grocery;

    if (!isPremium()) {
      p.innerHTML = lockHTML(
        tr("planner.lockGroceryTitle"),
        tr("planner.lockGroceryBody"),
      );
      bindUnlock(p);
      return;
    }

    if (!state.plan.length) {
      p.innerHTML =
        '<p class="adp-note">' +
        tr("planner.groceryNeedPlan") +
        "</p>" +
        '<button class="adp-btn" type="button" data-goto="plan">' +
        tr("planner.goPlanWeek") +
        "</button>";
      p.querySelector("[data-goto]").addEventListener("click", function () {
        showTab("plan");
      });
      return;
    }

    var g = groceryItems();

    var buyHTML = g.buy
      .map(function (id) {
        var got = state.checked.indexOf(id) !== -1;
        return (
          '<label class="adp-check' +
          (got ? " is-got" : "") +
          '">' +
          '<input type="checkbox" data-got="' +
          id +
          '"' +
          (got ? " checked" : "") +
          ">" +
          "<span>" +
          ingHTML(id) +
          (g.counts[id] > 1
            ? " <small>" +
              tr("planner.mealsMultiplier", { count: g.counts[id] }) +
              "</small>"
            : "") +
          "</span>" +
          "</label>"
        );
      })
      .join("");

    var haveHTML = g.have.length
      ? '<p class="adp-h3">' +
        tr("planner.alreadyHome") +
        '</p><p class="adp-note">' +
        g.have
          .map(function (id) {
            return esc(ING[id].name);
          })
          .join(", ") +
        "</p>"
      : "";

    var canShare = typeof navigator.share === "function";

    p.innerHTML =
      (g.buy.length
        ? '<p class="adp-h3">' + tr("planner.toBuy") + "</p>" + buyHTML
        : '<p class="adp-note">' + tr("planner.haveEverything") + "</p>") +
      "<p class=\"adp-note\">" +
      tr("planner.basicsNote", { basics: BASICS }) +
      "</p>" +
      haveHTML +
      '<div class="adp-actions">' +
      (canShare
        ? '<button class="adp-btn" type="button" id="adpShare">' +
          tr("planner.sendPhone") +
          "</button>"
        : "") +
      '<button class="adp-btn' +
      (canShare ? " adp-btn--ghost" : "") +
      '" type="button" id="adpCopy">' +
      tr("planner.copyList") +
      "</button>" +
      '<a class="adp-btn adp-btn--ghost" id="adpEmail" href="#">' +
      tr("planner.emailMe") +
      "</a>" +
      "</div>" +
      '<p class="adp-note">' +
      tr("planner.groceryTip") +
      "</p>";

    p.querySelectorAll("[data-got]").forEach(function (cb) {
      cb.addEventListener("change", function () {
        var id = cb.getAttribute("data-got");
        var i = state.checked.indexOf(id);
        if (cb.checked && i === -1) state.checked.push(id);
        if (!cb.checked && i !== -1) state.checked.splice(i, 1);
        saveState();
        cb.parentNode.classList.toggle("is-got", cb.checked);
      });
    });

    var shareBtn = p.querySelector("#adpShare");
    if (shareBtn) {
      shareBtn.addEventListener("click", function () {
        if (!requirePremium()) return;
        navigator
          .share({ title: tr("planner.shareTitle"), text: groceryText() })
          .catch(function () {});
      });
    }

    p.querySelector("#adpCopy").addEventListener("click", function () {
      copyText(groceryText())
        .then(function () {
          toast(tr("planner.toastCopied"));
        })
        .catch(function () {
          toast(tr("planner.toastCopyFailed"));
        });
    });

    var mail = p.querySelector("#adpEmail");
    mail.href =
      "mailto:?subject=" +
      encodeURIComponent(tr("planner.emailSubject")) +
      "&body=" +
      encodeURIComponent(groceryText());
  }

  // -----------------------------
  // 4. NO ENERGY TONIGHT
  // -----------------------------
  var tiredResults = [];
  var tiredIdx = 0;
  var tiredMissingOne = false;

  function findTired() {
    var have = state.pantry;
    var fits = MEALS.filter(function (m) {
      return m.ingredients.every(function (id) {
        return have.indexOf(id) !== -1;
      });
    });

    var sortFn = function (a, b) {
      // Like the meal tool: meals that use more of what you picked come first
      var ia = (a.ingredients || []).length,
        ib = (b.ingredients || []).length;
      if (ia !== ib) return ib - ia;
      // Then safe foods, then easiest
      var sa = isSaved(a.name) ? 0 : 1;
      var sb = isSaved(b.name) ? 0 : 1;
      if (sa !== sb) return sa - sb;
      return effort(a) - effort(b);
    };

    if (fits.length) {
      tiredMissingOne = false;
      return fits.sort(sortFn);
    }

    // Nothing fits: easiest meals that need just one more thing
    tiredMissingOne = true;
    return MEALS.filter(function (m) {
      var missing = m.ingredients.filter(function (id) {
        return have.indexOf(id) === -1;
      });
      return missing.length === 1;
    }).sort(sortFn);
  }

  function renderTired() {
    var p = panels.tired;

    var chips = INGREDIENTS.map(function (i) {
      var on = state.pantry.indexOf(i.id) !== -1;
      return (
        '<button class="adp-chip" type="button" data-pantry="' +
        i.id +
        '" aria-pressed="' +
        on +
        '">' +
        ingHTML(i.id) +
        "</button>"
      );
    }).join("");

    p.innerHTML =
      '<p class="adp-note">' +
      tr("planner.tiredIntro") +
      "</p>" +
      '<div class="adp-chips">' +
      chips +
      "</div>" +
      '<div class="adp-actions"><button class="adp-btn" type="button" id="adpTiredGo"' +
      (state.pantry.length ? "" : " disabled") +
      ">" +
      tr("planner.tiredGo") +
      "</button></div>" +
      '<div id="adpTiredOut"></div>';

    p.querySelectorAll("[data-pantry]").forEach(function (b) {
      b.addEventListener("click", function () {
        var id = b.getAttribute("data-pantry");
        var i = state.pantry.indexOf(id);
        if (i === -1) state.pantry.push(id);
        else state.pantry.splice(i, 1);
        saveState();
        b.setAttribute("aria-pressed", i === -1 ? "true" : "false");
        p.querySelector("#adpTiredGo").disabled = !state.pantry.length;
        if (state.plan.length) renderGrocery(); // pantry changes the grocery list
      });
    });

    p.querySelector("#adpTiredGo").addEventListener("click", function () {
      if (!countFreeMeal()) return;
      tiredResults = findTired();
      tiredIdx = 0;
      renderTiredPick();
      sayTired();
    });

    if (tiredResults.length) renderTiredPick();
  }

  function sayTired() {
    say(
      tiredResults.length
        ? tr("tool.mealFound", {
            name: tiredResults[tiredIdx].name,
            current: tiredIdx + 1,
            total: tiredResults.length,
          })
        : tr("planner.tiredNothing"),
    );
  }

  function renderTiredPick() {
    var out = panels.tired.querySelector("#adpTiredOut");
    if (!out) return;

    if (!tiredResults.length) {
      out.innerHTML =
        '<p class="adp-note">' + tr("planner.tiredNothing") + "</p>";
      return;
    }

    var m = tiredResults[tiredIdx];
    var extra = "";
    if (tiredMissingOne) {
      var missing = m.ingredients.filter(function (id) {
        return state.pantry.indexOf(id) === -1;
      });
      extra =
        '<p class="adp-note">' +
        tr("planner.tiredNeedOne", {
          item: ING[missing[0]] ? ING[missing[0]].name : missing[0],
        }) +
        "</p>";
    }

    out.innerHTML =
      extra +
      '<div class="adp-pick">' +
      "<h3>" +
      esc(m.name) +
      (isSaved(m.name) ? " ★" : "") +
      "</h3>" +
      '<p class="adp-row__meta">' +
      mealMeta(m) +
      "</p>" +
      mealDetail(m) +
      "</div>" +
      '<div class="adp-actions">' +
      (tiredResults.length > 1
        ? '<button class="adp-btn adp-btn--ghost" type="button" id="adpTiredNext">' +
          tr("planner.tiredSomethingElse") +
          "</button>"
        : "") +
      '<button class="adp-btn adp-btn--ghost" type="button" id="adpTiredSave">' +
      (isSaved(m.name) ? tr("planner.tiredSaved") : tr("planner.tiredSave")) +
      "</button>" +
      "</div>";

    bindStepTicks(out);

    var next = out.querySelector("#adpTiredNext");
    if (next)
      next.addEventListener("click", function () {
        tiredIdx = (tiredIdx + 1) % tiredResults.length;
        keepFocus(renderTiredPick);
        sayTired();
      });

    out.querySelector("#adpTiredSave").addEventListener("click", function () {
      var was = isSaved(m.name);
      if (toggleSaved(m.name) !== false)
        toast(was ? tr("planner.toastRemoved") : tr("planner.toastSaved"));
    });
  }

  // -----------------------------
  // ★ SAVE BUTTON ON EXISTING MEAL CARDS (no edits to Snippet 2)
  // -----------------------------
  var resultArea = root.querySelector("#resultArea");

  function syncStars() {
    if (!resultArea) return;
    var card = resultArea.querySelector(".result-card");
    if (!card) return;
    var nameEl = card.querySelector(".meal-name");
    if (!nameEl) return;
    var name = nameEl.textContent.trim();
    if (!BY_NAME[name]) return;

    var btn = card.querySelector(".adp-star");
    if (!btn) {
      btn = document.createElement("button");
      btn.type = "button";
      btn.className = "adp-star";
      btn.addEventListener("click", function () {
        var was = isSaved(name);
        if (toggleSaved(name) === false) return;
        toast(was ? tr("planner.toastRemoved") : tr("planner.toastSavedLong"));
      });
      nameEl.parentNode.insertBefore(btn, nameEl.nextSibling);
    }
    var saved = isSaved(name);
    btn.setAttribute("aria-pressed", saved ? "true" : "false");
    btn.textContent = saved ? tr("planner.starInSafe") : tr("planner.starSave");
  }

  if (resultArea && "MutationObserver" in window) {
    new MutationObserver(function () {
      syncStars();
    }).observe(resultArea, { childList: true });
  }

  // -----------------------------
  // RENDER
  // -----------------------------
  function renderTabs() {
    var lock = isPremium() ? "" : "🔒 ";
    shell.querySelector('[data-tab="safe"]').textContent = state.safe.length
      ? tr("planner.tabSafeCount", { count: state.safe.length })
      : tr("planner.tabSafe");
    shell.querySelector('[data-tab="plan"]').textContent =
      lock + tr("planner.tabPlan");
    shell.querySelector('[data-tab="grocery"]').textContent =
      lock + tr("planner.tabGrocery");
  }

  function renderAll() {
    renderTabs();
    keepFocus(function () {
      renderSafe();
      renderPlan();
      renderGrocery();
      renderTired();
    });
  }

  window.addEventListener("adhdity-premium-change", () => {
    renderAll();
    syncStars();
  });
  renderAll();
  showTab(state.safe.length >= 1 && state.plan.length ? "plan" : "safe");
  syncStars();
}
