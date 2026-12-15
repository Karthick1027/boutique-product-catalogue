import { site } from "@/config/site";

export function getCatalog() {
  return site.catalog;
}

export function getProductBySlug(slug: string) {
  return getCatalog().products.find((product) => product.slug === slug);
}
