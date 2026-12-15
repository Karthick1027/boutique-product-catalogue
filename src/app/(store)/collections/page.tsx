import type { Metadata } from "next";
import { Suspense } from "react";
import { Container, SectionHeading } from "@/components/layout/section";
import { CATALOG_PAGE_SIZE, CatalogBrowser } from "@/components/products/catalog-browser";
import { ProductCard, ProductGrid } from "@/components/products/product-card";
import { filterProducts, newArrivals } from "@/lib/catalog/filter";
import { getCatalog } from "@/lib/data/catalog";

export const metadata: Metadata = {
  title: "Collections",
  description: "Browse the boutique by category, search for a piece and find sizes, colours and availability.",
  alternates: { canonical: "/collections" },
};

export default function CollectionsPage() {
  const { categories, products } = getCatalog();
  const initialProducts = filterProducts(products, {}).slice(0, CATALOG_PAGE_SIZE);

  return (
    <>
      <section className="border-b border-line bg-cream py-11 sm:py-16">
        <Container>
          <SectionHeading as="h1" title="Collections" description="Explore occasionwear, everyday favourites and accessories." />
        </Container>
      </section>
      <Container className="py-8 sm:py-12">
        <div id="catalogue"><Suspense fallback={
          <ProductGrid>
            {initialProducts.map((product) => (
              <li key={product.slug}>
                <ProductCard product={product} categoryName={categories.find((category) => category.id === product.categoryId)?.name ?? ""} />
              </li>
            ))}
          </ProductGrid>
        }>
          <CatalogBrowser products={products} categories={[...categories, newArrivals]} />
        </Suspense></div>
      </Container>
    </>
  );
}
