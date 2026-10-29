import type { MetadataRoute } from "next";
import { site } from "@/config/site";

/** Generated once at build time for the static export. */
export const dynamic = "force-static";

export default function robots(): MetadataRoute.Robots {
  // Staging, preview and local environments must never be indexed.
  if (!site.isProduction) {
    return { rules: { userAgent: "*", disallow: "/" } };
  }
  return {
    rules: { userAgent: "*", allow: "/", disallow: ["/cart", "/checkout"] },
    sitemap: `${site.url}/sitemap.xml`,
    host: site.url,
  };
}
