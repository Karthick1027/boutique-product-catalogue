import { expect, test } from "@playwright/test";
import { site } from "../../../src/config/site";

test("exports pages, metadata, sitemap and a real 404", async ({ page, request, baseURL }) => {
  const productPaths = site.catalog.products.map(({ slug }) => "/products/" + slug);
  for (const path of ["/", "/collections", "/about", "/contact", ...productPaths]) {
    const response = await page.goto(path);
    expect(response?.status()).toBe(200);
    await expect(page).toHaveTitle(/Heritage/);
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute("href", (path === "/" ? baseURL : baseURL + path) ?? "");
    await expect(page.locator('link[rel="icon"]')).toHaveAttribute("href", "/images/boutique/mark.svg");
    if (path === "/" || productPaths.includes(path)) {
      const imageUrl = await page.locator('meta[property="og:image"]').getAttribute("content");
      expect(imageUrl).toBeTruthy();
      expect((await request.get(imageUrl!)).ok()).toBe(true);
    }
  }

  expect((await request.get("/products/missing")).status()).toBe(404);
  const sitemap = await (await request.get("/sitemap.xml")).text();
  for (const path of productPaths) expect(sitemap).toContain(path);
  expect(await (await request.get("/robots.txt")).text()).toContain("Sitemap:");
});
