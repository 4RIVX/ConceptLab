import { expect, test } from "@playwright/test";

/** @param {import("@playwright/test").Page} page @param {string} id @param {string} title */
async function openLab(page, id, title) {
  const pageErrors = [];
  const captureError = (error) => pageErrors.push(error.message);
  page.on("pageerror", captureError);
  await page.goto(`/#lab/${id}`);
  page.off("pageerror", captureError);
  expect(pageErrors, pageErrors.join("\n")).toEqual([]);
  await expect(page.locator("#lab-title")).toHaveText(title);
  await expect(page.locator(".chart-summary").first()).toBeVisible();
  await expect(page.locator(".chart-data summary").first()).toBeVisible();
}

/** @param {import("@playwright/test").Page} page @param {string} key @param {number} value */
async function setControl(page, key, value) {
  const numeric = page.locator(`[data-control-number="${key}"]`);
  await numeric.fill(String(value));
  await expect(page.locator(`[data-control="${key}"]`)).toHaveValue(
    String(value),
  );
}

/** @param {import("@playwright/test").Page} page @param {number} estimate */
async function predictAndRun(page, estimate) {
  await page.locator("#prediction-input").fill(String(estimate));
  await page.getByRole("button", { name: "Save your prediction" }).click();
  await page.getByRole("button", { name: /run experiment/i }).click();
  await expect(page.locator("#prediction-result")).toContainText("Prediction:");
}

/** @param {import("@playwright/test").Page} page @param {Array<{label: string, answer: string}>} answers */
async function answerQuiz(page, answers) {
  for (const answer of answers)
    await page.getByRole("radio", { name: answer.label }).check();
  await page.getByRole("button", { name: /check answers/i }).click();
  await expect(page.locator(".quiz-summary")).toBeVisible();
  await expect(page.locator(".answer-explanation").first()).toBeVisible();
}

/** @param {import("@playwright/test").Page} page */
async function finishProjectile(page) {
  await openLab(page, "projectile", "Projectile motion");
  await setControl(page, "angle", 30);
  await predictAndRun(page, 35.3);
  await setControl(page, "angle", 45);
  await predictAndRun(page, 40.8);
  await setControl(page, "angle", 60);
  await predictAndRun(page, 35.3);
  await page.getByRole("button", { name: /mark activity complete/i }).click();
  await expect(page.locator("#activity-feedback")).toContainText("saved");
  await answerQuiz(page, [
    { label: "45°", answer: "45°" },
    {
      label: "It becomes four times as large",
      answer: "It becomes four times as large",
    },
  ]);
}

/** @param {import("@playwright/test").Page} page */
async function finishForces(page) {
  await openLab(page, "forces", "Force & acceleration");
  await predictAndRun(page, 3);
  await setControl(page, "mass", 8);
  await predictAndRun(page, 1.5);
  await setControl(page, "force", 24);
  await predictAndRun(page, 3);
  await page.getByRole("button", { name: /mark activity complete/i }).click();
  await answerQuiz(page, [
    { label: "3 m/s²", answer: "3 m/s²" },
    { label: "It halves", answer: "It halves" },
  ]);
}

/** @param {import("@playwright/test").Page} page */
async function finishPendulum(page) {
  await openLab(page, "pendulum", "Pendulum motion");
  await predictAndRun(page, 2.01);
  await setControl(page, "mass", 3);
  await predictAndRun(page, 2.01);
  await setControl(page, "mass", 1);
  await setControl(page, "length", 2);
  await predictAndRun(page, 2.84);
  await page.getByRole("button", { name: /mark activity complete/i }).click();
  await answerQuiz(page, [
    { label: "Increasing the length", answer: "Increasing the length" },
    { label: "It doubles", answer: "It doubles" },
  ]);
}

/** @param {import("@playwright/test").Page} page */
async function verifyProgressTransfer(page) {
  const downloadEvent = page.waitForEvent("download");
  await page.getByRole("button", { name: "Export progress as JSON" }).click();
  const download = await downloadEvent;
  expect(download.suggestedFilename()).toBe("conceptlab-progress.json");
  const downloadPath = await download.path();
  if (!downloadPath)
    throw new Error("Progress export did not create a downloadable file.");
  await page.evaluate(() =>
    localStorage.setItem("conceptlab-progress-v1", "not-json"),
  );
  await page.reload();
  await expect(page.getByText(/your notebook is empty/i)).toBeVisible();
  page.once("dialog", (dialog) => dialog.accept());
  await page.locator("#progress-import").setInputFiles(downloadPath);
  await expect(page.locator(".progress-stat strong").first()).toHaveText(
    "3 / 3",
  );
  page.once("dialog", (dialog) => dialog.dismiss());
  await page.getByRole("button", { name: "Reset my progress" }).click();
  await expect(page.locator(".progress-stat strong").first()).toHaveText(
    "3 / 3",
  );
  page.once("dialog", (dialog) => dialog.accept());
  await page.getByRole("button", { name: "Reset my progress" }).click();
  await expect(page.locator(".progress-stat strong").first()).toHaveText(
    "0 / 3",
  );
  await page.reload();
  await expect(page.locator(".progress-stat strong").first()).toHaveText(
    "0 / 3",
  );
}

test("learner completes three labs, saves progress, and recovers from corrupt storage", async ({
  page,
}) => {
  await page.goto("/");
  const search = page.getByRole("searchbox", { name: "Search experiments" });
  await search.fill("motion");
  await expect(page.locator("#result-count")).toHaveText("2 experiments");
  await page.getByLabel("Filter by difficulty").selectOption("Intermediate");
  await expect(page.locator(".simulation-card")).toHaveCount(1);
  await search.fill("no matching concept");
  await expect(
    page.getByRole("heading", { name: "No matching experiments" }),
  ).toBeVisible();

  await finishProjectile(page);
  await finishForces(page);
  await finishPendulum(page);
  await page.goto("/#progress");
  await expect(page.locator(".progress-stat strong").first()).toHaveText(
    "3 / 3",
  );
  await expect(page.locator(".progress-stat strong").nth(1)).toHaveText("9");
  await page.reload();
  await expect(page.locator(".progress-stat strong").first()).toHaveText(
    "3 / 3",
  );
  await verifyProgressTransfer(page);
});

test("stale predictions explain which experimental input changed", async ({
  page,
}) => {
  await openLab(page, "projectile", "Projectile motion");
  await predictAndRun(page, 40.8);
  await setControl(page, "angle", 30);
  await page.getByRole("button", { name: /run experiment/i }).click();
  await expect(page.locator("#prediction-result")).toContainText(
    "What changed",
  );
  await expect(page.locator("#prediction-result")).toContainText(
    "Launch angle: 45 ° → 30 °",
  );
});
