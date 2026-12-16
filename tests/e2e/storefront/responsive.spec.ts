import { expect, test, type Page } from "@playwright/test";

async function checkLayout(page: Page, width: number) {
  await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
  await expect.poll(() => page.locator("main img").evaluateAll((images) => {
    for (const image of images as HTMLImageElement[]) image.loading = "eager";
    return images.every((image) => (image as HTMLImageElement).complete && (image as HTMLImageElement).naturalWidth > 0);
  })).toBe(true);
}

for (const width of [360, 375, 390, 430, 768, 1024, 1440]) {
  test("renders home, collections and product details at " + width + "px", async ({ page }) => {
    const errors: string[] = [];
    page.on("pageerror", (error) => errors.push(error.message));
    page.on("console", (message) => {
      if (message.type() === "error") errors.push(message.text());
    });
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/");
    await expect(page.getByRole("heading", { name: "Style That Speaks Your Story" })).toBeVisible();
    await expect(page.getByAltText("A woman in a plum silk saree", { exact: false })).toBeVisible();
    for (const heading of ["Shop by Category", "New Arrivals", "Best Sellers", "From the Style Journal"]) {
      await expect(page.getByRole("heading", { name: heading, exact: true })).toBeVisible();
    }
    await checkLayout(page, width);

    await page.getByRole("link", { name: "Explore Collection", exact: true }).click();
    await expect(page.getByRole("heading", { name: "Collections", exact: true })).toBeVisible();
    await expect(page.getByRole("searchbox")).toBeVisible();
    await checkLayout(page, width);

    await page.getByRole("link", { name: "Plum Zari Silk Saree", exact: true }).click();
    await expect(page.getByRole("heading", { name: "Plum Zari Silk Saree", exact: true })).toBeVisible();
    await expect(page.getByRole("heading", { name: "You May Also Like" })).toBeVisible();
    await checkLayout(page, width);
    expect(errors).toEqual([]);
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
