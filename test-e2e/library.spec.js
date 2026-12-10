import { expect, test } from "@playwright/test";

test("student can open a simulation from the concept library", async ({
  page,
}) => {
  await page.goto("/");
  await expect(
    page.getByRole("heading", { name: /curiosity is a hands-on subject/i }),
  ).toBeVisible();
  await expect(
    page.getByRole("link", { name: "Open lab: Projectile motion" }),
  ).toBeVisible();
  const pageErrors = [];
  const captureError = (error) => pageErrors.push(error.message);
  page.on("pageerror", captureError);
  await page.getByRole("link", { name: "Open lab: Projectile motion" }).click();
  await expect(page).toHaveURL(/#lab\/projectile$/);
  await page.waitForTimeout(50);
  page.off("pageerror", captureError);
  expect(pageErrors, pageErrors.join("\n")).toEqual([]);
  await expect(page).toHaveTitle("Projectile motion — ConceptLab");
  await expect(page.locator("#lab-title")).toHaveText("Projectile motion");
  await expect(
    page.getByRole("button", { name: /run experiment/i }),
  ).toBeVisible();
});
