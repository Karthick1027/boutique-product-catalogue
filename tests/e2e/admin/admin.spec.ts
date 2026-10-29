import { expect, test, type Page } from "@playwright/test";
import { contextOptions, expectNoHorizontalOverflow, viewports } from "../support";

/**
 * Runs only under the Firebase Emulator Suite (`npm run test:e2e:emulators`),
 * against accounts and sample data created by scripts/seed.ts.
 */

const BASE_URL = `http://localhost:${process.env.E2E_EMULATOR_PORT ?? 3200}`;
const PASSWORD = process.env.SEED_ADMIN_PASSWORD || "emulator-only-password";

// A valid 1×1 PNG.
const PNG = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==",
  "base64",
);

async function signIn(page: Page, email = "admin@example.com") {
  await page.goto("/admin/login");
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password").fill(PASSWORD);
  await page.getByRole("button", { name: "Sign in" }).click();
  if (email === "admin@example.com") {
    // Wait until the session cookie is set and the dashboard has loaded.
    await expect(page.getByRole("heading", { level: 1, name: "Dashboard" })).toBeVisible();
  }
}

test.describe.configure({ mode: "serial" });

test("accounts without the admin claim are refused", async ({ page }) => {
  await signIn(page, "staff@example.com");
  await expect(page.getByText("This account doesn't have admin access.")).toBeVisible();
  await page.goto("/admin");
  await expect(page).toHaveURL(/\/admin\/login$/);
});

test("a forged session cookie doesn't grant access", async ({ page, context }) => {
  await context.addCookies([{ name: "__session", value: "forged-value", url: BASE_URL }]);
  await page.goto("/admin/products");
  await expect(page).toHaveURL(/\/admin\/login$/);
});

test("owner manages a product end to end and the storefront updates", async ({ page }) => {
  await signIn(page);
  await expect(page.getByRole("heading", { level: 1, name: "Dashboard" })).toBeVisible();
  await expect(page.getByText("Sample content is live on your storefront")).toBeVisible();
  await expect(page.getByText("Active products")).toBeVisible();

  // Create
  await page.getByRole("link", { name: "Add product" }).first().click();
  await expect(page.getByRole("heading", { level: 1, name: "Add product" })).toBeVisible();
  await page.getByLabel("Product name").fill("E2E Test Sponge");
  await expect(page.getByLabel("URL slug")).toHaveValue("e2e-test-sponge");
  await page.getByLabel("Category").selectOption({ label: "Cakes" });
  await page.getByLabel("Short description").fill("A sponge created by the end-to-end test.");
  await page.getByLabel("Price (₹)").fill("499");
  await page.locator('input[type="file"]').setInputFiles({ name: "sponge.png", mimeType: "image/png", buffer: PNG });
  await expect(page.getByRole("img", { name: "Image 1" })).toBeVisible();
  await page.getByRole("button", { name: "Create product" }).click();
  await expect(page.getByText("Product created.")).toBeVisible();
  await expect(page).toHaveURL(/\/admin\/products\/edit\?id=/);

  // Storefront shows it immediately
  const storefront = await page.context().newPage();
  await storefront.goto("/products/e2e-test-sponge");
  await expect(storefront.getByRole("heading", { level: 1, name: "E2E Test Sponge" })).toBeVisible();
  await expect(storefront.getByText("₹499").first()).toBeVisible();
  await expect(storefront.getByRole("img", { name: "E2E Test Sponge" })).toBeVisible();

  // Edit price
  await page.getByLabel("Price (₹)").fill("549");
  await page.getByRole("button", { name: "Save changes" }).click();
  await expect(page.getByText("Changes saved.")).toBeVisible();
  await storefront.reload();
  await expect(storefront.getByText("₹549").first()).toBeVisible();

  // Search, mark unavailable, feature
  await page.goto("/admin/products?q=E2E");
  await expect(page.getByText("1 of")).toBeVisible();
  await page.getByRole("switch", { name: "E2E Test Sponge available to order" }).first().click({ force: true });
  await expect(page.getByText("E2E Test Sponge updated.")).toBeVisible();
  await storefront.reload();
  await expect(storefront.getByText("Currently unavailable").first()).toBeVisible();

  // Delete with confirmation
  await page.getByRole("button", { name: "Delete E2E Test Sponge" }).first().click();
  const dialog = page.getByRole("dialog", { name: "Delete E2E Test Sponge?" });
  await expect(dialog).toBeVisible();
  await dialog.getByRole("button", { name: "Delete product" }).click();
  await expect(page.getByText("E2E Test Sponge deleted.")).toBeVisible();
  await storefront.reload();
  await expect(storefront.getByRole("heading", { name: "We couldn't find that page" })).toBeVisible();
});

