import { getDisplayPrice, isOrderable } from "@/lib/pricing";
import type { Product } from "@/types";

export const sortOptions = [
  { value: "featured", label: "Featured" },
  { value: "price-asc", label: "Price: low to high" },
  { value: "price-desc", label: "Price: high to low" },
  { value: "name", label: "Name: A–Z" },
] as const;

export type SortKey = (typeof sortOptions)[number]["value"];

export function isSortKey(value: string | null | undefined): value is SortKey {
  return sortOptions.some((option) => option.value === value);
}

export type CatalogQuery = {
  query?: string;
  categoryId?: string | null;
  sort?: SortKey;
};

function normalise(value: string): string {
  return value
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

/** Every word of the query must appear in the product name. */
export function matchesQuery(product: Pick<Product, "name">, query: string): boolean {
  const terms = normalise(query).split(" ").filter(Boolean);
  if (terms.length === 0) return true;
  const name = normalise(product.name);
  return terms.every((term) => name.includes(term));
}

const byName = (a: Product, b: Product) => a.name.localeCompare(b.name);

export function filterProducts(products: Product[], { query = "", categoryId = null, sort = "featured" }: CatalogQuery): Product[] {
  const filtered = products.filter(
    (product) => (!categoryId || product.categoryId === categoryId) && matchesQuery(product, query),
  );
  const price = (product: Product) => getDisplayPrice(product).pricePaise;
  switch (sort) {
    case "price-asc":
      return filtered.sort((a, b) => price(a) - price(b) || byName(a, b));
    case "price-desc":
      return filtered.sort((a, b) => price(b) - price(a) || byName(a, b));
    case "name":
      return filtered.sort(byName);
    default:
      return filtered.sort(
        (a, b) =>
          Number(isOrderable(b)) - Number(isOrderable(a)) ||
          Number(b.isFeatured) - Number(a.isFeatured) ||
          a.displayOrder - b.displayOrder ||
          byName(a, b),
      );
  }
}

export function paginate<T>(items: T[], page: number, pageSize: number) {
  const pageCount = Math.max(1, Math.ceil(items.length / pageSize));
  const current = Math.min(Math.max(1, Math.floor(page) || 1), pageCount);
  return {
    items: items.slice(0, current * pageSize),
    page: current,
    pageCount,
    hasMore: current < pageCount,
    total: items.length,
  };
}
