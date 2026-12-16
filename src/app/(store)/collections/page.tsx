import type { Metadata } from "next";
import Image from "next/image";
import { Suspense } from "react";
import { Container, SectionHeading } from "@/components/layout/section";
import { CatalogBrowser } from "@/components/products/catalog-browser";
import { ProductGrid } from "@/components/products/product-card";
import { site } from "@/config/site";
import { newArrivals } from "@/lib/catalog/filter";
import { getCatalog } from "@/lib/data/catalog";

export const metadata: Metadata = {
  title: "Collections",
  description: "Browse the boutique by category, search for a piece and find sizes, colours and availability.",
  alternates: { canonical: "/collections" },
};

export default function CollectionsPage() {
  const { categories, products } = getCatalog();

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
        <div id="catalogue" className="scroll-mt-30 lg:scroll-mt-36">
          <Suspense fallback={<CatalogueSkeleton />}>
            <CatalogBrowser products={products} categories={[...categories, newArrivals]} currency={site.currency} />
          </Suspense>
        </div>
      </Container>
    </>
  );
}

function CatalogueSkeleton() {
  return (
    <div role="status" className="space-y-6 motion-safe:animate-pulse">
      <span className="sr-only">Loading catalogue</span>
      <div className="grid gap-3 md:grid-cols-[minmax(0,1fr)_15rem]" aria-hidden="true">
        <div className="h-13 rounded-full bg-cream" />
        <div className="h-13 rounded-full bg-cream" />
      </div>
      <ProductGrid>
        {[0, 1, 2, 3].map((index) => <li key={index} className="aspect-[4/5] bg-cream" aria-hidden="true" />)}
      </ProductGrid>
    </div>
  );
}
