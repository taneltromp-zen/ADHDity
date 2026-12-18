import { chromium } from "@playwright/test";

const browser = await chromium.launch({ headless: true });
const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });

const navStart = Date.now();
const stamp = (label) => {
  console.log(label.padEnd(36), `${Date.now() - navStart}ms`);
};

await page.goto("https://adhdity.com/", { waitUntil: "domcontentloaded" });
stamp("domcontentloaded");

await page.waitForSelector("#ingredientGrid .ing-btn", {
  state: "visible",
  timeout: 30_000,
});
stamp("ingredient visible");

const first = page.locator("#ingredientGrid .ing-btn").first();
const dataId = await first.getAttribute("data-id");

const beforeLegacy = await page
  .locator("#adhdityTool")
  .getAttribute("data-legacy-init");
const beforeBusy = await page.locator("#ingredientGrid").getAttribute("aria-busy");
console.log("before click:", { beforeLegacy, beforeBusy });

const clickAt = Date.now();
await first.click();
stamp("first click sent");

await page.waitForFunction(
  (id) => {
    const btn = document.querySelector(
      `#ingredientGrid .ing-btn[data-id="${id}"]`,
    );
    const cook = document.querySelector("#cookBtn");
    return (
      btn?.getAttribute("aria-pressed") === "true" ||
      (cook && !cook.disabled)
    );
  },
  dataId,
  { timeout: 30_000 },
);
const selectedAt = Date.now();
stamp("selection applied");

const busy = await page.locator("#ingredientGrid").getAttribute("aria-busy");
const pressed = await first.getAttribute("aria-pressed");
const cookDisabled = await page.locator("#cookBtn").isDisabled();
const legacy = await page
  .locator("#adhdityTool")
  .getAttribute("data-legacy-init");

console.log("---");
console.log(
  JSON.stringify(
    {
      clickToSelectedMs: selectedAt - clickAt,
      ariaBusy: busy,
      ariaPressed: pressed,
      cookDisabled,
      legacyInit: legacy,
      dataId,
    },
    null,
    2,
  ),
);

// Second click should be instant (tool already booted).
const second = page.locator("#ingredientGrid .ing-btn").nth(1);
const secondId = await second.getAttribute("data-id");
const secondAt = Date.now();
await second.click();
await page.waitForFunction(
  (id) =>
    document
      .querySelector(`#ingredientGrid .ing-btn[data-id="${id}"]`)
      ?.getAttribute("aria-pressed") === "true",
  secondId,
  { timeout: 10_000 },
);
console.log("secondClickToSelectedMs", Date.now() - secondAt);

await browser.close();
