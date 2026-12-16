import type { Product } from "@/types";
import { getProductPrice } from "@/lib/money";

export const sortOptions = [
  { value: "featured", label: "Featured" },
  { value: "newest", label: "Newest arrivals" },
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
  { query = "", categoryId = null, sort = "featured", minPrice, maxPrice, onOffer = false }: {
    query?: string;
    categoryId?: string | null;
    sort?: SortKey;
    minPrice?: number;
    maxPrice?: number;
    onOffer?: boolean;
  },
): Product[] {
  const terms = normalise(query).split(/\s+/).filter(Boolean);
  const filtered = products.filter((product) => {
    const price = getProductPrice(product);
    const searchable = normalise([product.name, product.id, product.categoryId, product.material, ...product.colours].join(" "));
    return (!categoryId || matchesCategory(product, categoryId))
      && (!onOffer || price !== product.price)
      && (minPrice === undefined || (price !== undefined && price >= minPrice))
      && (maxPrice === undefined || (price !== undefined && price <= maxPrice))
      && terms.every((term) => searchable.includes(term));
  });

  if (sort === "name") return filtered.sort((a, b) => a.name.localeCompare(b.name));
  if (sort === "featured") return filtered.sort((a, b) => Number(Boolean(b.isFeatured)) - Number(Boolean(a.isFeatured)));
  if (sort === "newest") return filtered.sort((a, b) =>
    (b.addedAt ?? "").localeCompare(a.addedAt ?? "") || Number(Boolean(b.isNew)) - Number(Boolean(a.isNew)),
  );

  return filtered.sort((a, b) => {
    const first = getProductPrice(a);
    const second = getProductPrice(b);
    if (first === undefined || second === undefined) return Number(first === undefined) - Number(second === undefined);
    return (sort === "price-asc" ? first - second : second - first) || a.name.localeCompare(b.name);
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