test("categories with products can't be deleted; new categories can", async ({ page }) => {
  await signIn(page);
  await page.goto("/admin/categories");
  await page.getByRole("button", { name: "Delete Cakes" }).click();
  await page.getByRole("dialog").getByRole("button", { name: "Delete category" }).click();
  await expect(page.getByText(/still has 3 products/)).toBeVisible();

  await page.getByRole("button", { name: "New category" }).click();
  const dialog = page.getByRole("dialog", { name: "New category" });
  await dialog.getByLabel("Name").fill("E2E Pies");
  await dialog.getByRole("button", { name: "Create category" }).click();
  await expect(page.getByText("Category created.")).toBeVisible();
  await expect(page.getByText("E2E Pies")).toBeVisible();
  await page.getByRole("button", { name: "Delete E2E Pies" }).click();
  await page.getByRole("dialog").getByRole("button", { name: "Delete category" }).click();
  await expect(page.getByText("E2E Pies deleted.")).toBeVisible();
});

test("settings changes appear on the storefront", async ({ page }) => {
  await signIn(page);
  await page.goto("/admin/settings");
  await page.getByLabel("Show an announcement at the top of the site").check();
  await page.getByLabel("Message", { exact: true }).fill("E2E announcement: festive orders open");
  await page.getByRole("button", { name: "Save settings" }).click();
  await expect(page.getByText("Settings saved. The storefront is updated.")).toBeVisible();
  await page.goto("/");
  await expect(page.getByText("E2E announcement: festive orders open")).toBeVisible();
});

test("the bakery WhatsApp number is validated, saved, reloaded and drives checkout", async ({ page, browser }) => {
  const numberField = () => page.getByLabel("WhatsApp number for orders");
  const saveSettings = () => page.getByRole("button", { name: "Save settings" }).click();

  async function checkout() {
    const customer = await browser.newContext({ baseURL: BASE_URL });
    const shop = await customer.newPage();
    await shop.goto("/products/fudgy-walnut-brownies");
    await shop.getByRole("button", { name: "Add to basket" }).click();
    await shop.goto("/checkout");
    await expect(shop.getByRole("heading", { level: 1, name: "Checkout" })).toBeVisible();
    return { shop, customer };
  }

  await signIn(page);
  await page.goto("/admin/settings");

  // 1. Invalid input is rejected with a clear message and is not saved.
  await numberField().fill("12345");
  await saveSettings();
  await expect(page.getByText(/Enter a 10-digit Indian mobile number/).first()).toBeVisible();
  await expect(page.getByText("Settings saved. The storefront is updated.")).toHaveCount(0);
  await page.reload();
  await expect(numberField()).toHaveValue("+910000000000");

  // 2. A local Indian mobile is saved normalised to +91 and reloads from Firestore.
  await numberField().fill("90000 00000");
  await saveSettings();
  await expect(page.getByText("Settings saved. The storefront is updated.")).toBeVisible();
  await page.reload();
  await expect(numberField()).toHaveValue("+919000000000");

  // 3. Checkout is enabled and the order link uses 91 + the 10-digit number.
  let { shop, customer } = await checkout();
  await expect(shop.getByRole("button", { name: "Continue to WhatsApp" })).toBeEnabled();
  await shop.getByLabel("Full name").fill("Number Tester");
  await shop.getByLabel("WhatsApp number").fill("98765 43210");
  const date = shop.getByLabel("Preferred date");
  await date.fill((await date.getAttribute("min"))!);
  await shop.getByLabel("Preferred time").selectOption({ index: 1 });
  await shop.getByRole("checkbox", { name: /I agree/ }).check();
  await shop.getByRole("button", { name: "Continue to WhatsApp" }).click();
  const href = (await shop.getByRole("link", { name: "Open WhatsApp" }).getAttribute("href"))!;
  expect(href.startsWith("https://wa.me/919000000000?text=")).toBe(true);
  expect(new URL(href).searchParams.get("text")).toContain("WhatsApp: +91 98765 43210");
  await customer.close();

  // 4. Clearing the number disables checkout again, with an explanation.
  await numberField().fill("");
  await saveSettings();
  await expect(page.getByText("Settings saved. The storefront is updated.").first()).toBeVisible();
  ({ shop, customer } = await checkout());
  await expect(shop.getByRole("button", { name: "Continue to WhatsApp" })).toBeDisabled();
  await expect(shop.getByText(/Unavailable until the bakery adds its WhatsApp number/)).toBeVisible();
  await customer.close();

  // Restore the fixture number for the tests that follow.
  await page.reload();
  await numberField().fill("+910000000000");
  await saveSettings();
  await expect(page.getByText("Settings saved. The storefront is updated.").first()).toBeVisible();
});

