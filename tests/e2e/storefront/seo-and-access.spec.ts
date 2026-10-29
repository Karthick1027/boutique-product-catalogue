import { expect, test } from "@playwright/test";

const BASE_URL = `http://localhost:${process.env.E2E_STORE_PORT ?? 3110}`;

test("non-production deployments are not indexable", async ({ request, page }) => {
  const robots = await (await request.get("/robots.txt")).text();
  expect(robots).toContain("Disallow: /");
  await page.goto("/");
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", /noindex/);
});

test("pages carry titles, canonical URLs and Open Graph metadata", async ({ page }) => {
  await page.goto("/menu");
  await expect(page).toHaveTitle(/Menu · The Little Oven/);
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute("href", `${BASE_URL}/menu`);
  await expect(page.locator('meta[property="og:site_name"]')).toHaveAttribute("content", "The Little Oven");
});

test("sample products are excluded from the sitemap and marked noindex", async ({ request, page }) => {
  const sitemap = await (await request.get("/sitemap.xml")).text();
  expect(sitemap).toContain(`<loc>${BASE_URL}/menu</loc>`);
  expect(sitemap).not.toContain("/products/");
  await page.goto("/products/chocolate-truffle-cake");
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", /noindex/);
  await expect(page.getByText("Sample item").first()).toBeVisible();
  await expect(page.getByText(/Preview mode/)).toBeVisible();
});

test("nested pages load directly and survive a refresh (static hosting, clean URLs)", async ({ page }) => {
  for (const [path, heading] of [
    ["/menu", "Freshly baked, made to order"],
    ["/products/chocolate-truffle-cake", "Chocolate Truffle Cake"],
    ["/custom-cake", "Let's design your cake together"],
    ["/cart", "Your basket"],
    ["/checkout", "Checkout"],
  ] as const) {
    const response = await page.goto(path);
    expect(response?.status(), path).toBe(200);
    await expect(page.getByRole("heading", { level: 1, name: heading })).toBeVisible();
    await page.reload();
    await expect(page.getByRole("heading", { level: 1, name: heading })).toBeVisible();
  }
  // Menu filters live in the query string and survive a reload too.
  await page.goto("/menu?category=cakes");
  await page.reload();
  await expect(page).toHaveURL(/category=cakes/);
});

test("unknown pages and products show the site's 404 page", async ({ page }) => {
  for (const path of ["/no-such-page", "/products/no-such-cake"]) {
    const response = await page.goto(path);
    expect(response?.status(), path).toBe(404);
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  }
});

test("the public site needs no backend: no API, Firebase or Storage requests", async ({ page }) => {
  const backendRequests: string[] = [];
  page.on("request", (request) => {
    if (/\/api\/|firebase|firestore|googleapis|identitytoolkit/.test(request.url())) backendRequests.push(request.url());
  });
  for (const path of ["/", "/menu", "/products/chocolate-truffle-cake", "/cart", "/checkout", "/custom-cake"]) {
    await page.goto(path);
    await page.waitForLoadState("networkidle");
  }
  expect(backendRequests).toEqual([]);
  // The old admin and API routes no longer exist.
  expect((await page.request.get("/admin")).status()).toBe(404);
  expect((await page.request.post("/api/admin/session")).status()).toBe(404);
});

test("keyboard users can skip to content and see focus", async ({ page }) => {
  await page.goto("/");
  await page.keyboard.press("Tab");
  const skip = page.getByRole("link", { name: "Skip to content" });
  await expect(skip).toBeFocused();
  await expect(skip).toBeVisible();
  const outline = await skip.evaluate((element) => getComputedStyle(element).outlineStyle);
  expect(outline).not.toBe("none");
});

test("reduced-motion preference disables transitions", async ({ browser }) => {
  const context = await browser.newContext({ reducedMotion: "reduce" });
  const page = await context.newPage();
  await page.goto("/menu");
  const duration = await page.getByRole("article").first().evaluate((element) => getComputedStyle(element).transitionDuration);
  expect(parseFloat(duration)).toBeLessThan(0.01);
  await context.close();
});
