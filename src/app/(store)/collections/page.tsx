import type { Metadata } from "next";
import Image from "next/image";
import { Suspense } from "react";
import { Container, SectionHeading } from "@/components/layout/section";
import { CATALOG_PAGE_SIZE, CatalogBrowser } from "@/components/products/catalog-browser";
import { ProductCard, ProductGrid } from "@/components/products/product-card";
import { site } from "@/config/site";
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
      <section className="border-b border-line bg-cream">
        <Container className="grid sm:grid-cols-[1.25fr_0.75fr] sm:items-stretch lg:grid-cols-[1.4fr_0.6fr]">
          <SectionHeading as="h1" title="Collections" description="Explore occasionwear, everyday favourites and accessories." className="py-10 sm:items-center sm:py-14 lg:py-17" />
          <div className="relative hidden min-h-full overflow-hidden sm:block">
            <Image src={site.about.image} alt="" fill sizes="40vw" className="object-cover object-[50%_65%]" />
          </div>
        </Container>
      </section>
      <Container className="py-7 sm:py-10">
        <div id="catalogue" className="scroll-mt-6"><Suspense fallback={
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