test("a checkout is stored as a pending inquiry that the owner can confirm", async ({ page }) => {
  await page.goto("/products/fudgy-walnut-brownies");
  await page.getByRole("button", { name: "Add to basket" }).click();
  await page.goto("/checkout");
  await page.getByLabel("Full name").fill("Inquiry Tester");
  await page.getByLabel("WhatsApp number").fill("98765 43210");
  const date = page.getByLabel("Preferred date");
  await date.fill((await date.getAttribute("min"))!);
  await page.getByLabel("Preferred time").selectOption({ index: 1 });
  await page.getByRole("checkbox", { name: /I agree/ }).check();
  await page.getByRole("button", { name: "Continue to WhatsApp" }).click();
  await expect(page.getByText(/Status: awaiting confirmation/)).toBeVisible();
  const reference = (await page.locator("strong.font-mono").textContent())!;
  expect(reference).toMatch(/^LO-[A-Z0-9]{6}$/);

  await signIn(page);
  await page.goto("/admin/inquiries");
  const card = page.getByRole("article").filter({ hasText: reference });
  await expect(card.getByText("Pending confirmation").first()).toBeVisible();
  await expect(card.getByText("Fudgy Walnut Brownies (Box of 6) × 1")).toBeVisible();
  await card.getByLabel("Status").selectOption("confirmed");
  await card.getByLabel("Private note").fill("Collect at 5 pm");
  await card.getByRole("button", { name: "Save" }).click();
  await expect(page.getByText("Inquiry updated.")).toBeVisible();
  await expect(page.getByRole("article").filter({ hasText: reference }).locator("header").getByText("Confirmed by you")).toBeVisible();
});

test("signing out ends the session", async ({ page }) => {
  await signIn(page);
  await expect(page.getByRole("heading", { level: 1, name: "Dashboard" })).toBeVisible();
  await page.setViewportSize({ width: 1366, height: 768 });
  await page.getByRole("button", { name: "Sign out" }).click();
  await expect(page).toHaveURL(/\/admin\/login$/);
  await page.goto("/admin");
  await expect(page).toHaveURL(/\/admin\/login$/);
});

const adminPages = [
  { name: "dashboard", path: "/admin", heading: "Dashboard" },
  { name: "products", path: "/admin/products", heading: "Products" },
  { name: "product-new", path: "/admin/products/new", heading: "Add product" },
  { name: "product-edit", path: "/admin/products/edit?id=chocolate-truffle-cake", heading: "Edit product" },
  { name: "categories", path: "/admin/categories", heading: "Categories" },
  { name: "inquiries", path: "/admin/inquiries", heading: "Inquiries" },
  { name: "settings", path: "/admin/settings", heading: "Business settings" },
];

for (const viewport of viewports) {
  test.describe(`admin on ${viewport.name}`, () => {
    test.use(contextOptions(viewport));

    test("every admin screen fits and navigation works", async ({ page }) => {
      await signIn(page);
      await expect(page.getByRole("heading", { level: 1, name: "Dashboard" })).toBeVisible();
      for (const target of adminPages) {
        await page.goto(target.path);
        await expect(page.getByRole("heading", { level: 1, name: target.heading })).toBeVisible();
        await page.waitForLoadState("networkidle");
        await expectNoHorizontalOverflow(page);
        await page.screenshot({ path: `test-results/responsive-admin/${viewport.name}/${target.name}.png`, fullPage: true });
      }

      if (viewport.width < 1024) {
        await page.getByRole("button", { name: "Open admin menu" }).click();
        const drawer = page.getByRole("dialog", { name: "Owner dashboard" });
        await drawer.getByRole("link", { name: "Products" }).click();
      } else {
        await page.getByRole("navigation", { name: "Admin" }).getByRole("link", { name: "Products" }).click();
      }
      await expect(page.getByRole("heading", { level: 1, name: "Products" })).toBeVisible();
      if (viewport.width < 1280) {
        // Cards instead of a squeezed table, with every action reachable.
        await expect(page.locator("table")).toBeHidden();
        for (const action of [page.getByRole("link", { name: "Edit Chocolate Truffle Cake" }).last(), page.getByRole("button", { name: "Delete Chocolate Truffle Cake" }).last()]) {
          await action.scrollIntoViewIfNeeded();
          await expect(action).toBeInViewport();
        }
      } else {
        await expect(page.locator("table")).toBeVisible();
        await expect(page.getByRole("button", { name: "Delete Chocolate Truffle Cake" }).first()).toBeInViewport();
      }
    });
  });
}
