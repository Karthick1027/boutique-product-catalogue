"use client";

import { ChevronDown, Search, SearchX, SlidersHorizontal, X } from "lucide-react";
import { usePathname, useSearchParams } from "next/navigation";
import { useId, useState } from "react";
import { Button } from "@/components/ui/button";
import { Drawer } from "@/components/ui/drawer";
import { EmptyState } from "@/components/ui/empty-state";
import { filterProducts, isSortKey, matchesCategory, paginate, sortOptions, type SortKey } from "@/lib/catalog/filter";
import { cn } from "@/lib/cn";
import type { Category, Product } from "@/types";
import { ProductListing } from "./product-card";

export const CATALOG_PAGE_SIZE = 12;

function parsePrice(value: string) {
  const amount = Number(value);
  return value && Number.isFinite(amount) && amount >= 0 ? amount : undefined;
}

export function CatalogBrowser({ products, categories, currency }: {
  products: Product[];
  categories: Category[];
  currency: string;
}) {
  const searchParams = useSearchParams();
  const pathname = usePathname();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const urlQuery = searchParams.get("q") ?? "";
  const [query, setQuery] = useState(urlQuery);
  const [seenQuery, setSeenQuery] = useState(urlQuery);
  if (urlQuery !== seenQuery) {
    setSeenQuery(urlQuery);
    setQuery(urlQuery);
  }

  const activeCategory = categories.find(({ slug }) => slug === searchParams.get("category"));
  const sortParam = searchParams.get("sort");
  const sort: SortKey = isSortKey(sortParam) ? sortParam : "featured";
  const urlMin = searchParams.get("min") ?? "";
  const urlMax = searchParams.get("max") ?? "";
  const [priceRange, setPriceRange] = useState({ min: urlMin, max: urlMax });
  const [seenRange, setSeenRange] = useState({ min: urlMin, max: urlMax });
  if (seenRange.min !== urlMin || seenRange.max !== urlMax) {
    const range = { min: urlMin, max: urlMax };
    setSeenRange(range);
    setPriceRange(range);
  }
  const { min, max } = priceRange;
  const minPrice = parsePrice(min);
  const maxPrice = parsePrice(max);
  const onOffer = searchParams.get("offer") === "1";
  const results = filterProducts(products, { query, categoryId: activeCategory?.id, sort, minPrice, maxPrice, onOffer });
  const page = paginate(results, Number(searchParams.get("page")), CATALOG_PAGE_SIZE);
  const hasFilters = Boolean(query || activeCategory || min || max || onOffer || sort !== "featured");
  const invalidPriceRange = minPrice !== undefined && maxPrice !== undefined && minPrice > maxPrice;

  function updateParams(changes: Record<string, string | null>) {
    const params = new URLSearchParams(window.location.search);
    for (const [key, value] of Object.entries(changes)) {
      if (value === null || value === "") params.delete(key);
      else params.set(key, value);
    }
    const next = params.toString();
    window.history.replaceState(null, "", next ? pathname + "?" + next : pathname);
  }

  function changeQuery(value: string) {
    setQuery(value);
    updateParams({ q: value, page: null });
  }

  function clearFilters() {
    setQuery("");
    setPriceRange({ min: "", max: "" });
    updateParams({ q: null, category: null, min: null, max: null, offer: null, sort: null, page: null });
  }

  function changePrice(bound: "min" | "max", value: string) {
    setPriceRange((range) => ({ ...range, [bound]: value }));
    updateParams({ [bound]: value, page: null });
  }

  const filterProps = {
    categories, products, activeCategory: activeCategory?.slug, currency, min, max, onOffer, updateParams, changePrice, invalidPriceRange,
  };

  return (
    <div className="space-y-6">
      <div className="space-y-5 lg:space-y-6">
        <div className="grid gap-3 md:grid-cols-[minmax(0,1fr)_auto]">
          <div className="relative min-w-0">
            <label htmlFor="catalog-search" className="sr-only">Search products</label>
            <Search className="pointer-events-none absolute left-4 top-1/2 size-5 -translate-y-1/2 text-muted" aria-hidden="true" />
            <input
              id="catalog-search" type="search" value={query} onChange={(event) => changeQuery(event.target.value)}
              placeholder="Search products" enterKeyHint="search" autoComplete="off"
              className="min-h-13 w-full rounded-full border border-line bg-surface pr-12 pl-12 text-base shadow-sm transition-colors placeholder:text-muted hover:border-line-strong [&::-webkit-search-cancel-button]:appearance-none"
            />
            {query && <button type="button" onClick={() => changeQuery("")} className="absolute right-1 top-1/2 grid size-11 -translate-y-1/2 place-items-center rounded-full text-muted transition-colors hover:bg-cream hover:text-forest" aria-label="Clear search"><X size={17} aria-hidden="true" /></button>}
          </div>
          <div className="flex min-w-0 gap-3">
            <button type="button" className="inline-flex min-h-13 shrink-0 items-center gap-2 rounded-full bg-cream px-4 text-sm font-semibold text-forest transition-colors hover:bg-line md:hidden" aria-haspopup="dialog" aria-expanded={drawerOpen} onClick={() => setDrawerOpen(true)}>
              <SlidersHorizontal size={16} aria-hidden="true" /> Filters
            </button>
            <label className="relative flex min-w-0 flex-1 items-center rounded-full border border-line bg-surface shadow-sm transition-colors hover:border-line-strong">
              <span className="sr-only md:not-sr-only md:ml-4 md:shrink-0 md:text-sm md:text-muted">Sort by</span>
              <select value={sort} onChange={(event) => updateParams({ sort: event.target.value === "featured" ? null : event.target.value, page: null })} className="min-h-[3.125rem] min-w-0 flex-1 appearance-none rounded-full bg-transparent py-2 pr-9 pl-4 text-base font-medium md:w-49 md:text-sm">
                {sortOptions.map(({ value, label }) => <option key={value} value={value}>{label}</option>)}
              </select>
              <ChevronDown size={16} aria-hidden="true" className="pointer-events-none absolute right-4 text-muted" />
            </label>
          </div>
        </div>
        <div className="hidden md:block"><CatalogFilters {...filterProps} /></div>
      </div>

      <Drawer title="Filters" closeLabel="Close filters" open={drawerOpen} onClose={() => setDrawerOpen(false)}>
        <div className="space-y-6 p-5">
          <CatalogFilters {...filterProps} />
          {hasFilters && <Button variant="secondary" className="w-full rounded-full!" onClick={clearFilters}>Clear filters</Button>}
          <Button className="w-full rounded-full!" onClick={() => setDrawerOpen(false)}>Show results ({page.total})</Button>
        </div>
      </Drawer>

      <div className="flex flex-wrap items-center justify-between gap-x-3 border-y border-line py-1">
        <p className="py-2.5 text-sm text-muted [overflow-wrap:anywhere]" aria-live="polite">
          {page.total === 0 ? "No products found" : `Showing ${page.items.length} of ${page.total} ${page.total === 1 ? "product" : "products"}`}
          {activeCategory && ` in ${activeCategory.name}`}
          {query.trim() && ` matching “${query.trim()}”`}
        </p>
        {hasFilters && <button type="button" onClick={clearFilters} className="min-h-11 text-sm font-semibold text-forest underline underline-offset-4">Clear filters</button>}
      </div>

      {page.total === 0 ? (
        <EmptyState icon={<SearchX className="size-6" aria-hidden="true" />} title={products.length ? "No pieces match your search" : "The catalogue is being prepared"}>
          {products.length ? "Try another search or adjust your filters." : "New pieces will appear here soon."}
        </EmptyState>
      ) : (
        <ProductListing products={page.items} categories={categories} />
      )}

      {page.hasMore && <div className="flex justify-center"><Button variant="secondary" size="lg" className="rounded-full!" onClick={() => updateParams({ page: String(page.page + 1) })}>Show more pieces</Button></div>}
    </div>
  );
}

