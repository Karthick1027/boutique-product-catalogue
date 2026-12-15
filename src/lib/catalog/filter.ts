import type { Product } from "@/types";

export const sortOptions = [
  { value: "featured", label: "Featured" },
  { value: "price-asc", label: "Price: low to high" },
  { value: "price-desc", label: "Price: high to low" },
  { value: "name", label: "Name: A–Z" },
] as const;

export type SortKey = (typeof sortOptions)[number]["value"];

export const newArrivals = { id: "new-arrivals", slug: "new-arrivals", name: "New Arrivals" };

export function isSortKey(value: string | null | undefined): value is SortKey {
  return sortOptions.some((option) => option.value === value);
}

function normalise(value: string): string {
  return value.toLowerCase().normalize("NFKD").replace(/\p{M}/gu, "").replace(/[^\p{L}\p{N}\s]/gu, " ").trim();
}

export function matchesCategory(product: Product, categoryId: string) {
  return categoryId === newArrivals.id ? Boolean(product.isNew) : product.categoryId === categoryId;
}

export function filterProducts(
  products: Product[],
  { query = "", categoryId = null, sort = "featured" }: { query?: string; categoryId?: string | null; sort?: SortKey },
): Product[] {
  const terms = normalise(query).split(/\s+/).filter(Boolean);
  const filtered = products.filter((product) => {
    const name = normalise(product.name);
    return (!categoryId || matchesCategory(product, categoryId)) && terms.every((term) => name.includes(term));
  });

  if (sort === "name") return filtered.sort((a, b) => a.name.localeCompare(b.name));
  if (sort === "featured") return filtered.sort((a, b) => Number(Boolean(b.isFeatured)) - Number(Boolean(a.isFeatured)));

  return filtered.sort((a, b) => {
    if (a.price === undefined || b.price === undefined) return Number(a.price === undefined) - Number(b.price === undefined);
    return (sort === "price-asc" ? a.price - b.price : b.price - a.price) || a.name.localeCompare(b.name);
  });
}

export function paginate<T>(items: T[], page: number, pageSize: number) {
  const pageCount = Math.max(1, Math.ceil(items.length / pageSize));
  const current = Math.min(Math.max(1, Math.floor(page) || 1), pageCount);
  return {
    items: items.slice(0, current * pageSize),
    page: current,
    hasMore: current < pageCount,
    total: items.length,
  };
}
