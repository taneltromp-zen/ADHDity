import {
  DEFAULT_TIMER_SECONDS,
  MAX_TIMER_SECONDS,
  formatTimer,
  parseTimerInput,
  stepDurations,
} from "./timing.js";
import { PREFERENCES_HTML, DISPLAY_SETTINGS_HTML } from "./initial-layout.js";
import { getSupportPreferences, saveSupportPreferences } from "./support.js";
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
    options.setAttribute("aria-label", "Cooking preferences");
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
      ? "Your saved meals appear first when they match"
      : "Save a meal with ☆ to use this";
    const labels = [];
    if (p.effort === "quick") labels.push("10 min max");
    if (p.effort === "noheat") labels.push("no heat");
    if (p.lessWashing) labels.push("fewer dishes");
    if (p.familiar && hasSaved) labels.push("saved meals first");
    const selected = root.querySelectorAll(
      '.ing-btn[aria-pressed="true"]',
    ).length;
    const message = !selected
      ? "Pick up to two foods to get started."
      : labels.length
        ? "Next meal: " + labels.join(" · ") + ". Tap Find my meal to apply."
        : "Ready? Tap Find my meal below.";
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
  options.querySelector("#supportReset").onclick = reset;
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
    '<summary>Cooking timer</summary><div class="cooking-options__body"><p class="timer-source"></p><div class="timer-presets" role="group" aria-label="Times from recipe steps"></div><label for="cookMinutes">Time (min:sec)</label><div class="timer-adjust"><button type="button" data-adjust="-30" aria-label="Subtract 30 seconds">−</button><input id="cookMinutes" type="text" inputmode="decimal" value="05:00" maxlength="8" aria-describedby="timerTimeHint"><button type="button" data-adjust="30" aria-label="Add 30 seconds">+</button></div><small id="timerTimeHint">−/+ changes 30 seconds. You can type minutes or min:sec.</small><div class="cooking-timer__actions"><button type="button" data-timer="start">Start timer</button><button type="button" data-timer="pause" disabled>Pause timer</button><button type="button" data-timer="reset">Reset timer</button></div><output class="timer-display" aria-label="Time remaining">05:00</output><p class="timer-meal"></p><p role="status" aria-live="polite"></p><p>Keep this tab open. Use an appliance timer if you close it. A finished timer does not check whether food is cooked.</p></div>';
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
      ? `Step ${choice.step} · ${choice.label}${choice.range ? " (longer time)" : ""}`
      : "No time specified in the steps · default 5 min";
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
    source.textContent = "Your chosen time";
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
    source.textContent = "Your chosen time";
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
      status.textContent = "Timer finished. Check your food.";
    }
  };
  timer.querySelector("[data-timer=start]").onclick = () => {
    const seconds = parseTimerInput(input.value);
    if (seconds === null) {
      status.textContent =
        "Enter minutes or min:sec, from 1 second to 24 hours.";
      return;
    }
    clearInterval(interval);
    remaining = seconds * 1000;
    input.value = formatTimer(seconds);
    deadline = Date.now() + remaining;
    running = true;
    started = true;
    pause.disabled = false;
    pause.textContent = "Pause timer";
    status.textContent = "Timer started.";
    timer.querySelector(".timer-meal").textContent =
      area.querySelector(".meal-name")?.textContent || "Cooking timer";
    paint();
    interval = setInterval(tick, 250);
  };
  pause.onclick = () => {
    if (running) {
      remaining = Math.max(0, deadline - Date.now());
      running = false;
      clearInterval(interval);
      pause.textContent = "Resume timer";
      status.textContent = "Timer paused.";
    } else {
      deadline = Date.now() + remaining;
      running = true;
      interval = setInterval(tick, 250);
      pause.textContent = "Pause timer";
      status.textContent = "Timer resumed.";
    }
    paint();
  };
  timer.querySelector("[data-timer=reset]").onclick = () => {
    clearInterval(interval);
    running = false;
    started = false;
    remaining = (defaultChoice?.seconds || DEFAULT_TIMER_SECONDS) * 1000;
    pause.disabled = true;
    pause.textContent = "Pause timer";
    selectTime(defaultChoice?.seconds || DEFAULT_TIMER_SECONDS, defaultChoice);
    status.textContent = "Timer reset.";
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
      button.textContent = `Step ${choice.step} · ${choice.label}`;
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
    shortcut.textContent = "Set timer";
    shortcut.setAttribute("aria-controls", "cookingTimer");
    shortcut.onclick = () => {
      timer.open = true;
      timer.scrollIntoView({ block: "center", behavior: "instant" });
      timer.querySelector("input").focus({ preventScroll: true });
    };
    (card.querySelector(".rc-chips,.quick-meta") || card).append(shortcut);
    area.setAttribute("aria-live", "polite");
    area.setAttribute("aria-atomic", "true");
    const controls = document.createElement("div");
    controls.className = "cooking-help";
    const focus = document.createElement("button");
    focus.type = "button";
    focus.className = "cooking-help__focus";
    focus.textContent = "One step at a time";
    focus.setAttribute("aria-pressed", "false");
    focus.onclick = () => {
      const on = card.classList.toggle("focus-cooking");
      focus.setAttribute("aria-pressed", String(on));
      focus.textContent = on ? "Show all steps" : "One step at a time";
      area.setAttribute("aria-live", on ? "off" : "polite");
      area.setAttribute("aria-atomic", String(!on));
      card.querySelector("#progressText")?.setAttribute("role", "status");
      window.dispatchEvent(new Event("adhdity-reading-context"));
    };
    controls.append(timer, focus);
    const note = document.createElement("details");
    note.className = "cooking-note";
    const summary = document.createElement("summary");
    summary.textContent = "My texture / serving note";
    const label = document.createElement("label");
    label.textContent =
      "What makes this meal work for you? E.g. your usual brand or texture.";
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
        saved.textContent = "Saved on this device.";
      } catch {
        saved.textContent = "Could not save on this device.";
      }
    });
    note.append(summary, label, saved);
    controls.append(note);
    card.querySelector("#stepsSection")?.before(controls);
  };
  new MutationObserver(attach).observe(area, { childList: true });
  attach();
}
