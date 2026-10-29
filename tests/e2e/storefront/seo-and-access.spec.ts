import { expect, test } from "@playwright/test";

const BASE_URL = `http://localhost:${process.env.E2E_DEMO_PORT ?? 3100}`;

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

test("the admin area redirects to sign-in and explains when Firebase isn't connected", async ({ page, request }) => {
  await page.goto("/admin/products");
  await expect(page).toHaveURL(/\/admin\/login$/);
  await expect(page.getByText("The dashboard isn't connected yet")).toBeVisible();
  const response = await request.get("/admin/login");
  expect(response.headers()["x-robots-tag"]).toBe("noindex, nofollow");
});

test("admin APIs reject unauthenticated and cross-site requests", async ({ request }) => {
  const upload = await request.post("/api/admin/upload", { headers: { origin: BASE_URL }, multipart: { folder: "products" } });
  expect([401, 503]).toContain(upload.status());
  const session = await request.post("/api/admin/session", { headers: { origin: "https://evil.example" }, data: { idToken: "x" } });
  expect([403, 503]).toContain(session.status());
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
