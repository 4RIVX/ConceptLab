import { expect, test } from "@playwright/test";

test("student can open a simulation from the concept library", async ({
  page,
}) => {
  await page.goto("/");
  await expect(
    page.getByRole("heading", { name: /curiosity is a hands-on subject/i }),
  ).toBeVisible();
  await expect(
    page.getByRole("link", { name: "Open Projectile motion lab" }),
  ).toBeVisible();
  await page.getByRole("link", { name: "Open Projectile motion lab" }).click();
  await expect(
    page.getByRole("heading", { name: "Projectile motion" }),
  ).toBeVisible();
  await expect(
    page.getByRole("button", { name: /run experiment/i }),
  ).toBeVisible();
});
