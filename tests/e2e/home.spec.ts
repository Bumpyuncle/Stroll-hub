import { expect, test } from "@playwright/test";

test("visitors see today's room board and upcoming events", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { name: "Stroll Gaming Association" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Today at the club" })).toBeVisible();
  await expect(page.getByRole("link", { name: "PC Arena" }).first()).toBeVisible();
  await expect(page.getByRole("heading", { name: "Coming up" })).toBeVisible();
});

test("visitors can open an event and are asked to log in to sign up", async ({ page }) => {
  await page.goto("/events");
  await page.getByRole("link", { name: /Smash Bros Tournament/ }).click();
  await expect(page.getByRole("heading", { name: "Smash Bros Tournament" })).toBeVisible();
  await expect(page.getByRole("link", { name: "Log in to sign up" })).toBeVisible();
});
