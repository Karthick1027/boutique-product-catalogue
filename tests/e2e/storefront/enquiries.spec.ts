import { expect, test } from "@playwright/test";

test("filters, searches, switches photos and prepares a product enquiry", async ({ page }) => {
  await page.goto("/collections?category=new-arrivals");
  await expect(page.getByRole("button", { name: /New Arrivals/ })).toHaveAttribute("aria-pressed", "true");
  await page.getByRole("searchbox").fill("plum silk");
  await expect(page.getByText(/Showing 1 of 1 product/)).toBeVisible();
  await expect(page).toHaveURL(/q=plum\+silk/);
  await page.getByRole("link", { name: /Plum Zari Silk Saree/ }).click();

  await expect(page.getByRole("heading", { name: "Plum Zari Silk Saree" })).toBeVisible();
  await expect(page.getByText("Available colours")).toBeVisible();
  await page.getByRole("button", { name: "Show photo 2" }).click();
  const photo = page.getByAltText("Plum Zari Silk Saree — photo 2 of 2");
  await expect(photo).toBeVisible();
  await expect.poll(() => photo.evaluate((img: HTMLImageElement) => img.complete && img.naturalWidth > 0)).toBe(true);

  const enquiry = new URL((await page.getByRole("link", { name: /Enquire Now/ }).getAttribute("href"))!);
  expect(enquiry.origin + enquiry.pathname).toBe("https://wa.me/12025550123");
  expect(enquiry.searchParams.get("text")).toContain("Plum Zari Silk Saree");
});
