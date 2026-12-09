import { expect, test } from "@playwright/test";
import { logIn } from "./helpers";

test("a member signs up for an event and cancels", async ({ page }) => {
  await logIn(page, "elin@stroll.gg");
  await page.goto("/events");
  await page.getByRole("link", { name: /LAN Night/ }).click();

  // If an earlier test run left Elin signed up, start from a clean state.
  await expect(page.getByRole("button", { name: /^(Sign up|Cancel my spot)$/ })).toBeVisible();
  const cancel = page.getByRole("button", { name: "Cancel my spot" });
  if (await cancel.isVisible()) {
    await cancel.click();
    await expect(page.getByRole("button", { name: "Sign up" })).toBeVisible();
  }

  await page.getByRole("button", { name: "Sign up" }).click();
  await expect(page.getByText("You're signed up. See you there!")).toBeVisible();

  await page.getByRole("button", { name: "Cancel my spot" }).click();
  await expect(page.getByRole("button", { name: "Sign up" })).toBeVisible();
});

test("a full event offers the waitlist", async ({ page }) => {
  await logIn(page, "noah@stroll.gg");
  await page.goto("/events");
  await page.getByRole("link", { name: /Intro to Streaming/ }).click();
  await expect(page.getByRole("button", { name: "Join waitlist" })).toBeVisible();
});
