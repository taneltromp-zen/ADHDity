export const INGREDIENTS = [
  { id: "eggs", name: "Eggs", emoji: "🥚" },
  { id: "tuna", name: "Canned Tuna", emoji: "🐟" },
  { id: "chicken", name: "Chicken", emoji: "🍗" },
  { id: "beef", name: "Ground Beef", emoji: "🥩" },
  { id: "bacon", name: "Bacon", emoji: "🥓" },
  { id: "bread", name: "Bread", emoji: "🍞" },
  { id: "rice", name: "Rice", emoji: "🍚" },
  { id: "pasta", name: "Pasta", emoji: "🍝" },
  { id: "potatoes", name: "Potatoes", emoji: "🥔" },
  { id: "cheese", name: "Cheese", emoji: "🧀" },
  { id: "milk", name: "Milk", emoji: "🥛" },
  {
    id: "yogurt",
    name: "Yogurt",
    emoji: "🥣",
    icon: "/wp-content/emoji/yogurt-bowl.svg",
  },
  { id: "onion", name: "Onion", emoji: "🧅" },
  { id: "garlic", name: "Garlic", emoji: "🧄" },
  { id: "beans", name: "Canned Beans", emoji: "🫘" },
  { id: "tomatoes", name: "Canned Tomatoes", emoji: "🥫" },
  { id: "frozenveg", name: "Frozen Veggies", emoji: "🥦" },
  {
    id: "peanutbutter",
    name: "Peanut Butter",
    emoji: "🫙",
    icon: "/wp-content/emoji/peanut-butter-jar.svg",
  },
  { id: "tortillas", name: "Tortillas", emoji: "🫓" },
  { id: "noodles", name: "Instant Noodles", emoji: "🍜" },
];
// Long words that do not fit narrow buttons. "|" marks where they may break;
// the browser shows a hyphen there only when the word does not fit.
const LONG_WORDS = [
  "Tiefkühl|gemüse",
  "Erdnuss|butter",
  "Instant|nudeln",
  "Hack|fleisch",
  "Knob|lauch",
  "Kar|toffeln",
  "Hähn|chen",
  "zusammen|stellen",
  "conge|ladas",
  "Mante|quilla",
  "instan|táneos",
  "Cual|quier",
  "instan|tanées",
];
export function softHyphens(text) {
  return LONG_WORDS.reduce(
    (out, word) =>
      out.replace(word.replace("|", ""), word.replace("|", "\u00AD")),
    String(text),
  );
}
export function ingredientButtonHTML(ing, label = ing.name) {
  // Prefer a tiny local SVG when the native emoji is misleading (yogurt / peanut butter).
  const mark = ing.icon
    ? `<img class="emoji-img" src="${ing.icon}" alt="" width="56" height="56" decoding="async">`
    : ing.emoji;
  return `<span class="check"><svg viewBox="0 0 16 16" aria-hidden="true"><polyline points="3.5 8.5 6.5 11.5 12.5 5.5"></polyline></svg></span><span class="emoji" aria-hidden="true">${mark}</span><span class="label">${label}</span>`;
}
export const PREFERENCES_HTML = `<div class="effort-choices" role="group" aria-label="Cooking effort"><button type="button" data-effort="any" aria-pressed="true"><strong>Any recipe</strong><span>No time limit</span></button><button type="button" data-effort="quick" aria-pressed="false"><strong>10 min max</strong><span>A quick meal</span></button><button type="button" data-effort="noheat" aria-pressed="false"><strong>No heat</strong><span>Just assemble</span></button></div><label class="preference-toggle"><input type="checkbox" id="supportWashing"><span><strong>Fewer dishes</strong><small>Up to one listed item to wash</small></span></label><details class="extra-preferences"><summary>More preferences</summary><label class="preference-toggle"><input type="checkbox" id="supportFamiliar"><span><strong>Use my saved meals first</strong><small id="familiarHint">Uses meals you saved with ☆</small></span></label></details><div class="preference-feedback"><p id="preferenceSummary" role="status" aria-live="polite"></p><button type="button" id="supportReset">Clear meal preferences</button></div>`;
export const DISPLAY_SETTINGS_HTML =
  '<summary>Display settings</summary><div class="cooking-options__body"><label class="preference-toggle"><input type="checkbox" id="supportMotion"><span><strong>Reduce movement</strong><small>Stops the flying bird and gnome, and turns off vibration and smooth scrolling. Listen still works.</small></span></label></div>';
export function initialHomeMarkup(template) {
  return template
    .replace(
      "<!--INGREDIENT_BUTTONS-->",
      INGREDIENTS.map(
        (ing) =>
          `<button class="ing-btn" type="button" data-id="${ing.id}" aria-pressed="false">${ingredientButtonHTML(ing)}</button>`,
      ).join(""),
    )
    .replace(
      "<!--MEAL_PREFERENCES-->",
      `<section class="meal-preferences" aria-label="Cooking preferences">${PREFERENCES_HTML}</section>`,
    )
    .replace(
      "<!--DISPLAY_SETTINGS-->",
      `<details class="cooking-options display-settings">${DISPLAY_SETTINGS_HTML}</details>`,
    );
}
