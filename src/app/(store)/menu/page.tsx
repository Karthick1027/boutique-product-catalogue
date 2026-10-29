import type { Metadata } from "next";
import { Suspense } from "react";
import { Container, SectionHeading } from "@/components/layout/section";
import { CATALOG_PAGE_SIZE, CatalogBrowser } from "@/components/products/catalog-browser";
import { ProductCard, ProductGrid } from "@/components/products/product-card";
import { filterProducts } from "@/lib/catalog/filter";
import { getCatalog } from "@/lib/data/catalog";
import type { Catalog } from "@/types";

export const metadata: Metadata = {
  title: "Menu",
  description: "Browse cakes, cupcakes, cookies, breads, desserts and gift hampers. Choose your options and order on WhatsApp.",
  alternates: { canonical: "/menu" },
};

export default async function MenuPage() {
  const catalog = await getCatalog();
  return (
    <Container className="py-10 sm:py-14">
      <SectionHeading
        as="h1"
        eyebrow="The menu"
        title="Freshly baked, made to order"
        description="Search by name, filter by category and tap any treat to choose sizes and add-ons."
        className="mb-8"
      />
      <Suspense fallback={<StaticCatalog catalog={catalog} />}>
        <CatalogBrowser products={catalog.products} categories={catalog.categories} />
      </Suspense>
    </Container>
  );
}

/** Server-rendered first page, shown before the interactive browser loads (and to crawlers). */
function StaticCatalog({ catalog }: { catalog: Catalog }) {
  const categoryById = new Map(catalog.categories.map((category) => [category.id, category]));
  const products = filterProducts(catalog.products, { sort: "featured" }).slice(0, CATALOG_PAGE_SIZE);
  return (
    <div className="space-y-6">
      <div className="h-12 rounded-full border border-line-strong bg-surface" aria-hidden="true" />
      <p className="text-sm text-muted">{catalog.products.length} products</p>
      <ProductGrid>
        {products.map((product) => {
          const category = categoryById.get(product.categoryId);
          return (
            <li key={product.id}>
              <ProductCard product={product} categoryName={category?.name ?? ""} categorySlug={category?.slug ?? ""} />
            </li>
          );
        })}
      </ProductGrid>
    </div>
  );
}
