import type { MetadataRoute } from "next";
import { site } from "@/config/site";

export default function robots(): MetadataRoute.Robots {
  // Staging, preview and local environments must never be indexed.
  if (!site.isProduction) {
    return { rules: { userAgent: "*", disallow: "/" } };
  }
  return {
    rules: { userAgent: "*", allow: "/", disallow: ["/admin", "/api", "/cart", "/checkout"] },
    sitemap: `${site.url}/sitemap.xml`,
    host: site.url,
  };
}
