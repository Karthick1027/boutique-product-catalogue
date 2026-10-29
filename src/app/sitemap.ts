import type { MetadataRoute } from "next";
import { site } from "@/config/site";
import { getCatalog } from "@/lib/data/catalog";

/** Generated once at build time for the static export. */
export const dynamic = "force-static";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const catalog = await getCatalog();
  const staticRoutes = ["", "/menu", "/custom-cake"].map((path) => ({
    url: `${site.url}${path}`,
    changeFrequency: "weekly" as const,
    priority: path === "" ? 1 : 0.8,
  }));
  // Sample products are never listed as real pages.
  const productRoutes = catalog.products
    .filter((product) => !product.isDemo)
    .map((product) => ({
      url: `${site.url}/products/${product.slug}`,
      ...(product.updatedAt ? { lastModified: product.updatedAt } : {}),
      changeFrequency: "weekly" as const,
      priority: 0.7,
    }));
  return [...staticRoutes, ...productRoutes];
}
