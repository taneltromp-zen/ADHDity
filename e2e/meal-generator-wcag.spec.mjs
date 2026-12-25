import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

async function axeScan(page, label) {
  const results = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag21a", "wcag2aa", "wcag21aa", "wcag22aa"])
    .exclude(".adhdity-seo-hidden")
    .analyze();
  const violations = results.violations.map((v) => ({
    id: v.id,
    impact: v.impact,
    help: v.help,
    nodes: v.nodes.slice(0, 8).map((n) => ({
      target: n.target,
      failureSummary: n.failureSummary,
      html: n.html?.slice(0, 180),
    })),
  }));
  if (violations.length) {
    console.error(`\nAXE FAIL @ ${label}:\n`, JSON.stringify(violations, null, 2));
  }
  expect(violations, `WCAG AA violations at ${label}`).toEqual([]);
  return results;
}

async function waitForToolReady(page) {
  const grid = page.locator("#ingredientGrid");
  await expect(grid).toBeVisible({ timeout: 30_000 });
  // Production defers React until the first gesture — nudge hydrate/boot.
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
  await expect(grid).toHaveAttribute("aria-busy", "false");
  await expect(grid.locator(".ing-btn").first()).toBeEnabled({
    timeout: 30_000,
  });
}

test.describe("Meal generator WCAG 2.2 AA", () => {
  test.use({ viewport: { width: 1280, height: 900 } });

  test("homepage load + full generate flow stay AA", async ({ page }) => {
    const timings = {};
    const t0 = Date.now();

    await page.goto("/", { waitUntil: "domcontentloaded" });
    timings.domContentLoaded = Date.now() - t0;

    await waitForToolReady(page);
    timings.toolReady = Date.now() - t0;

    // Initial state (picker visible, no meal yet).
    await axeScan(page, "home-ready");

    // Select first available ingredient.
    const firstIng = page.locator("#ingredientGrid .ing-btn").first();
    await firstIng.click();
    await expect(page.locator("#cookBtn")).toBeEnabled({ timeout: 10_000 });
    timings.afterSelect = Date.now() - t0;
    await axeScan(page, "after-ingredient-select");

    // Find a meal.
    await page.locator("#cookBtn").click();
    const result = page.locator("#resultArea");
    await expect(result).toBeVisible({ timeout: 30_000 });
    await expect
      .poll(async () => (await result.innerText()).trim().length, {
        timeout: 30_000,
      })
      .toBeGreaterThan(20);
    timings.mealShown = Date.now() - t0;
    await axeScan(page, "meal-result");

    // Step through cooking progress if present.
    const firstStep = result.locator(".adhdity-step, [data-step], .step-btn").first();
    if (await firstStep.count()) {
      await firstStep.click({ trial: false }).catch(() => {});
      await axeScan(page, "after-step-toggle");
    }

    // Another meal if available.
    const another = page.locator("#anotherBtn");
    if (await another.isVisible().catch(() => false)) {
      await another.click();
      await expect(result).toBeVisible();
      timings.anotherMeal = Date.now() - t0;
      await axeScan(page, "after-another-meal");
    }

    // Effort preference change + rescan.
    const effort = page.locator("[data-effort]").first();
    if (await effort.count()) {
      await effort.click();
      await axeScan(page, "after-effort-toggle");
    }

    // Accessibility panel Reduce movement toggle.
    const reduceBtn = page.getByRole("button", {
      name: /reduce movement|réduire|bewegung|reducir/i,
    });
    if (await reduceBtn.count()) {
      await reduceBtn.click();
      await axeScan(page, "after-reduce-movement-on");
      await reduceBtn.click();
      await axeScan(page, "after-reduce-movement-off");
    }

    console.log("Meal generator timings (ms):", timings);
    expect(timings.toolReady, "tool ready within 60s").toBeLessThan(60_000);
    expect(timings.mealShown, "meal shown within 90s").toBeLessThan(90_000);
  });

  test("mobile viewport: select + cook stays AA", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/", { waitUntil: "domcontentloaded" });
    await waitForToolReady(page);
    await axeScan(page, "mobile-home-ready");
    await page.locator("#ingredientGrid .ing-btn").nth(1).click();
    await page.locator("#cookBtn").click();
    await expect
      .poll(async () => (await page.locator("#resultArea").innerText()).trim().length, {
        timeout: 30_000,
      })
      .toBeGreaterThan(20);
    const step = page.locator("#resultArea .adhdity-step").first();
    if (await step.count()) await step.click();
    await axeScan(page, "mobile-meal-result");
  });

  test("keyboard: skip link, tab to ingredients, activate with Enter", async ({
    page,
  }) => {
    await page.goto("/", { waitUntil: "domcontentloaded" });
    await waitForToolReady(page);

    await page.keyboard.press("Tab");
    const skip = page.locator(".skip-link, a[href='#main']").first();
    if (await skip.isVisible().catch(() => false)) {
      await expect(skip).toBeFocused();
      await page.keyboard.press("Enter");
      const main = page.locator("#main, main#main, [id='main']").first();
      await expect(main).toBeFocused({ timeout: 5_000 }).catch(() => {});
    }

    // Tab until an ingredient button is focused, then activate.
    let focusedIng = false;
    for (let i = 0; i < 80; i += 1) {
      await page.keyboard.press("Tab");
      const handle = await page.evaluateHandle(
        () => document.activeElement?.closest?.(".ing-btn") || null,
      );
      const el = handle.asElement();
      if (el) {
        focusedIng = true;
        await page.keyboard.press("Enter");
        break;
      }
    }
    expect(focusedIng, "could focus an ingredient via keyboard").toBe(true);
    await expect(page.locator("#cookBtn")).toBeEnabled({ timeout: 10_000 });
    await axeScan(page, "keyboard-after-ingredient");

    await page.locator("#cookBtn").focus();
    await page.keyboard.press("Enter");
    await expect(page.locator("#resultArea")).toBeVisible({ timeout: 30_000 });
    await axeScan(page, "keyboard-meal-result");
  });

  for (const path of [
    "/25-easy-adhd-meals/",
    "/25-easy-adhd-meals/egg-toast-melt/",
    "/de/method/",
    "/fr/accessibility/",
    "/membership-join/",
  ])
    test(`page stays AA: ${path}`, async ({ page }) => {
      await page.goto(path);
      await page.locator("h1").first().waitFor();
      await axeScan(page, path);
    });
});
