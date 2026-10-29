import { PackageSearch, Plus, Search } from "lucide-react";
import type { Metadata } from "next";
import { Suspense } from "react";
import { AdminLoading, AdminPageHeader } from "@/components/admin/admin-page";
import { ProductList } from "@/components/admin/product-list";
import { Alert } from "@/components/ui/alert";
import { Button, ButtonLink } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { Select } from "@/components/ui/field";
import { matchesQuery } from "@/lib/catalog/filter";
import { getAdminCategories, getAdminProducts } from "@/lib/data/admin";
import type { Product } from "@/types";

export const metadata: Metadata = { title: "Products" };

const statusFilters = {
  all: { label: "All products", test: () => true },
  available: { label: "Available", test: (p: Product) => p.isPublished && p.availability === "available" },
  unavailable: { label: "Unavailable", test: (p: Product) => p.availability === "unavailable" },
  draft: { label: "Drafts", test: (p: Product) => !p.isPublished },
  featured: { label: "Featured", test: (p: Product) => p.isFeatured },
} as const;

type StatusKey = keyof typeof statusFilters;

export default function AdminProductsPage({ searchParams }: PageProps<"/admin/products">) {
  return (
    <>
      <AdminPageHeader
        title="Products"
        description="Create, edit and manage everything on your menu."
        actions={
          <ButtonLink href="/admin/products/new" icon={<Plus className="size-4.5" aria-hidden="true" />}>
            Add product
          </ButtonLink>
        }
      />
      <Suspense fallback={<AdminLoading label="Loading products…" />}>
        <ProductsContent searchParams={searchParams} />
      </Suspense>
    </>
  );
}

async function ProductsContent({ searchParams }: Pick<PageProps<"/admin/products">, "searchParams">) {
  const params = await searchParams;
  const q = typeof params.q === "string" ? params.q : "";
  const categoryId = typeof params.category === "string" ? params.category : "";
  const status: StatusKey = typeof params.status === "string" && params.status in statusFilters ? (params.status as StatusKey) : "all";

  const [{ products, invalid }, categories] = await Promise.all([getAdminProducts(), getAdminCategories()]);
  const filtered = products.filter(
    (product) => (!categoryId || product.categoryId === categoryId) && statusFilters[status].test(product) && matchesQuery(product, q),
  );

  return (
    <div className="space-y-5">
      {invalid.length > 0 && (
        <Alert tone="warning" title="Some products couldn't be read">
          {invalid.length} product {invalid.length === 1 ? "record has" : "records have"} invalid data and {invalid.length === 1 ? "is" : "are"} hidden
          from the storefront. IDs: {invalid.join(", ")}.
        </Alert>
      )}
      <form role="search" className="grid gap-3 rounded-2xl border border-line bg-surface p-4 shadow-soft sm:grid-cols-2 xl:grid-cols-[1fr_14rem_12rem_auto]">
        <div className="relative sm:col-span-2 xl:col-span-1">
          <label htmlFor="admin-product-search" className="sr-only">
            Search products
          </label>
          <Search className="pointer-events-none absolute left-4 top-1/2 size-4.5 -translate-y-1/2 text-muted" aria-hidden="true" />
          <input
            id="admin-product-search"
            name="q"
            type="search"
            defaultValue={q}
            placeholder="Search by name"
            className="min-h-12 w-full rounded-xl border border-line-strong bg-surface pl-11 pr-4 text-base focus-visible:border-forest"
          />
        </div>
        <div>
          <label htmlFor="admin-product-category" className="sr-only">
            Category
          </label>
          <Select id="admin-product-category" name="category" defaultValue={categoryId}>
            <option value="">All categories</option>
            {categories.map((category) => (
              <option key={category.id} value={category.id}>
                {category.name}
              </option>
            ))}
          </Select>
        </div>
        <div>
          <label htmlFor="admin-product-status" className="sr-only">
            Status
          </label>
          <Select id="admin-product-status" name="status" defaultValue={status}>
            {Object.entries(statusFilters).map(([value, { label }]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </Select>
        </div>
        <Button type="submit" variant="secondary" className="min-h-12 sm:col-span-2 xl:col-span-1">
          Apply filters
        </Button>
      </form>

      <p className="text-sm text-muted" role="status">
        {filtered.length} of {products.length} products
      </p>

      {products.length === 0 ? (
        <EmptyState
          icon={<PackageSearch className="size-6" aria-hidden="true" />}
          title="No products yet"
          action={<ButtonLink href="/admin/products/new">Add your first product</ButtonLink>}
        >
          {categories.length === 0 ? "Start by creating a category, then add products to it." : "Add your first product to start your menu."}
        </EmptyState>
      ) : filtered.length === 0 ? (
        <EmptyState icon={<PackageSearch className="size-6" aria-hidden="true" />} title="No products match these filters" action={<ButtonLink href="/admin/products" variant="secondary">Clear filters</ButtonLink>} />
      ) : (
        <ProductList products={filtered} categories={categories} />
      )}
    </div>
  );
}
