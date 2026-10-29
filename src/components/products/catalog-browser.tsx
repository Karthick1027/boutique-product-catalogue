"use client";

import { Search, SearchX, X } from "lucide-react";
import { usePathname, useSearchParams } from "next/navigation";
import { useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { filterProducts, isSortKey, paginate, sortOptions, type SortKey } from "@/lib/catalog/filter";
import { cn } from "@/lib/cn";
import type { Category, Product } from "@/types";
import { ProductCard, ProductGrid } from "./product-card";

export const CATALOG_PAGE_SIZE = 12;

type CatalogBrowserProps = {
  products: Product[];
  categories: Category[];
};

export function CatalogBrowser({ products, categories }: CatalogBrowserProps) {
  const searchParams = useSearchParams();
  const pathname = usePathname();

  const urlQuery = searchParams.get("q") ?? "";
  const categorySlug = searchParams.get("category");
  const sortParam = searchParams.get("sort");
  const sort: SortKey = isSortKey(sortParam) ? sortParam : "featured";
  const page = Number(searchParams.get("page")) || 1;

  const [query, setQuery] = useState(urlQuery);
  const [seenUrlQuery, setSeenUrlQuery] = useState(urlQuery);
  const [writtenUrlQuery, setWrittenUrlQuery] = useState<string | null>(null);
  if (urlQuery !== seenUrlQuery) {
    setSeenUrlQuery(urlQuery);
    // Only follow URL changes made elsewhere (header search, back button), not our own.
    if (urlQuery !== writtenUrlQuery) setQuery(urlQuery);
  }

  const activeCategory = categories.find((category) => category.slug === categorySlug) ?? null;
  const categoryById = useMemo(() => new Map(categories.map((category) => [category.id, category])), [categories]);
  const countByCategory = useMemo(() => {
    const counts = new Map<string, number>();
    for (const product of products) counts.set(product.categoryId, (counts.get(product.categoryId) ?? 0) + 1);
    return counts;
  }, [products]);

  const results = useMemo(
    () => filterProducts(products, { query, categoryId: activeCategory?.id ?? null, sort }),
    [products, query, activeCategory, sort],
  );
  const pageData = paginate(results, page, CATALOG_PAGE_SIZE);

  /**
   * Filtering happens in the browser, so the URL is updated with the native
   * History API (which Next.js syncs with useSearchParams) rather than a
   * server navigation.
   */
  function updateParams(changes: Record<string, string | null>) {
    const params = new URLSearchParams(searchParams.toString());
    for (const [key, value] of Object.entries(changes)) {
      if (value === null || value === "") params.delete(key);
      else params.set(key, value);
    }
    const queryString = params.toString();
    window.history.replaceState(null, "", queryString ? `${pathname}?${queryString}` : pathname);
  }

  /**
   * Updates the URL immediately rather than after a delay: a deferred update
   * could fire while the customer is already navigating to a product and
   * cancel that navigation.
   */
  function changeQuery(value: string) {
    setQuery(value);
    const trimmed = value.trim();
    setWrittenUrlQuery(trimmed);
    updateParams({ q: trimmed || null, page: null });
  }

  const hasFilters = Boolean(query.trim() || activeCategory);

  return (
    <div className="space-y-6">
      <div className="space-y-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
          <div className="relative flex-1">
            <label htmlFor="catalog-search" className="sr-only">
              Search products by name
            </label>
            <Search className="pointer-events-none absolute left-4 top-1/2 size-5 -translate-y-1/2 text-muted" aria-hidden="true" />
            <input
              id="catalog-search"
              type="search"
              value={query}
              onChange={(event) => changeQuery(event.target.value)}
              placeholder="Search by product name"
              enterKeyHint="search"
              autoComplete="off"
              className="min-h-12 w-full rounded-full border border-line-strong bg-surface pl-12 pr-12 text-base shadow-soft focus-visible:border-forest"
            />
            {query && (
              <button
                type="button"
                onClick={() => changeQuery("")}
                className="absolute right-1 top-1/2 inline-flex size-10 -translate-y-1/2 items-center justify-center rounded-full text-muted hover:bg-sage-50"
                aria-label="Clear search"
              >
                <X className="size-4.5" aria-hidden="true" />
              </button>
            )}
          </div>
          <div className="flex items-center gap-2 sm:w-60">
            <label htmlFor="catalog-sort" className="shrink-0 text-sm font-medium text-muted">
              Sort by
            </label>
            <div className="relative flex-1">
              <select
                id="catalog-sort"
                value={sort}
                onChange={(event) => updateParams({ sort: event.target.value === "featured" ? null : event.target.value, page: null })}
                className="min-h-12 w-full appearance-none rounded-full border border-line-strong bg-surface pl-4 pr-10 text-base focus-visible:border-forest"
              >
                {sortOptions.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
              <svg className="pointer-events-none absolute right-4 top-1/2 size-4 -translate-y-1/2 text-muted" viewBox="0 0 20 20" fill="none" aria-hidden="true">
                <path d="m5 7.5 5 5 5-5" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </div>
          </div>
        </div>

        <div role="group" aria-label="Filter by category" className="-mx-4 overflow-x-auto px-4 scrollbar-none sm:mx-0 sm:px-0">
          <div className="flex w-max gap-2 pb-1 sm:w-auto sm:flex-wrap">
            <CategoryChip active={!activeCategory} onClick={() => updateParams({ category: null, page: null })}>
              All <span className="text-current/70">({products.length})</span>
            </CategoryChip>
            {categories.map((category) => (
              <CategoryChip
                key={category.id}
                active={activeCategory?.id === category.id}
                onClick={() => updateParams({ category: category.slug, page: null })}
              >
                {category.name} <span className="text-current/70">({countByCategory.get(category.id) ?? 0})</span>
              </CategoryChip>
            ))}
          </div>
        </div>
      </div>

      <p className="text-sm text-muted" aria-live="polite">
        {pageData.total === 0
          ? "No products found"
          : `Showing ${pageData.items.length} of ${pageData.total} ${pageData.total === 1 ? "product" : "products"}`}
        {activeCategory && ` in ${activeCategory.name}`}
        {query.trim() && ` matching “${query.trim()}”`}
      </p>

      {pageData.total === 0 ? (
        <EmptyState
          icon={<SearchX className="size-6" aria-hidden="true" />}
          title={products.length === 0 ? "The menu is being prepared" : "No treats match your search"}
          action={
            hasFilters ? (
              <Button
                variant="secondary"
                onClick={() => {
                  setQuery("");
                  setWrittenUrlQuery("");
                  updateParams({ q: null, category: null, page: null });
                }}
              >
                Clear filters
              </Button>
            ) : undefined
          }
        >
          {products.length === 0
            ? "New products will appear here soon. You can still message the bakery on WhatsApp."
            : "Try a different name or browse all categories."}
        </EmptyState>
      ) : (
        <>
          <ProductGrid>
            {pageData.items.map((product, index) => {
              const category = categoryById.get(product.categoryId);
              return (
                <li key={product.id}>
                  <ProductCard
                    product={product}
                    categoryName={category?.name ?? ""}
                    categorySlug={category?.slug ?? ""}
                    preload={index < 2}
                  />
                </li>
              );
            })}
          </ProductGrid>
          {pageData.hasMore && (
            <div className="flex justify-center pt-2">
              <Button variant="secondary" size="lg" onClick={() => updateParams({ page: String(pageData.page + 1) })}>
                Show more treats
              </Button>
            </div>
          )}
        </>
      )}
    </div>
  );
}

function CategoryChip({ active, onClick, children }: { active: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={cn(
        "inline-flex min-h-11 items-center gap-1 whitespace-nowrap rounded-full border px-4 text-sm font-medium transition-colors",
        active ? "border-forest bg-forest text-ivory" : "border-line-strong bg-surface text-espresso hover:border-forest hover:bg-sage-50",
      )}
    >
      {children}
    </button>
  );
}
