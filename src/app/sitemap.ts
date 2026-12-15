import type { MetadataRoute } from "next";
import { site } from "@/config/site";
import { getCatalog } from "@/lib/data/catalog";

export const dynamic = "force-static";

export default function sitemap(): MetadataRoute.Sitemap {
  const paths = ["", "/collections", "/about", "/contact", ...getCatalog().products.map(({ slug }) => "/products/" + slug)];
  return paths.map((path) => ({ url: site.url + path }));
}