function CatalogFilters({ categories, products, activeCategory, currency, min, max, onOffer, updateParams, changePrice, invalidPriceRange }: {
  categories: Category[];
  products: Product[];
  activeCategory?: string;
  currency: string;
  min: string;
  max: string;
  onOffer: boolean;
  updateParams: (changes: Record<string, string | null>) => void;
  changePrice: (bound: "min" | "max", value: string) => void;
  invalidPriceRange: boolean;
}) {
  const priceError = useId();
  const priceLabel = useId();
  const priceField = "inline-flex min-h-11 min-w-0 items-center gap-2 rounded-full border border-line bg-surface px-3 text-sm text-muted transition-colors focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-forest hover:border-line-strong";
  const priceInput = "min-w-0 w-15 bg-transparent py-2 text-base font-medium text-espresso focus-visible:outline-none md:text-sm [&::-webkit-inner-spin-button]:appearance-none";
  return (
    <div className="space-y-4">
      <div role="group" aria-label="Filter by category" className="flex flex-wrap gap-2">
        <CategoryChip label="All" count={products.length} active={!activeCategory} onClick={() => updateParams({ category: null, page: null })} />
        {categories.map(({ id, slug, name }) => (
          <CategoryChip key={id} label={name} count={products.filter((product) => matchesCategory(product, id)).length} active={activeCategory === slug} onClick={() => updateParams({ category: slug, page: null })} />
        ))}
      </div>
      <div role="group" aria-labelledby={priceLabel} className="min-w-0">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
          <p id={priceLabel} className="basis-full text-sm font-semibold md:basis-auto">Price range <span className="font-normal text-muted">({currency})</span></p>
          <div className="grid w-full grid-cols-2 gap-2 md:w-auto">
            <label className={priceField}>
              Min
              <input aria-label="Minimum price" aria-invalid={invalidPriceRange || undefined} aria-describedby={invalidPriceRange ? priceError : undefined} type="number" inputMode="decimal" min="0" step="any" value={min} placeholder="0" onChange={(event) => changePrice("min", event.target.value)} className={priceInput} />
            </label>
            <label className={priceField}>
              Max
              <input aria-label="Maximum price" aria-invalid={invalidPriceRange || undefined} aria-describedby={invalidPriceRange ? priceError : undefined} type="number" inputMode="decimal" min="0" step="any" value={max} placeholder="Any" onChange={(event) => changePrice("max", event.target.value)} className={priceInput} />
            </label>
          </div>
          <label className={cn("inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-full px-3 text-sm font-medium transition-colors", onOffer ? "bg-cream text-forest" : "hover:bg-cream/70")}>
            <input type="checkbox" checked={onOffer} onChange={(event) => updateParams({ offer: event.target.checked ? "1" : null, page: null })} className="size-4 accent-forest" />
            On offer
          </label>
        </div>
        {invalidPriceRange && <p id={priceError} className="mt-2 text-sm text-forest">Minimum price must be less than or equal to maximum price.</p>}
      </div>
    </div>
  );
}

function CategoryChip({ label, count, active, onClick }: { label: string; count: number; active: boolean; onClick: () => void }) {
  return (
    <button type="button" onClick={onClick} aria-pressed={active} className={cn(
      "inline-flex min-h-11 items-center gap-1.5 rounded-full px-3.5 text-sm font-medium transition-colors sm:px-4",
      active ? "bg-forest text-on-accent" : "bg-cream/65 text-espresso hover:bg-cream hover:text-forest",
    )}>
      {label} <span className={active ? "text-on-accent/85" : "text-muted"}>({count})</span>
    </button>
  );
}
