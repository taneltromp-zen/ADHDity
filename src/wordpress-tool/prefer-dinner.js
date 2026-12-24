// Adapted from the owner's published WPCode snippet 2059.
export function preferDinner() {
  var M = window.ADHdityMeals;
  if (!Array.isArray(M) || !M.length) return;

  // Snack, sauce, dip, drink and dessert entries. For any 2-ingredient pair that
  // also has a real meal, these are removed, so the generator suggests dinner first.
  var SNACKS = {};
  [
    "Cozy Milk Toast (4 min)",
    "Easy Yogurt Toast (3 min)",
    "Quick Cinnamon Rice Bowl",
    "Fast Tuna & Chicken Plate (3 min)",
    "Two-Plate Protein (Tuna + Beef)",
    "Easy Tuna Cheese Bites (6 min)",
    "2-Minute Tuna Yogurt Bowl",
    "5-Minute Cheese Sauce",
    "2-Minute Cheese Yogurt Plate",
    "5-Minute Garlic Cheese Bites",
    "2-Minute Lassi (Easy)",
    "Garlic Butter Sauce",
    "3-Minute Yogurt Onion Raita",
    "3-Minute Garlic Yogurt Dip",
    "Easy Flavor Base (Soffritto) (8 min)",
    "Garlic Toast Chips",
    "Yogurt Rice Quick Bowl",
    "Cheese Milk Melt Bowl",
    "Yogurt Veggie Plate",
    "Warm Yogurt Egg Spoon Bowl",
    "Warm Yogurt Egg Swirl",
    "Milk Toast Spoons",
    "Yogurt Toast Crunch Plate",
    "Garlic Bread Rub",
    "Rice Yogurt Contrast Bowl",
    "Yogurt Bean Contrast Bowl",
    "Yogurt Veggie Dip Plate",
    "Bean Garlic Mash",
    "Bacon Gravy (Pour on Anything)",
    "Sweet-Salty Bacon PB Dippers",
    "Peanut Butter Mug Cake",
    "Melty Peanut Butter Toast",
    "Two-Snack Protein Plate (Tuna + PB)",
    "Cheese & PB Snack Plate",
    "Peanut Butter Shake",
    "PB Yogurt Swirl Bowl",
    "Garlic Peanut Sauce",
    "Sweet Egg Custard Mug",
    "Microwave Rice Pudding",
    "Quick Tomato Salsa",
    "Cheesy Bean Dip",
    "Grilled PB Toastie",
    "Milk Rice Comfort Bowl",
    "Rice Milk Porridge Shortcut",
  ].forEach(function (n) {
    SNACKS[n] = true;
  });

  function key(m) {
    return m.ingredients.slice().sort().join("+");
  }
  function isPair(m) {
    return m && Array.isArray(m.ingredients) && m.ingredients.length === 2;
  }

  var realMeals = {};
  M.forEach(function (m) {
    if (isPair(m) && !SNACKS[m.sourceName || m.name])
      realMeals[key(m)] = (realMeals[key(m)] || 0) + 1;
  });

  for (var i = M.length - 1; i >= 0; i--) {
    var m = M[i];
    if (isPair(m) && SNACKS[m.sourceName || m.name] && realMeals[key(m)]) M.splice(i, 1);
  }
}
