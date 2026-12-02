export const INGREDIENTS = [
  {
    id: "eggs",
    name: "Eggs",
    emojiAlt: "🥚",
    emojiSrc: "/wp-content/emoji/1f95a.svg",
  },
  {
    id: "tuna",
    name: "Canned Tuna",
    emojiAlt: "🐟",
    emojiSrc: "/wp-content/emoji/1f41f.svg",
  },
  {
    id: "chicken",
    name: "Chicken",
    emojiAlt: "🍗",
    emojiSrc: "/wp-content/emoji/1f357.svg",
  },
  {
    id: "beef",
    name: "Ground Beef",
    emojiAlt: "🥩",
    emojiSrc: "/wp-content/emoji/1f969.svg",
  },
  {
    id: "bacon",
    name: "Bacon",
    emojiAlt: "🥓",
    emojiSrc: "/wp-content/emoji/1f953.svg",
  },
  {
    id: "bread",
    name: "Bread",
    emojiAlt: "🍞",
    emojiSrc: "/wp-content/emoji/1f35e.svg",
  },
  {
    id: "rice",
    name: "Rice",
    emojiAlt: "🍚",
    emojiSrc: "/wp-content/emoji/1f35a.svg",
  },
  {
    id: "pasta",
    name: "Pasta",
    emojiAlt: "🍝",
    emojiSrc: "/wp-content/emoji/1f35d.svg",
  },
  {
    id: "potatoes",
    name: "Potatoes",
    emojiAlt: "🥔",
    emojiSrc: "/wp-content/emoji/1f954.svg",
  },
  {
    id: "cheese",
    name: "Cheese",
    emojiAlt: "🧀",
    emojiSrc: "/wp-content/emoji/1f9c0.svg",
  },
  {
    id: "milk",
    name: "Milk",
    emojiAlt: "🥛",
    emojiSrc: "/wp-content/emoji/1f95b.svg",
  },
  {
    id: "yogurt",
    name: "Yogurt",
    emojiAlt: "🥣",
    emojiSrc: "/wp-content/emoji/1f963.svg",
  },
  {
    id: "onion",
    name: "Onion",
    emojiAlt: "🧅",
    emojiSrc: "/wp-content/emoji/1f9c5.svg",
  },
  {
    id: "garlic",
    name: "Garlic",
    emojiAlt: "🧄",
    emojiSrc: "/wp-content/emoji/1f9c4.svg",
  },
  {
    id: "beans",
    name: "Canned Beans",
    emojiAlt: "🫘",
    emojiSrc: "/wp-content/emoji/1fad8.svg",
  },
  {
    id: "tomatoes",
    name: "Canned Tomatoes",
    emojiAlt: "🥫",
    emojiSrc: "/wp-content/emoji/1f96b.svg",
  },
  {
    id: "frozenveg",
    name: "Frozen Veggies",
    emojiAlt: "🥦",
    emojiSrc: "/wp-content/emoji/1f966.svg",
  },
  {
    id: "peanutbutter",
    name: "Peanut Butter",
    emojiAlt: "🥜",
    emojiSrc: "/wp-content/emoji/1f95c.svg",
  },
];
export function ingredientButtonHTML(ing) {
  return `<span class="check"><svg viewBox="0 0 16 16" aria-hidden="true"><polyline points="3.5 8.5 6.5 11.5 12.5 5.5"></polyline></svg></span><span class="emoji"><img src="${ing.emojiSrc}" alt="" class="emoji-img" width="36" height="36" loading="lazy" decoding="async"></span><span class="label">${ing.name}</span>`;
}
export const PREFERENCES_HTML = `<div class="effort-choices" role="group" aria-label="Cooking effort"><button type="button" data-effort="any"><strong>Any recipe</strong><span>No time limit</span></button><button type="button" data-effort="quick"><strong>10 min max</strong><span>A quick meal</span></button><button type="button" data-effort="noheat"><strong>No heat</strong><span>Just assemble</span></button></div><label class="preference-toggle"><input type="checkbox" id="supportWashing"><span><strong>Fewer dishes</strong><small>Up to one listed item to wash</small></span></label><details class="extra-preferences"><summary>More preferences</summary><label class="preference-toggle"><input type="checkbox" id="supportFamiliar"><span><strong>Use my saved meals first</strong><small id="familiarHint">Uses meals you saved with ☆</small></span></label></details><div class="preference-feedback"><p id="preferenceSummary" role="status" aria-live="polite"></p><button type="button" id="supportReset">Clear meal preferences</button></div>`;
export const DISPLAY_SETTINGS_HTML =
  '<summary>Display settings</summary><div class="cooking-options__body"><label class="preference-toggle"><input type="checkbox" id="supportMotion"><span><strong>Reduce movement</strong><small>Hide the animated gnome and turn off vibration and smooth scrolling. Listen still works.</small></span></label></div>';
export function initialHomeMarkup(template) {
  return template
    .replace(
      "<!--INGREDIENT_BUTTONS-->",
      INGREDIENTS.map(
        (ing) =>
          `<button class="ing-btn" type="button" data-id="${ing.id}" aria-pressed="false" disabled>${ingredientButtonHTML(ing)}</button>`,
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
