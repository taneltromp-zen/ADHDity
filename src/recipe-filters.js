// Hub page filter chips (Hot • 1 pan / Healthy / No cook / Microwave).
const RULES = [
  [/pan|hot|pfanne|poêle|sartén/, (m) => /\bpan\b|pfanne|poêle|sartén/.test(m)],
  [/healthy|gesund|sain|saludable/, (m) => /yogurt|berry|spinach|avocado|salad|oats|apple|joghurt|yaourt|yogur|spinat|épinard|espinaca|avocat|aguacate|salat|salade|ensalada|hafer|avoine|avena|apfel|pomme|manzana/.test(m)],
  [/no cook|kein|sans cuisson|sin cocinar|ohne/, (m) => /no cook|ohne kochen|sans cuisson|sin cocci|sin cocinar|kein kochen/.test(m)],
  [/micro/, (m) => /micro/.test(m)],
];
function matcher(filter) {
  const rule = RULES.find(([re]) => re.test(filter));
  return rule ? rule[1] : (m) => m.includes(filter);
}
document.addEventListener("click", (event) => {
  const btn = event.target.closest(".recipe-directory-tags .recipe-filter");
  if (!btn) return;
  const group = btn.closest(".recipe-directory-tags");
  const grid = group.parentElement.querySelector(".recipe-directory-grid");
  if (!grid) return;
  const on = !btn.classList.contains("is-on");
  group.querySelectorAll(".recipe-filter").forEach((b) => {
    b.classList.remove("is-on");
    b.setAttribute("aria-pressed", "false");
  });
  btn.classList.toggle("is-on", on);
  btn.setAttribute("aria-pressed", on ? "true" : "false");
  const test = on ? matcher((btn.textContent || "").trim().toLowerCase()) : null;
  grid.querySelectorAll(".recipe-directory-card").forEach((card) => {
    const meta = (card.textContent || "").replace(/\s+/g, " ").toLowerCase();
    card.hidden = test ? !test(meta) : false;
  });
});
