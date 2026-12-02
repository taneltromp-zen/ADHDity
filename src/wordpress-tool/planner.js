// Adapted from the owner's published WPCode snippet 2026.
export function initPlanner() {
  "use strict";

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
  var DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri"];
  var MODE_RANK = { "Full Shutdown": 0, "Low Energy": 1, Functional: 2 };
  var BASICS = "Oil, butter, salt";
  var FREE_SAVES = 5; // free users can save this many meals

  // Ingredients are read from the tool's own buttons, so new ingredients
  // added to the tool show up here automatically. This list is only a fallback.
  var FALLBACK_INGREDIENTS = [
    { id: "eggs", name: "Eggs", emoji: "🥚" },
    { id: "tuna", name: "Canned Tuna", emoji: "🐟" },
    { id: "chicken", name: "Chicken", emoji: "🍗" },
    { id: "beef", name: "Ground Beef", emoji: "🥩" },
    { id: "bread", name: "Bread", emoji: "🍞" },
    { id: "rice", name: "Rice", emoji: "🍚" },
    { id: "pasta", name: "Pasta", emoji: "🍝" },
    { id: "potatoes", name: "Potatoes", emoji: "🥔" },
    { id: "cheese", name: "Cheese", emoji: "🧀" },
    { id: "milk", name: "Milk", emoji: "🥛" },
    { id: "yogurt", name: "Yogurt", emoji: "🥣" },
    { id: "onion", name: "Onion", emoji: "🧅" },
    { id: "garlic", name: "Garlic", emoji: "🧄" },
    { id: "beans", name: "Canned Beans", emoji: "🫘" },
    { id: "frozenveg", name: "Frozen Veggies", emoji: "🥦" },
  ];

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
    [/peanut/i, "🥜"],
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
      var name = labelEl ? labelEl.textContent.trim() : prettyName(id);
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
    var mode = Object.hasOwn(MODE_RANK, m.mode) ? MODE_RANK[m.mode] : 1;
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
      '<button class="adp-btn" type="button" data-unlock>Unlock Premium</button>' +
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

  // Icon = the same emoji artwork WordPress uses on the tool (s.w.org SVG).
  // Built from the emoji itself, so lazy-load or caching plugins can't break it.
  var EMOJI_CDN = "/wp-content/emoji/";

  function emojiFile(emoji) {
    var cps = [];
    Array.from(String(emoji)).forEach(function (ch) {
      var hex = ch.codePointAt(0).toString(16);
      if (hex !== "fe0f") cps.push(hex);
    });
    return cps.join("-") + ".svg";
  }

  function ingIconHTML(id) {
    var i = ING[id];
    if (!i || !i.emoji) return "";
    return (
      '<img src="' +
      EMOJI_CDN +
      emojiFile(i.emoji) +
      '" alt="' +
      esc(i.emoji) +
      '" ' +
      'class="adp-ico" width="20" height="20" decoding="async" ' +
      ">"
    );
  }

  function ingHTML(id) {
    var i = ING[id];
    return i ? ingIconHTML(id) + " " + esc(i.name) : esc(id);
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
          return "<li>" + esc(st) + "</li>";
        })
        .join("") +
      "</ol>" +
      (m.tip
        ? '<div class="adp-tip"><span class="adp-tip__icon">💡</span><span>' +
          esc(m.tip) +
          "</span></div>"
        : "") +
      '<p class="adp-note">Tap a step when it is done.</p>' +
      "</div>"
    );
  }

  function bindStepTicks(container) {
    container.querySelectorAll(".adp-detail li").forEach(function (li) {
      li.addEventListener("click", function () {
        li.classList.toggle("is-done");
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
    '<h2 class="adp-title">Your food, planned for you</h2>' +
    '<p class="adp-sub">Save the meals you actually eat. We plan the week and write the list.</p>' +
    '<div class="adp-tabs" role="tablist">' +
    '<button class="adp-tab" role="tab" data-tab="safe" type="button"></button>' +
    '<button class="adp-tab" role="tab" data-tab="plan" type="button">Plan my week</button>' +
    '<button class="adp-tab" role="tab" data-tab="grocery" type="button">Grocery list</button>' +
    '<button class="adp-tab" role="tab" data-tab="tired" type="button">No energy tonight</button>' +
    "</div>" +
    '<div class="adp-panel" data-panel="safe"></div>' +
    '<div class="adp-panel" data-panel="plan" hidden></div>' +
    '<div class="adp-panel" data-panel="grocery" hidden></div>' +
    '<div class="adp-panel" data-panel="tired" hidden></div>';

  root.parentNode.insertBefore(shell, root.nextSibling);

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
    var el = document.createElement("div");
    el.className = "adp-toast";
    el.textContent = msg;
    document.body.appendChild(el);
    setTimeout(function () {
      if (el.parentNode) el.parentNode.removeChild(el);
    }, 1800);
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
              '" aria-label="Remove ' +
              esc(name) +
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
        '<p class="adp-note"><strong>No meals saved yet.</strong> Save the meals you like, and we plan your week from them.</p>' +
        '<p class="adp-note">How: type a food below (like "eggs") and tap <strong>+</strong> next to a meal.</p>';
    } else if (n < 5) {
      hintHTML =
        '<p class="adp-note">' +
        n +
        " saved. Save at least 5 so your week has no repeats.</p>";
    } else if (n < 10) {
      hintHTML =
        '<p class="adp-note">' + n + " saved. 10–15 is the sweet spot.</p>";
    } else {
      hintHTML = '<p class="adp-note">' + n + " saved. Nice list.</p>";
    }

    if (!isPremium()) {
      var left = Math.max(0, FREE_SAVES - n);
      if (left > 0) {
        hintHTML +=
          '<p class="adp-note adp-free-count">Free: ' +
          n +
          " of " +
          FREE_SAVES +
          " saves used. " +
          '<button class="adp-linkbtn" type="button" data-unlock>Get unlimited</button></p>';
      } else {
        hintHTML +=
          '<div class="adp-locked adp-locked--inline">' +
          '<p class="adp-locked__title">🔒 You used your 5 free saves</p>' +
          '<p class="adp-note">Premium gives you unlimited saved meals, a weekly plan and a grocery list.</p>' +
          '<button class="adp-btn" type="button" data-unlock>Unlock Premium</button>' +
          "</div>";
      }
    }

    p.innerHTML =
      hintHTML +
      listHTML +
      '<label class="adp-h3" for="adpSearch">Add a meal</label>' +
      '<input class="adp-search" id="adpSearch" type="search" placeholder="Type a food: eggs, pasta, toast…" autocomplete="off" value="' +
      esc(searchQuery) +
      '">' +
      '<ul class="adp-list" id="adpSearchResults"></ul>';

    p.querySelectorAll("[data-remove]").forEach(function (b) {
      b.addEventListener("click", function () {
        toggleSaved(b.getAttribute("data-remove"));
      });
    });
    p.querySelectorAll("[data-open]").forEach(function (b) {
      b.addEventListener("click", function () {
        var name = b.getAttribute("data-open");
        openSafe = openSafe === name ? "" : name;
        renderSafe();
      });
    });
    bindStepTicks(p);
    bindUnlock(p);

    var input = p.querySelector("#adpSearch");
    input.addEventListener("input", function () {
      searchQuery = input.value;
      renderSearchResults();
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
              '" aria-label="Save ' +
              esc(m.name) +
              '">+</button>' +
              "</li>"
            );
          })
          .join("")
      : '<li class="adp-note">No match. Try an ingredient like "rice".</li>';

    out.querySelectorAll("[data-add]").forEach(function (b) {
      b.addEventListener("click", function () {
        if (toggleSaved(b.getAttribute("data-add")) === false) return;
        toast("Saved ★");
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
  }

  function renderPlan() {
    var p = panels.plan;
    var n = state.safe.length;

    if (!isPremium()) {
      p.innerHTML = lockHTML(
        "Plan my week is Premium",
        "Pick 5 dinners from your safe foods in one tap, swap any day, and see the steps. Premium also gives you unlimited meals.",
      );
      bindUnlock(p);
      return;
    }

    if (!n) {
      p.innerHTML =
        '<p class="adp-note">Save a few meals first. Then one tap plans your week.</p>' +
        '<button class="adp-btn" type="button" data-goto="safe">Go to My safe foods</button>';
      p.querySelector("[data-goto]").addEventListener("click", function () {
        showTab("safe");
      });
      return;
    }

    var repeatNote =
      n < DAYS.length
        ? '<p class="adp-note">You have ' +
          n +
          " saved, so some meals repeat. Save more to mix it up.</p>"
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
          '" aria-label="Swap ' +
          DAYS[i] +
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
      (state.plan.length ? "↻ New week" : "Plan my week") +
      "</button>" +
      (state.plan.length
        ? '<button class="adp-btn adp-btn--ghost" type="button" data-goto="grocery">See grocery list</button>'
        : "") +
      "</div>" +
      (rows ? '<ul class="adp-list">' + rows + "</ul>" : "");

    p.querySelector("#adpMakePlan").addEventListener("click", function () {
      makePlan();
      renderAll();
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
        renderPlan();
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
    var lines = ["ADHDity grocery list", ""];
    g.buy.forEach(function (id) {
      lines.push(
        "☐ " +
          ING[id].name +
          (g.counts[id] > 1 ? " (x" + g.counts[id] + " meals)" : ""),
      );
    });
    lines.push("☐ Basics if you are out: " + BASICS);
    lines.push("", "This week:");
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
        "Grocery list is Premium",
        "Your week turns into a shopping list you can tick off and send to your phone.",
      );
      bindUnlock(p);
      return;
    }

    if (!state.plan.length) {
      p.innerHTML =
        '<p class="adp-note">Plan your week first. The list writes itself.</p>' +
        '<button class="adp-btn" type="button" data-goto="plan">Go to Plan my week</button>';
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
            ? " <small>(x" + g.counts[id] + " meals)</small>"
            : "") +
          "</span>" +
          "</label>"
        );
      })
      .join("");

    var haveHTML = g.have.length
      ? '<p class="adp-h3">Already at home</p><p class="adp-note">' +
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
        ? '<p class="adp-h3">To buy</p>' + buyHTML
        : '<p class="adp-note">You already have everything. Nice.</p>') +
      '<p class="adp-note">Plus basics if you are out: ' +
      esc(BASICS) +
      ".</p>" +
      haveHTML +
      '<div class="adp-actions">' +
      (canShare
        ? '<button class="adp-btn" type="button" id="adpShare">📱 Send to phone</button>'
        : "") +
      '<button class="adp-btn' +
      (canShare ? " adp-btn--ghost" : "") +
      '" type="button" id="adpCopy">Copy list</button>' +
      '<a class="adp-btn adp-btn--ghost" id="adpEmail" href="#">Email it to me</a>' +
      "</div>" +
      '<p class="adp-note">Tip: tick things off in the store. Your list stays here when you come back.</p>';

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
          .share({ title: "Grocery list", text: groceryText() })
          .catch(function () {});
      });
    }

    p.querySelector("#adpCopy").addEventListener("click", function () {
      copyText(groceryText())
        .then(function () {
          toast("Copied. Paste it anywhere.");
        })
        .catch(function () {
          toast("Could not copy. Try Email.");
        });
    });

    var mail = p.querySelector("#adpEmail");
    mail.href =
      "mailto:?subject=" +
      encodeURIComponent("Grocery list") +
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
      '<p class="adp-note">Tap what is in your kitchen. We remember it for next time.</p>' +
      '<div class="adp-chips">' +
      chips +
      "</div>" +
      '<div class="adp-actions"><button class="adp-btn" type="button" id="adpTiredGo"' +
      (state.pantry.length ? "" : " disabled") +
      ">Just tell me what to eat</button></div>" +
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
    });

    if (tiredResults.length) renderTiredPick();
  }

  function renderTiredPick() {
    var out = panels.tired.querySelector("#adpTiredOut");
    if (!out) return;

    if (!tiredResults.length) {
      out.innerHTML =
        '<p class="adp-note">Nothing works with that. Toast counts as dinner tonight. 🍞</p>';
      return;
    }

    var m = tiredResults[tiredIdx];
    var extra = "";
    if (tiredMissingOne) {
      var missing = m.ingredients.filter(function (id) {
        return state.pantry.indexOf(id) === -1;
      });
      extra =
        '<p class="adp-note">Nothing fits exactly. You only need one more thing: <strong>' +
        esc(ING[missing[0]] ? ING[missing[0]].name : missing[0]) +
        "</strong>.</p>";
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
        ? '<button class="adp-btn adp-btn--ghost" type="button" id="adpTiredNext">↻ Something else</button>'
        : "") +
      '<button class="adp-btn adp-btn--ghost" type="button" id="adpTiredSave">' +
      (isSaved(m.name) ? "★ Saved" : "☆ Save to safe foods") +
      "</button>" +
      "</div>";

    bindStepTicks(out);

    var next = out.querySelector("#adpTiredNext");
    if (next)
      next.addEventListener("click", function () {
        tiredIdx = (tiredIdx + 1) % tiredResults.length;
        renderTiredPick();
      });

    out.querySelector("#adpTiredSave").addEventListener("click", function () {
      toggleSaved(m.name);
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
        toast(was ? "Removed from safe foods" : "Saved to your safe foods ★");
      });
      nameEl.parentNode.insertBefore(btn, nameEl.nextSibling);
    }
    var saved = isSaved(name);
    btn.setAttribute("aria-pressed", saved ? "true" : "false");
    btn.textContent = saved ? "★ In my safe foods" : "☆ Save to my safe foods";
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
    shell.querySelector('[data-tab="safe"]').textContent =
      "My safe foods" +
      (state.safe.length ? " (" + state.safe.length + ")" : "");
    shell.querySelector('[data-tab="plan"]').textContent =
      lock + "Plan my week";
    shell.querySelector('[data-tab="grocery"]').textContent =
      lock + "Grocery list";
  }

  function renderAll() {
    renderTabs();
    renderSafe();
    renderPlan();
    renderGrocery();
    renderTired();
  }

  window.addEventListener("adhdity-premium-change", () => {
    renderAll();
    syncStars();
  });
  renderAll();
  showTab(state.safe.length >= 1 && state.plan.length ? "plan" : "safe");
  syncStars();
}
