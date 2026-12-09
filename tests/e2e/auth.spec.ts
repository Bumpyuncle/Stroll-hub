import { expect, test } from "@playwright/test";
import { logIn } from "./helpers";

test("wrong password shows one general error", async ({ page }) => {
  await page.goto("/login");
  await page.getByLabel("Email").fill("sara@stroll.gg");
  await page.getByLabel("Password", { exact: true }).fill("not-the-password1");
  await page.getByRole("button", { name: "Log in" }).click();
  await expect(page.getByText("Wrong email or password")).toBeVisible();
});

test("pages for members send visitors to log in", async ({ page }) => {
  await page.goto("/bookings");
  await expect(page).toHaveURL(/\/login/);
});

test("members can't open the admin area", async ({ page }) => {
  await logIn(page, "sara@stroll.gg");
  await page.goto("/admin");
  await expect(page).toHaveURL(/\/dashboard/);
  await expect(page.getByRole("link", { name: "Admin" })).toHaveCount(0);
});

test("admins can open the admin area", async ({ page }) => {
  await logIn(page, "admin@stroll.gg");
  await page.getByRole("link", { name: "Admin" }).click();
  await expect(page.getByRole("heading", { name: "Admin" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Membership" })).toBeVisible();
});

test("forgot password never reveals if an email exists", async ({ page }) => {
  await page.goto("/forgot-password");
  await page.getByLabel("Email").fill("nobody@example.com");
  await page.getByRole("button", { name: "Send reset link" }).click();
  await expect(page.getByText("If there is an account with that email")).toBeVisible();
});
