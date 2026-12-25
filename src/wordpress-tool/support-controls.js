import {
  DEFAULT_TIMER_SECONDS,
  MAX_TIMER_SECONDS,
  formatTimer,
  parseTimerInput,
  stepDurations,
} from "./timing.js";
import { PREFERENCES_HTML, DISPLAY_SETTINGS_HTML } from "./initial-layout.js";
import { getSupportPreferences, saveSupportPreferences } from "./support.js";
import i18n from "../i18n/index.js";

function t(key, options) {
  return i18n.t(key, options);
}
const NOTES = "adhdity_meal_notes_v1";
export function initSupportControls() {
  const root = document.getElementById("adhdityTool");
  if (!root || root.dataset.supportInit) return;
  root.dataset.supportInit = "1";
  const grid = root.querySelector("#ingredientGrid"),
    area = root.querySelector("#resultArea");
  let options = root.querySelector(".meal-preferences");
  if (!options) {
    options = document.createElement("section");
    options.className = "meal-preferences";
    options.setAttribute("aria-label", t("preferences.cookingAria"));
    options.innerHTML = PREFERENCES_HTML;
    grid.after(options);
  }
  let displaySettings = root.querySelector(".display-settings");
  if (!displaySettings) {
    displaySettings = document.createElement("details");
    displaySettings.className = "cooking-options display-settings";
    displaySettings.innerHTML = DISPLAY_SETTINGS_HTML;
    root.querySelector(".app-footer").after(displaySettings);
  }
  const sync = () => {
    const p = getSupportPreferences();
    options
      .querySelectorAll("[data-effort]")
      .forEach((b) =>
        b.setAttribute("aria-pressed", String(b.dataset.effort === p.effort)),
      );
    options.querySelector("#supportWashing").checked = p.lessWashing;
    options.querySelector("#supportFamiliar").checked = p.familiar;
    displaySettings.querySelector("#supportMotion").checked = p.lessMotion;
    document.documentElement.dataset.lessMotion = String(p.lessMotion);
    let saved = [];
    try {
      saved =
        JSON.parse(localStorage.getItem("adhdity_planner_v1") || "{}").safe ||
        [];
    } catch {
      /* Storage optional. */
    }
    const hasSaved = Array.isArray(saved) && saved.length > 0;
    options.querySelector("#supportFamiliar").disabled = !hasSaved;
    options.querySelector("#familiarHint").textContent = hasSaved
      ? t("preferences.familiarHintActive")
      : t("preferences.familiarHintDisabled");
    const labels = [];
    if (p.effort === "quick") labels.push(t("preferences.labelQuick"));
    if (p.effort === "noheat") labels.push(t("preferences.labelNoHeat"));
    if (p.lessWashing) labels.push(t("preferences.labelFewerDishes"));
    if (p.familiar && hasSaved) labels.push(t("preferences.labelSavedFirst"));
    const selected = root.querySelectorAll(
      '.ing-btn[aria-pressed="true"]',
    ).length;
    const message = !selected
      ? t("preferences.pickFoods")
      : labels.length
        ? `${t("preferences.nextMealPrefix")} ${labels.join(" · ")}. ${t("preferences.nextMealSuffix")}`
        : t("preferences.ready");
    const feedback = options.querySelector("#preferenceSummary");
    if (feedback.textContent !== message) feedback.textContent = message;
    options.querySelector("#supportReset").hidden = labels.length === 0;
  };
  const change = (patch) => {
    saveSupportPreferences({ ...getSupportPreferences(), ...patch });
    sync();
  };
  options
    .querySelectorAll("[data-effort]")
    .forEach((b) => (b.onclick = () => change({ effort: b.dataset.effort })));
  options.querySelector("#supportWashing").onchange = (e) =>
    change({ lessWashing: e.target.checked });
  options.querySelector("#supportFamiliar").onchange = (e) =>
    change({ familiar: e.target.checked });
  displaySettings.querySelector("#supportMotion").onchange = (e) =>
    change({ lessMotion: e.target.checked });
  const reset = () =>
    change({ effort: "any", lessWashing: false, familiar: false });
  options.querySelector("#supportReset").onclick = () => {
    reset();
    // The button hides itself, so keep focus in the same group.
    options
      .querySelector('[data-effort="any"]')
      .focus({ preventScroll: true });
  };
  root.addEventListener("adhdity-reset-filters", reset);
  window.addEventListener("storage", sync);
  window.addEventListener("adhdity-support-change", sync);
  document.addEventListener("click", (event) => {
    if (
      event.target.closest(
        ".adp-star,[data-add],[data-remove],.ing-btn,#clearBtn",
      )
    )
      queueMicrotask(sync);
  });
  sync();
  const timer = document.createElement("details");
  timer.className = "cooking-options cooking-timer";
  timer.hidden = true;
  timer.id = "cookingTimer";
  timer.setAttribute("aria-live", "off");
  timer.innerHTML =
    `<summary>${t("timer.summary")}</summary><div class="cooking-options__body"><p class="timer-source"></p><div class="timer-presets" role="group" aria-label="${t("timer.presetsAria")}"></div><label for="cookMinutes">${t("timer.timeLabel")}</label><div class="timer-adjust"><button type="button" data-adjust="-30" aria-label="${t("timer.subtractAria")}">−</button><input id="cookMinutes" type="text" inputmode="decimal" value="05:00" maxlength="8" aria-describedby="timerTimeHint"><button type="button" data-adjust="30" aria-label="${t("timer.addAria")}">+</button></div><small id="timerTimeHint">${t("timer.hint")}</small><div class="cooking-timer__actions"><button type="button" data-timer="start">${t("timer.start")}</button><button type="button" data-timer="pause" disabled>${t("timer.pause")}</button><button type="button" data-timer="reset">${t("timer.reset")}</button></div><output class="timer-display" aria-label="${t("timer.remainingAria")}">05:00</output><p class="timer-meal"></p><p role="status" aria-live="polite"></p><p>${t("timer.disclaimer")}</p></div>`;
  area.before(timer);
  let remaining = DEFAULT_TIMER_SECONDS * 1000,
    deadline = 0,
    interval = null,
    running = false,
    started = false,
    defaultChoice = null;
  const display = timer.querySelector("output"),
    status = timer.querySelector("[role=status]"),
    pause = timer.querySelector("[data-timer=pause]");
  display.setAttribute("aria-live", "off");
  const input = timer.querySelector("input");
  const source = timer.querySelector(".timer-source");
  const paint = () => {
    display.textContent = formatTimer(remaining / 1000);
  };
  const selectTime = (seconds, choice = null) => {
    input.value = formatTimer(seconds);
    source.textContent = choice
      ? choice.range
        ? t("timer.sourceStepLonger", {
            step: choice.step,
            label: choice.label,
          })
        : t("timer.sourceStep", { step: choice.step, label: choice.label })
      : t("timer.sourceDefault");
    if (!started) {
      remaining = seconds * 1000;
      paint();
    }
  };
  const adjust = (delta) => {
    const seconds = parseTimerInput(input.value) || DEFAULT_TIMER_SECONDS;
    input.value = formatTimer(
      Math.max(1, Math.min(MAX_TIMER_SECONDS, seconds + delta)),
    );
    source.textContent = t("timer.yourTime");
    if (!started) {
      remaining = parseTimerInput(input.value) * 1000;
      paint();
    }
  };
  timer.querySelectorAll("[data-adjust]").forEach((button) => {
    button.onclick = () => adjust(Number(button.dataset.adjust));
  });
  input.addEventListener("keydown", (event) => {
    if (event.key === "ArrowUp" || event.key === "ArrowDown") {
      event.preventDefault();
      adjust(event.key === "ArrowUp" ? 30 : -30);
    }
  });
  input.addEventListener("input", () => {
    source.textContent = t("timer.yourTime");
    const seconds = parseTimerInput(input.value);
    if (!started && seconds !== null) {
      remaining = seconds * 1000;
      paint();
    }
  });
  const tick = () => {
    if (!running) return;
    remaining = Math.max(0, deadline - Date.now());
    paint();
    if (!remaining) {
      clearInterval(interval);
      running = false;
      pause.disabled = true;
      status.textContent = t("timer.finished");
    }
  };
  timer.querySelector("[data-timer=start]").onclick = () => {
    const seconds = parseTimerInput(input.value);
    if (seconds === null) {
      status.textContent = t("timer.invalidTime");
      input.setAttribute("aria-invalid", "true");
      return;
    }
    input.removeAttribute("aria-invalid");
    clearInterval(interval);
    remaining = seconds * 1000;
    input.value = formatTimer(seconds);
    deadline = Date.now() + remaining;
    running = true;
    started = true;
    pause.disabled = false;
    pause.textContent = t("timer.pause");
    status.textContent = t("timer.started");
    timer.querySelector(".timer-meal").textContent =
      area.querySelector(".meal-name")?.textContent || t("timer.defaultMealName");
    paint();
    interval = setInterval(tick, 250);
  };
  pause.onclick = () => {
    if (running) {
      remaining = Math.max(0, deadline - Date.now());
      running = false;
      clearInterval(interval);
      pause.textContent = t("timer.resume");
      status.textContent = t("timer.paused");
    } else {
      deadline = Date.now() + remaining;
      running = true;
      interval = setInterval(tick, 250);
      pause.textContent = t("timer.pause");
      status.textContent = t("timer.resumed");
    }
    paint();
  };
  timer.querySelector("[data-timer=reset]").onclick = () => {
    clearInterval(interval);
    running = false;
    started = false;
    remaining = (defaultChoice?.seconds || DEFAULT_TIMER_SECONDS) * 1000;
    pause.disabled = true;
    pause.textContent = t("timer.pause");
    selectTime(defaultChoice?.seconds || DEFAULT_TIMER_SECONDS, defaultChoice);
    status.textContent = t("timer.resetStatus");
    paint();
  };
  document.addEventListener("visibilitychange", () => {
    if (!document.hidden) tick();
  });
  const attach = () => {
    const card = area.querySelector(".result-card,.grocery-card");
    timer.hidden = !card && !started;
    if (!card) {
      area.before(timer);
      return;
    }
    if (card.querySelector(".cooking-help")) return;
    const choices = stepDurations(
      Array.from(
        card.querySelectorAll(".adhdity-step__text"),
        (node) => node.textContent,
      ),
    );
    defaultChoice = choices[0] || null;
    const presets = timer.querySelector(".timer-presets");
    presets.replaceChildren();
    presets.hidden = choices.length === 0;
    for (const choice of choices) {
      const button = document.createElement("button");
      button.type = "button";
      button.dataset.stepTime = String(choice.seconds);
      button.textContent = t("timer.sourceStep", {
        step: choice.step,
        label: choice.label,
      });
      button.onclick = () => selectTime(choice.seconds, choice);
      presets.appendChild(button);
    }
    if (!started)
      selectTime(
        defaultChoice?.seconds || DEFAULT_TIMER_SECONDS,
        defaultChoice,
      );
    const shortcut = document.createElement("button");
    shortcut.type = "button";
    shortcut.className = "rc-chip rc-timer-shortcut";
    shortcut.textContent = t("timer.setTimer");
    shortcut.setAttribute("aria-controls", "cookingTimer");
    shortcut.onclick = () => {
      timer.open = true;
      timer.scrollIntoView({ block: "center", behavior: "instant" });
      timer.querySelector("input").focus({ preventScroll: true });
    };
    (card.querySelector(".rc-chips,.quick-meta") || card).append(shortcut);
    // Keep the full recipe out of a live region (too noisy). Progress uses #progressText / #mealStatus.
    area.removeAttribute("aria-live");
    area.removeAttribute("aria-atomic");
    const controls = document.createElement("div");
    controls.className = "cooking-help";
    const focus = document.createElement("button");
    focus.type = "button";
    focus.className = "cooking-help__focus";
    focus.textContent = t("cookHelp.oneStep");
    focus.setAttribute("aria-pressed", "false");
    focus.onclick = () => {
      const on = card.classList.toggle("focus-cooking");
      focus.setAttribute("aria-pressed", String(on));
      focus.textContent = on ? t("cookHelp.showAll") : t("cookHelp.oneStep");
      const progress = card.querySelector("#progressText");
      progress?.setAttribute("role", "status");
      progress?.setAttribute("aria-live", "polite");
      window.dispatchEvent(new Event("adhdity-reading-context"));
    };
    controls.append(timer, focus);
    const note = document.createElement("details");
    note.className = "cooking-note";
    const summary = document.createElement("summary");
    summary.textContent = t("cookHelp.noteSummary");
    const label = document.createElement("label");
    label.textContent = t("cookHelp.noteLabel");
    const input = document.createElement("textarea");
    input.maxLength = 300;
    input.rows = 2;
    label.append(input);
    const saved = document.createElement("p");
    saved.setAttribute("role", "status");
    const name = card.querySelector(".meal-name")?.textContent || "";
    try {
      const raw = JSON.parse(localStorage.getItem(NOTES) || "{}");
      const notes =
        raw && typeof raw === "object" && !Array.isArray(raw) ? raw : {};
      input.value = typeof notes[name] === "string" ? notes[name] : "";
    } catch {
      /* Storage optional. */
    }
    input.addEventListener("input", () => {
      try {
        const raw = JSON.parse(localStorage.getItem(NOTES) || "{}");
        const notes =
          raw && typeof raw === "object" && !Array.isArray(raw) ? raw : {};
        notes[name] = input.value;
        localStorage.setItem(NOTES, JSON.stringify(notes));
        saved.textContent = t("cookHelp.noteSaved");
      } catch {
        saved.textContent = t("cookHelp.noteSaveFailed");
      }
    });
    note.append(summary, label, saved);
    controls.append(note);
    card.querySelector("#stepsSection")?.before(controls);
  };
  new MutationObserver(attach).observe(area, { childList: true });
  attach();
}
