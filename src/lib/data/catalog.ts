import { activeBakery } from "@/content/bakeries";
import type { BusinessSettings, Catalog, Product } from "@/types";

const byDisplayOrder = <T extends { displayOrder: number; name: string }>(a: T, b: T) =>
  a.displayOrder - b.displayOrder || a.name.localeCompare(b.name);

/**
 * Public catalogue from the active bakery's config files (src/content/bakeries):
 * active categories and published products only. Everything is static and
 * read at build time; there is no database.
 */
export async function getCatalog(): Promise<Catalog> {
  const categories = activeBakery.categories.filter((category) => category.isActive).sort(byDisplayOrder);
  const activeCategoryIds = new Set(categories.map((category) => category.id));
  // Products in a hidden category are hidden with it.
  const products = activeBakery.products
    .filter((product) => product.isPublished && activeCategoryIds.has(product.categoryId))
    .sort(byDisplayOrder);
  return { source: products.some((product) => product.isDemo) ? "demo" : "static", categories, products };
}

export async function getProductBySlug(slug: string): Promise<Product | null> {
  const catalog = await getCatalog();
  return catalog.products.find((product) => product.slug === slug) ?? null;
}

/** The active bakery's business settings, validated at build time. */
export async function getSettings(): Promise<BusinessSettings> {
  return activeBakery.settings;
}
