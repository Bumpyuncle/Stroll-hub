import { expect, test } from "@playwright/test";
import { logIn } from "./helpers";

test("a paying member books a room and cancels it", async ({ page }) => {
  await logIn(page, "sara@stroll.gg");
  await page.goto("/rooms");
  await page.getByRole("link", { name: /Board Game Room/ }).click();

  // Pick a day a few days ahead, so the hours aren't in the past.
  await page.getByRole("navigation", { name: "Pick a day" }).getByRole("link").nth(5).click();
  await page.getByRole("button", { name: /Free/ }).first().click();
  await page.getByRole("button", { name: "Book room" }).click();

  await expect(page.getByText(/^Booked Board Game Room/)).toBeVisible();

  await page.goto("/bookings");
  const row = page.getByRole("listitem").filter({ hasText: "Board Game Room" }).first();
  await expect(row).toBeVisible();
  const before = await page.getByRole("button", { name: "Cancel" }).count();
  await row.getByRole("button", { name: "Cancel" }).click();
  await expect(page.getByRole("button", { name: "Cancel" })).toHaveCount(before - 1);
});

test("a member who hasn't paid can't book", async ({ page }) => {
  await logIn(page, "maja@stroll.gg");
  await page.goto("/rooms");
  await expect(page.getByText("Your membership isn't paid yet")).toBeVisible();
  await page.getByRole("link", { name: /PC Arena/ }).click();
  await expect(page.getByRole("button", { name: "Book room" })).toHaveCount(0);
});
