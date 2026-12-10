import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

const routes = [
  "/",
  "/#lab/projectile",
  "/#lab/forces",
  "/#lab/pendulum",
  "/#progress",
  "/#about",
];
// 640px and 320px CSS viewports model 200% and 400% reflow from a 1280px desktop layout.

test("all routes meet axe checks and reflow at small CSS viewports", async ({
  page,
}) => {
  test.setTimeout(120_000);
  for (const width of [320, 640, 1280]) {
    await page.setViewportSize({ width, height: 900 });
    for (const colorScheme of ["light", "dark"]) {
      await page.emulateMedia({ colorScheme });
      for (const route of routes) {
        await page.goto(route);
        await expect(page.locator("#app > *")).toBeVisible();
        const results = await new AxeBuilder({ page }).analyze();
        expect(
          results.violations,
          `${route} at ${width}px in ${colorScheme}`,
        ).toEqual([]);
        const overflowDetails = await getHorizontalOverflowDetails(page);
        expect(overflowDetails, `${route} overflows at ${width}px`).toEqual([]);
      }
    }
  }
});

/** @param {import("@playwright/test").Page} page @returns {Promise<string[]>} */
async function getHorizontalOverflowDetails(page) {
  return page.evaluate(() => {
    const viewportWidth = document.documentElement.clientWidth;
    return Array.from(document.querySelectorAll("body *"))
      .filter((element) => {
        const bounds = element.getBoundingClientRect();
        return bounds.left < -0.5 || bounds.right > viewportWidth + 0.5;
      })
      .slice(0, 10)
      .map((element) => {
        const bounds = element.getBoundingClientRect();
        const className = element.getAttribute("class") ?? "";
        return (
          `${element.tagName.toLowerCase()}.${className} ` +
          `left=${bounds.left.toFixed(1)} right=${bounds.right.toFixed(1)} ` +
          `width=${bounds.width.toFixed(1)}`
        );
      });
  });
}

async function tabTo(page, selector, maximumTabs = 50) {
  for (let count = 0; count < maximumTabs; count += 1) {
    const focused = await page.evaluate(
      (target) => document.activeElement?.matches(target) ?? false,
      selector,
    );
    if (focused) return;
    await page.keyboard.press("Tab");
  }
  throw new Error(`Could not reach ${selector} using keyboard Tab navigation.`);
}

test("keyboard-only path runs an experiment, completes activity, and answers a quiz", async ({
  page,
}) => {
  await page.goto("/");
  await page.keyboard.press("Tab");
  await expect(page.locator(":focus")).toHaveClass(/skip-link/);
  const focusOutline = await page
    .locator(":focus")
    .evaluate((element) => getComputedStyle(element).outlineWidth);
  expect(Number.parseFloat(focusOutline)).toBeGreaterThanOrEqual(3);
  await tabTo(page, 'a[href="#lab/projectile"]');
  await page.keyboard.press("Enter");
  await expect(page.locator("#lab-title")).toHaveText("Projectile motion");
  await expect(page.locator("#lab-title")).toBeFocused();

  await setNumericByKeyboard(page, "angle", "30", "forward");
  await savePredictionByKeyboard(page, "35.3");
  await runByKeyboard(page);
  await setNumericByKeyboard(page, "angle", "45", "backward");
  await savePredictionByKeyboard(page, "40.8");
  await runByKeyboard(page);
  await setNumericByKeyboard(page, "angle", "60", "backward");
  await savePredictionByKeyboard(page, "35.3");
  await runByKeyboard(page);
  await tabTo(page, '[data-action="complete-activity"]');
  await page.keyboard.press("Enter");
  await answerQuizByKeyboard(page);
  await expect(page.locator(".quiz-summary")).toBeVisible();
});

test("first-visit tour is skippable and does not trap keyboard focus", async ({
  page,
}) => {
  await page.goto("/");
  await expect(page.locator(".guided-tour")).toContainText("STEP 1 OF 3");
  await tabTo(page, '[data-action="next-tour"]');
  await page.keyboard.press("Enter");
  await expect(page.locator(".guided-tour")).toContainText("STEP 2 OF 3");
  await expect(page.locator(".guided-tour")).not.toHaveAttribute(
    "aria-modal",
    "true",
  );
  await page.keyboard.press("Shift+Tab");
  await expect(page.locator('[data-action="skip-tour"]')).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page.locator(".guided-tour")).toHaveCount(0);
  await expect(page.locator("#search-input")).toBeFocused();
  await page.reload();
  await expect(page.locator(".guided-tour")).toHaveCount(0);
});

async function setNumericByKeyboard(page, key, value, direction) {
  const selector = `[data-control-number="${key}"]`;
  if (direction === "backward") await shiftTabTo(page, selector);
  else await tabTo(page, selector);
  await page.keyboard.press("Control+A");
  await page.keyboard.type(value);
}

/** @param {import("@playwright/test").Page} page @param {string} selector @param {number} maximumTabs */
async function shiftTabTo(page, selector, maximumTabs = 50) {
  for (let count = 0; count < maximumTabs; count += 1) {
    const focused = await page.evaluate(
      (target) => document.activeElement?.matches(target) ?? false,
      selector,
    );
    if (focused) return;
    await page.keyboard.press("Shift+Tab");
  }
  throw new Error(`Could not reach ${selector} using reverse Tab navigation.`);
}

async function savePredictionByKeyboard(page, value) {
  await tabTo(page, "#prediction-input");
  await page.keyboard.type(value);
  await tabTo(page, '[data-action="save-prediction"]');
  await page.keyboard.press("Enter");
}

async function runByKeyboard(page) {
  await tabTo(page, '[data-action="run"]');
  await page.keyboard.press("Enter");
}

async function answerQuizByKeyboard(page) {
  await tabTo(page, '[data-answer-question="0"][value="0"]');
  await page.keyboard.press("ArrowRight");
  await tabTo(page, '[data-answer-question="1"][value="0"]');
  await page.keyboard.press("ArrowRight");
  await tabTo(page, '[type="submit"]');
  await page.keyboard.press("Enter");
}
