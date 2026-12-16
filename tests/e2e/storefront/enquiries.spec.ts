import { expect, test } from "@playwright/test";

test("filters, searches, switches photos and prepares a product enquiry", async ({ page, baseURL }) => {
  await page.goto("/collections?category=new-arrivals");
  await expect(page.getByRole("button", { name: /New Arrivals/ })).toHaveAttribute("aria-pressed", "true");
  await page.getByRole("searchbox").fill("plum silk");
  await expect(page.getByText(/Showing 1 of 1 product/)).toBeVisible();
  await expect(page).toHaveURL(/q=plum\+silk/);
  await page.getByRole("link", { name: "Plum Zari Silk Saree", exact: true }).click();

  await expect(page.getByRole("heading", { name: "Plum Zari Silk Saree" })).toBeVisible();
  await expect(page.getByRole("group", { name: "Available colours" })).toBeVisible();
  await page.getByRole("button", { name: "Show photo 2" }).click();
  const photo = page.getByAltText("Plum Zari Silk Saree — photo 2 of 2");
  await expect(photo).toBeVisible();
  await expect.poll(() => photo.evaluate((img: HTMLImageElement) => img.complete && img.naturalWidth > 0)).toBe(true);

  const enquiry = new URL((await page.getByRole("link", { name: "Enquire on WhatsApp", exact: true }).getAttribute("href"))!);
  expect(enquiry.origin + enquiry.pathname).toBe("https://wa.me/12025550123");
  expect(enquiry.searchParams.get("text")).toContain("Product: Plum Zari Silk Saree\nProduct ID: BTQ001\nSize: One size\nColour: Plum");
  expect(enquiry.searchParams.get("text")).toContain(baseURL + "/products/plum-zari-silk-saree");

  await page.goto("/products/ivory-threadwork-salwar-suit");
  const productEnquiry = page.getByRole("link", { name: "Enquire on WhatsApp", exact: true });
  expect(new URL((await productEnquiry.getAttribute("href"))!).searchParams.get("text")).not.toContain("Size:");
  await page.getByText("M", { exact: true }).click();
  await expect(page.getByRole("radio", { name: "M", exact: true })).toBeChecked();
  expect(new URL((await productEnquiry.getAttribute("href"))!).searchParams.get("text")).toContain("Size: M\nColour: Ivory");
  await expect(page.getByRole("link", { name: "Chat with the boutique on WhatsApp" })).toHaveAttribute("href", /^https:\/\/wa\.me\/12025550123\?text=/);
});

test("uses discounted prices for filtering and supports sorting and clearing", async ({ page }) => {
  await page.goto("/collections?offer=1");
  await expect(page.getByRole("checkbox", { name: "On offer" })).toBeChecked();
  await expect(page.getByRole("heading", { level: 3 })).toHaveText("Ivory Threadwork Salwar Suit");
  await page.getByRole("button", { name: "Clear filters" }).click();
  await page.getByLabel("Sort by").selectOption("newest");
  await expect(page.getByRole("heading", { level: 3 }).first()).toHaveText("Antique Gold Jhumkas");
  await page.getByLabel("Sort by").selectOption("price-desc");
  await expect(page.getByRole("heading", { level: 3 }).first()).toHaveText("Emerald Zardozi Lehenga");
  await page.getByRole("spinbutton", { name: "Minimum price" }).fill("4000");
  await page.getByRole("spinbutton", { name: "Maximum price" }).fill("4500");
  await expect(page.getByRole("heading", { level: 3 })).toHaveText("Ivory Threadwork Salwar Suit");
  await page.getByRole("searchbox").fill("plum");
  await expect(page.getByText("No pieces match your search")).toBeVisible();
  await page.getByRole("button", { name: "Clear filters" }).click();
  await expect(page.getByText("Showing 12 of 16 products", { exact: true })).toBeVisible();
  for (const [category, count] of [["Sarees", 3], ["Kurtis", 3], ["Salwar Suits", 3], ["Lehengas", 3], ["Blouses", 2], ["Accessories", 2]] as const) {
    await expect(page.getByRole("button", { name: `${category} (${count})`, exact: true })).toBeVisible();
  }
  await page.getByRole("button", { name: "Show more pieces" }).click();
  await expect(page.getByRole("heading", { level: 3 })).toHaveCount(16);
  await expect(page.getByRole("heading", { name: "Pearl Kundan Chandbalis" })).toBeVisible();
});

test("applies category and price filters in the mobile drawer", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 });
  await page.goto("/collections");
  await page.getByRole("button", { name: "Filters", exact: true }).click();
  const drawer = page.getByRole("dialog", { name: "Filters" });
  await drawer.getByRole("button", { name: /Salwar Suits/ }).click();
  await drawer.getByRole("spinbutton", { name: "Maximum price" }).pressSequentially("4200");
  await drawer.getByRole("button", { name: "Show results (0)" }).click();
  await expect(drawer).toBeHidden();
  await expect(page.getByText("No pieces match your search")).toBeVisible();
  await expect(page).toHaveURL(/category=salwar-suits&max=4200/);
  await page.getByRole("button", { name: "Clear filters" }).click();
  await expect(page.getByText("Showing 12 of 16 products", { exact: true })).toBeVisible();
});
