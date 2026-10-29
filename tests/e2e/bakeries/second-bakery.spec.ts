import { expect, test } from "@playwright/test";
import { contextOptions, expectNoHorizontalOverflow, viewports } from "../support";

/**
 * A separate static build for the Rose & Crumb example bakery
 * (NEXT_PUBLIC_BAKERY_ID=rose-and-crumb). It must show only its own brand,
 * colours and menu, and never The Little Oven's data or WhatsApp number.
 */

test("uses its own name, colours and menu", async ({ page }) => {
  await page.goto("/");
  await expect(page).toHaveTitle(/Rose & Crumb/);
  await expect(page.getByRole("heading", { level: 1, name: "Cakes for the moments that matter." })).toBeVisible();
  await expect(page.getByRole("link", { name: "Rose & Crumb — home" })).toBeVisible();

  // Theme colours reach the CSS variables used by every component.
  const primary = await page.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue("--color-forest").trim());
  expect(primary).toBe("#7a2e3a");
  const button = page.getByRole("link", { name: "See the cakes" });
  expect(await button.evaluate((element) => getComputedStyle(element).backgroundColor)).toBe("rgb(122, 46, 58)");

  await page.goto("/menu");
  await expect(page.getByText("Rose & Pistachio Cake").first()).toBeVisible();
  await expect(page.getByText("Chocolate Truffle Cake")).toHaveCount(0);
  expect((await page.request.get("/products/chocolate-truffle-cake")).status()).toBe(404);
});

test("contains nothing from the other bakery, including its WhatsApp number", async ({ page }) => {
  for (const path of ["/", "/menu", "/checkout", "/custom-cake", "/products/rose-pistachio-cake"]) {
    const html = await (await page.request.get(path)).text();
    expect(html, path).not.toContain("The Little Oven");
    expect(html, path).not.toMatch(/wa\.me\/\d/);
  }
});

test("without a configured number, ordering is clearly unavailable instead of guessing one", async ({ page }) => {
  await page.goto("/products/rose-pistachio-cake");
  await page.getByRole("button", { name: /Add to basket/ }).click();
  await page.goto("/checkout");
  await expect(page.getByText("Ordering isn't set up yet")).toBeVisible();
  await expect(page.getByRole("button", { name: "Continue to WhatsApp" })).toBeDisabled();
  await page.goto("/custom-cake");
  await expect(page.getByRole("button", { name: "Continue to WhatsApp" })).toBeDisabled();
});

for (const viewport of [viewports[0], viewports[3], viewports[6]]) {
  test(`fits on ${viewport.name}`, async ({ browser }) => {
    const context = await browser.newContext(contextOptions(viewport));
    const page = await context.newPage();
    for (const path of ["/", "/menu", "/products/rose-pistachio-cake"]) {
      await page.goto(path);
      await expectNoHorizontalOverflow(page);
    }
    await context.close();
  });
}
