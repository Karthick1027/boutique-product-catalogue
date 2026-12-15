import { expect, test } from "@playwright/test";

for (const width of [375, 768, 1440]) {
  test("renders the home and collection grids at " + width + "px", async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/");
    await expect(page.getByRole("heading", { name: "Timeless Traditions" })).toBeVisible();
    await expect(page.getByAltText("A plum silk saree", { exact: false })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Shop by occasion" })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Curated collections" })).toBeVisible();
    await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);

    await page.getByRole("link", { name: "Shop now" }).click();
    await expect(page.getByRole("heading", { name: "Collections", exact: true })).toBeVisible();
    await expect(page.getByRole("searchbox")).toBeVisible();
    await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
  });
}

test("opens, dismisses, and navigates from the mobile menu", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 800 });
  await page.goto("/");
  await page.getByRole("button", { name: "Open menu" }).click();
  await expect(page.getByRole("dialog")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog")).toBeHidden();
  await page.getByRole("button", { name: "Open menu" }).click();
  await page.getByRole("dialog").getByRole("link", { name: "Contact Us" }).click();
  await expect(page.getByRole("heading", { name: "Contact Us", exact: true })).toBeVisible();
});
