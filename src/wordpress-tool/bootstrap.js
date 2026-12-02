import data from "./data.json";
import { loadOriginalContent } from "./content.js";
import { enrichMeals } from "./enrich.js";
import { initPortions } from "./portions.js";
import { preferDinner } from "./prefer-dinner.js";
import { initIngredientTool } from "./logic.js";
import { initPlanner } from "./planner.js";
import { initializePremium } from "./premium.js";
import "./premium.css";
import { initSupportControls } from "./support-controls.js";
import "./support.css";
import "./recipe-card.css";

export async function initializeOriginalTool() {
  const root = document.getElementById("adhdityTool");
  if (!root || root.dataset.legacyInit) return;
  root.dataset.legacyInit = "loading";
  const content = structuredClone(data);
  const source = "bundled";
  root.dataset.contentSource = source;
  root.dataset.legacyInit = "1";
  window.ADHdityMeals = content.ADHdityMeals;
  window.ADHdityGroceryRuns = content.ADHdityGroceryRuns;
  enrichMeals();
  initPortions();
  preferDinner();
  initializePremium();
  initSupportControls();
  initIngredientTool();
  initPlanner();
  // The complete audited bundle is usable immediately. Verify the same version
  // remotely without delaying ingredient selection or replacing in-use objects.
  void loadOriginalContent(data, {
    url: import.meta.env.VITE_SUPABASE_URL,
    key: import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY,
  }).then(({ source }) => {
    root.dataset.contentSource = source;
  });
  document.addEventListener("click", async (event) => {
    const button = event.target.closest(".adhdity-copy");
    if (!button) return;
    const label = button.querySelector("span");
    try {
      await navigator.clipboard.writeText("https://adhdity.com/");
      if (label) label.textContent = "Copied!";
      button.classList.add("copied");
      setTimeout(() => {
        if (label) label.textContent = "Copy";
        button.classList.remove("copied");
      }, 1500);
    } catch {
      if (label) label.textContent = "adhdity.com";
    }
  });
}
