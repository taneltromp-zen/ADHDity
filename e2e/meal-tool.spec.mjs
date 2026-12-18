import { test, expect } from "@playwright/test";

async function wakeTool(page) {
  await page.goto("/", { waitUntil: "domcontentloaded" });
  await expect(page.locator("#ingredientGrid")).toBeVisible({ timeout: 30_000 });
  await page.evaluate(() => {
    document.dispatchEvent(
      new PointerEvent("pointerdown", { bubbles: true, cancelable: true }),
    );
  });
  await expect
    .poll(
      async () =>
        page.locator("#adhdityTool").getAttribute("data-legacy-init"),
      { timeout: 30_000 },
    )
    .toBe("1");
  await expect(page.locator("#ingredientGrid")).toHaveAttribute(
    "aria-busy",
    "false",
  );
  await expect(page.locator("#ingredientGrid .ing-btn").first()).toBeEnabled({
    timeout: 30_000,
  });
}

test.describe("Meal tool functional", () => {
  test("first ingredient click selects and Find my meal returns a recipe", async ({
    page,
  }) => {
    await page.goto("/", { waitUntil: "domcontentloaded" });
    await expect(page.locator("#ingredientGrid .ing-btn").first()).toBeVisible();

    // Real first tap on an ingredient (exercises pending-action replay).
    const eggs = page.locator('#ingredientGrid .ing-btn[data-id="eggs"]').first();
    const pick = (await eggs.count())
      ? eggs
      : page.locator("#ingredientGrid .ing-btn").first();
    await pick.click();

    await expect(page.locator("#cookBtn")).toBeEnabled({ timeout: 30_000 });
    await expect(pick).toHaveAttribute("aria-pressed", "true");

    await page.locator("#cookBtn").click();
    const result = page.locator("#resultArea");
    await expect
      .poll(async () => (await result.innerText()).trim().length, {
        timeout: 45_000,
      })
      .toBeGreaterThan(40);
    await expect(result.locator("h2, h3, .meal-title, .adp-title").first()).toBeVisible({
      timeout: 10_000,
    });
  });

  test("two ingredients + another meal still works", async ({ page }) => {
    await wakeTool(page);
    await page.locator("#ingredientGrid .ing-btn").nth(0).click();
    await page.locator("#ingredientGrid .ing-btn").nth(1).click();
    await expect(page.locator("#cookBtn")).toBeEnabled();
    await page.locator("#cookBtn").click();
    const result = page.locator("#resultArea");
    await expect
      .poll(async () => (await result.innerText()).trim().length, {
        timeout: 45_000,
      })
      .toBeGreaterThan(40);
    const firstText = (await result.innerText()).trim();
    const another = page.locator("#anotherBtn");
    if (await another.isVisible()) {
      await another.click();
      await expect
        .poll(async () => (await result.innerText()).trim(), { timeout: 30_000 })
        .not.toBe("");
      // Another meal should still show a substantial card (may or may not differ).
      expect((await result.innerText()).trim().length).toBeGreaterThan(40);
      expect(firstText.length).toBeGreaterThan(40);
    }
  });
});
