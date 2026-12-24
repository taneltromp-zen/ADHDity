// The meal tool boots on the first gesture. Taps made before it is ready are
// kept in order here, shown on screen at once, and replayed by LegacyHome.
const MAX_INGREDIENTS = 2;

export function startEarlyTaps() {
  const queue = [];
  let picked = [];

  const paint = () => {
    document.querySelectorAll("#ingredientGrid .ing-btn").forEach((btn) => {
      const on = picked.includes(btn.dataset.id);
      btn.classList.toggle("selected", on);
      btn.setAttribute("aria-pressed", String(on));
    });
    const cook = document.getElementById("cookBtn");
    if (cook) cook.disabled = picked.length === 0;
  };

  // "click" (not pointerdown): scrolling over a food must not select it.
  const onClick = (event) => {
    const target = event.target;
    if (typeof target?.closest !== "function") return;
    const id = target.closest("#ingredientGrid .ing-btn[data-id]")?.dataset.id;
    if (id) {
      queue.push(id);
      picked = picked.includes(id)
        ? picked.filter((x) => x !== id)
        : [...picked, id].slice(-MAX_INGREDIENTS);
      paint();
    } else if (target.closest("#cookBtn")) queue.push("#cookBtn");
    else if (target.closest("#nothingBtn")) queue.push("#nothingBtn");
  };
  document.addEventListener("click", onClick, true);

  window.__ADHDITY_EARLY_TAPS__ = {
    /** Stop recording and hand the taps to the running tool. */
    replay() {
      document.removeEventListener("click", onClick, true);
      delete window.__ADHDITY_EARLY_TAPS__;
      if (!queue.length) return;
      picked = [];
      paint();
      void window.ADHdityEnsureMeals?.();
      for (const tap of queue) {
        const button = tap.startsWith("#")
          ? document.querySelector(tap)
          : document.querySelector(`#ingredientGrid .ing-btn[data-id="${tap}"]`);
        button?.click();
      }
    },
  };
}
