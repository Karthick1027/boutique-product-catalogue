import { expect, test, type Page } from "@playwright/test";
import { contextOptions, BAKERY_WHATSAPP_NUMBER, viewports } from "../support";

const devices = [viewports[1], viewports[5]]; // 390×844 mobile and 1366×768 laptop

async function fillCheckout(page: Page) {
  await page.getByLabel("Full name").fill("Asha Test");
  await page.getByLabel("WhatsApp number").fill("98765 43210");
  const date = page.getByLabel("Preferred date");
  await date.fill((await date.getAttribute("min"))!);
  await page.getByLabel("Preferred time").selectOption({ index: 1 });
  await page.getByRole("checkbox", { name: /I agree/ }).check();
}

for (const viewport of devices) {
  test.describe(`ordering on ${viewport.name}`, () => {
    test.use(contextOptions(viewport));

    test("customer configures a cake, reviews the basket and hands off to WhatsApp", async ({ page }) => {
      await page.goto("/menu");
      await page.getByRole("searchbox", { name: "Search products by name" }).fill("truffle");
      await expect(page.getByText(/Showing 1 of 1 product/)).toBeVisible();
      await page.getByRole("link", { name: "Chocolate Truffle Cake" }).click();
      await expect(page.getByRole("heading", { level: 1, name: "Chocolate Truffle Cake" })).toBeVisible();

      await page.getByText("1 kg", { exact: true }).click();
      await page.getByRole("checkbox", { name: /Birthday candles/ }).check();
      await page.getByRole("button", { name: "Increase quantity" }).click();
      await page.getByLabel(/Message on the cake/).fill("Happy 30th Asha");
      await expect(page.getByText("₹2,500", { exact: true })).toBeVisible(); // (1200 + 50) × 2
      await page.getByRole("button", { name: "Add to basket" }).click();
      await expect(page.getByText("Added to your basket")).toBeVisible();
      await expect(page.getByRole("link", { name: "Basket, 2 items" })).toBeVisible();

      await page.getByRole("link", { name: "View basket" }).click();
      await expect(page.getByRole("heading", { level: 1, name: "Your basket" })).toBeVisible();
      await expect(page.getByText("Message: “Happy 30th Asha”")).toBeVisible();
      await page.getByRole("button", { name: "Increase quantity" }).click();
      const summary = page.getByRole("complementary", { name: "Order summary" });
      await expect(summary.getByText("₹3,750").first()).toBeVisible();

      await page.getByRole("link", { name: "Proceed to checkout" }).first().click();
      await expect(page.getByRole("heading", { level: 1, name: "Checkout" })).toBeVisible();

      // Required fields are enforced before anything is sent.
      await page.getByRole("button", { name: "Continue to payment" }).click();
      await expect(page.getByText("Please check the highlighted fields.")).toBeVisible();
      await expect(page.getByLabel("Full name")).toHaveAttribute("aria-invalid", "true");
      await expect(page.getByLabel("Full name")).toBeFocused();

      await page.getByRole("radio", { name: /Delivery/ }).check({ force: true });
      await fillCheckout(page);
      await page.getByRole("button", { name: "Continue to payment" }).click();
      await expect(page.getByText("Enter your delivery address")).toBeVisible();
      await page.getByLabel("Delivery address").fill("12 Rose Street, Indiranagar, Bengaluru");
      await page.getByRole("button", { name: "Continue to payment" }).click();

      await expect(page).toHaveURL("/checkout/payment");
      await expect(page.getByRole("heading", { level: 1, name: "Payment" })).toBeVisible();
      await expect(page.getByRole("region", { name: "Pay after bakery confirmation" }).getByText("₹3,750")).toBeVisible();
      const methods = page.getByRole("region", { name: "Payment methods" });
      await expect(methods.getByRole("heading", { name: "Scan a UPI QR code" })).toBeVisible();
      await expect(methods.getByRole("heading", { name: "Other payment methods" })).toBeVisible();
      await methods.getByText("Show merchant QR", { exact: true }).click();
      await expect(methods.getByRole("img", { name: "Bakery UPI payment QR" })).toBeVisible();
      await expect(methods.getByRole("link", { name: /Open full-size QR/ })).toHaveAttribute("href", "/images/little-oven-upi-qr.jpeg");
      await page.getByRole("link", { name: "Edit checkout details" }).click();
      await expect(page.getByLabel("Delivery address")).toHaveValue("12 Rose Street, Indiranagar, Bengaluru");
      await expect(page.getByLabel("Full name")).toHaveValue("Asha Test");
      await page.getByRole("button", { name: "Continue to payment" }).click();

      await expect(page.getByRole("heading", { name: "Your WhatsApp message is ready" })).toBeVisible({ timeout: 30_000 });
      await expect(page.getByText(/Your order has not been sent yet/)).toBeVisible();
      await expect(page.getByText(/Status: awaiting confirmation/)).toBeVisible();

      const href = (await page.getByRole("link", { name: "Open WhatsApp" }).getAttribute("href"))!;
      const digits = BAKERY_WHATSAPP_NUMBER.replace(/\D/g, "");
      expect(href.startsWith(`https://wa.me/${digits}?text=`)).toBe(true);
      const message = new URL(href).searchParams.get("text")!;
      expect(message).toContain("Chocolate Truffle Cake (1 kg) × 3");
      expect(message).toContain("Add-ons: Birthday candles (+₹50)");
      expect(message).toContain('Message on cake: "Happy 30th Asha"');
      expect(message).toContain("Subtotal: ₹3,750");
      expect(message).toContain("Delivery: charge to be confirmed");
      expect(message).toContain("Address: 12 Rose Street, Indiranagar, Bengaluru");
      expect(message).toContain("Name: Asha Test");
      expect(message).toContain("WhatsApp: +91 98765 43210");

      // Fallback when WhatsApp doesn't open.
      await page.getByText("WhatsApp didn't open?").click();
      await expect(page.getByRole("link", { name: /alternative WhatsApp link/ })).toHaveAttribute("href", new RegExp(`^https://api\\.whatsapp\\.com/send\\?phone=${digits}`));
      await expect(page.getByLabel("Order message")).toHaveValue(message);

      // The basket is kept until the customer says they've sent it.
      await page.getByRole("button", { name: /I've sent it/ }).click();
      await expect(page.getByRole("heading", { name: "Your basket is empty" })).toBeVisible();
    });
  });
}

test("opening payment without a checkout review offers a way back", async ({ page }) => {
  await page.goto("/checkout/payment");
  await expect(page.getByRole("heading", { name: "Complete checkout first" })).toBeVisible();
  await expect(page.getByRole("link", { name: "Go to checkout" })).toHaveAttribute("href", "/checkout");
  await expect(page.getByRole("link", { name: "Open WhatsApp", exact: true })).toHaveCount(0);
});

test("unavailable products can't be added to the basket", async ({ page }) => {
  await page.goto("/products/semi-naked-wedding-cake");
  await expect(page.getByText("Currently unavailable").first()).toBeVisible();
  await expect(page.getByRole("button", { name: "Add to basket" })).toHaveCount(0);
});

test("category filter and empty state", async ({ page }) => {
  await page.goto("/menu?category=cookies-brownies");
  await expect(page.getByRole("button", { name: /Cookies & Brownies/ })).toHaveAttribute("aria-pressed", "true");
  await expect(page.getByRole("article")).toHaveCount(2);
  await page.getByRole("searchbox", { name: "Search products by name" }).fill("lasagne");
  await expect(page.getByRole("heading", { name: "No treats match your search" })).toBeVisible();
  await page.getByRole("button", { name: "Clear filters" }).click();
  await expect(page.getByRole("button", { name: /^All/ })).toHaveAttribute("aria-pressed", "true");
});

test("sorting by price reorders the menu", async ({ page }) => {
  await page.goto("/menu?sort=price-asc");
  const prices = await page.getByRole("article").locator("p.mt-auto").allTextContents();
  const values = prices.map((text) => Number(text.replace(/[^\d.]/g, "")));
  expect(values).toEqual([...values].sort((a, b) => a - b));
});

test("custom cake inquiry hands off to WhatsApp and explains confirmation", async ({ page }) => {
  await page.goto("/custom-cake");
  await page.getByRole("button", { name: "Continue to WhatsApp" }).click();
  await expect(page.locator("#custom-occasion-error")).toHaveText("Choose an occasion");

  await page.getByLabel("Occasion").selectOption("Birthday");
  await page.getByLabel("Approximate size or servings").fill("About 20 people");
  await page.getByLabel("Budget range").selectOption({ index: 3 });
  await page.getByLabel("Design or theme").fill("Jungle theme with a lion topper and green drip");
  const date = page.getByLabel("Date needed");
  await date.focus();
  await date.fill((await date.getAttribute("min"))!);
  await page.getByLabel("Full name").fill("Ravi Test");
  await page.getByLabel("WhatsApp number").fill("+91 91234 56789");
  await page.getByRole("checkbox", { name: /I agree/ }).check();
  await page.getByRole("button", { name: "Continue to WhatsApp" }).click();

  // The server action can be slow while many browsers run in parallel.
      await expect(page.getByRole("heading", { name: "Your WhatsApp message is ready" })).toBeVisible({ timeout: 30_000 });
  const href = (await page.getByRole("link", { name: "Open WhatsApp" }).getAttribute("href"))!;
  const message = new URL(href).searchParams.get("text")!;
  expect(message).toContain("Occasion: Birthday");
  expect(message).toContain("Jungle theme with a lion topper");
});
