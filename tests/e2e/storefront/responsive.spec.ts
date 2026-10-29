import { expect, test } from "@playwright/test";
import { contextOptions, expectNoHorizontalOverflow, expectTouchFriendlyControls, seedBasket, viewports } from "../support";

const pages = [
  { name: "home", path: "/", heading: "Handcrafted treats, made with love." },
  { name: "menu", path: "/menu", heading: "Freshly baked, made to order" },
  { name: "product", path: "/products/chocolate-truffle-cake", heading: "Chocolate Truffle Cake" },
  { name: "basket", path: "/cart", heading: "Your basket", basket: true },
  { name: "checkout", path: "/checkout", heading: "Checkout", basket: true },
  { name: "custom-cake", path: "/custom-cake", heading: "Let's design your cake together" },
  { name: "admin-login", path: "/admin/login", heading: "Sign in" },
];

for (const viewport of viewports) {
  test.describe(`${viewport.name}`, () => {
    test.use(contextOptions(viewport));

    for (const target of pages) {
      test(`${target.name} fits without horizontal scrolling`, async ({ page }) => {
        if (target.basket) await seedBasket(page);
        await page.goto(target.path);
        await expect(page.getByRole("heading", { level: 1, name: target.heading })).toBeVisible();
        if (target.basket) await expect(page.getByText("Chocolate Truffle Cake").first()).toBeVisible();
        await expectNoHorizontalOverflow(page);
        await expectTouchFriendlyControls(page, target.path.startsWith("/admin") ? "main" : "#main");
        await page.screenshot({ path: `test-results/responsive/${viewport.name}/${target.name}.png`, fullPage: true });
      });
    }

    test("navigation adapts to the screen size", async ({ page }) => {
      await page.goto("/");
      const header = page.getByRole("banner");
      const menuButton = header.getByRole("button", { name: "Open menu" });
      if (viewport.width < 1024) {
        await expect(menuButton).toBeVisible();
        await expect(header.getByRole("navigation", { name: "Main" })).toBeHidden();
        await menuButton.click();
        const drawer = page.getByRole("dialog", { name: "Menu" });
        await expect(drawer).toBeVisible();
        await expect(drawer.getByRole("link", { name: "Custom cakes" })).toBeVisible();
        const box = (await drawer.boundingBox())!;
        expect(box.x).toBeGreaterThanOrEqual(0);
        expect(box.x + box.width).toBeLessThanOrEqual(viewport.width + 1);
        expect(box.height).toBeLessThanOrEqual(viewport.height + 1);
        await page.keyboard.press("Escape");
        await expect(drawer).toBeHidden();
        await expect(menuButton).toBeFocused();
      } else {
        await expect(menuButton).toBeHidden();
        await expect(header.getByRole("link", { name: "Menu", exact: true })).toBeVisible();
        await expect(header.getByRole("searchbox", { name: "Search the menu" })).toBeVisible();
      }
    });

    test("basket edit dialog fits the viewport", async ({ page }) => {
      await seedBasket(page);
      await page.goto("/cart");
      await page.getByRole("button", { name: "Edit Chocolate Truffle Cake" }).click();
      const dialog = page.getByRole("dialog", { name: /Edit Chocolate Truffle Cake/ });
      await expect(dialog).toBeVisible();
      const box = (await dialog.locator("> div").boundingBox())!;
      expect(box.y).toBeGreaterThanOrEqual(-1);
      expect(box.y + box.height).toBeLessThanOrEqual(viewport.height + 1);
      expect(box.x + box.width).toBeLessThanOrEqual(viewport.width + 1);
      await expect(dialog.getByRole("button", { name: "Save changes" })).toBeInViewport({ ratio: 0.1 }).catch(async () => {
        // Long forms scroll inside the dialog; the save button must be reachable by scrolling.
        await dialog.getByRole("button", { name: "Save changes" }).scrollIntoViewIfNeeded();
        await expect(dialog.getByRole("button", { name: "Save changes" })).toBeInViewport();
      });
    });

    test("mobile checkout bar never hides the last basket controls", async ({ page }) => {
      test.skip(viewport.width >= 1024, "Sticky bar is only used below 1024px");
      await seedBasket(page);
      await page.goto("/cart");
      await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
      const bar = page.locator("div.fixed.inset-x-0.bottom-0");
      const barTop = (await bar.boundingBox())!.y;
      const continueLink = page.getByRole("link", { name: "Continue shopping" });
      const linkBox = (await continueLink.boundingBox())!;
      expect(linkBox.y + linkBox.height).toBeLessThanOrEqual(barTop);
    });
  });
}
