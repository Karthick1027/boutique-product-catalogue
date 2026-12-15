import { expect, test } from "@playwright/test";

test("exports pages, metadata, sitemap and a real 404", async ({ page, request, baseURL }) => {
  for (const path of ["/", "/collections", "/about", "/contact", "/products/plum-zari-silk-saree"]) {
    const response = await page.goto(path);
    expect(response?.status()).toBe(200);
    await expect(page).toHaveTitle(/Boutique Product Catalogue/);
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute("href", (path === "/" ? baseURL : baseURL + path) ?? "");
    await expect(page.locator('link[rel="icon"]')).toHaveAttribute("href", "/images/boutique/mark.svg");
  }

  expect((await request.get("/products/missing")).status()).toBe(404);
  expect(await (await request.get("/sitemap.xml")).text()).toContain("/products/plum-zari-silk-saree");
  expect(await (await request.get("/robots.txt")).text()).toContain("Sitemap:");
});
