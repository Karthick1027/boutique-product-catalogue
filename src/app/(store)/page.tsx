import { ArrowDownRight, ArrowRight } from "lucide-react";
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { Container, SectionHeading } from "@/components/layout/section";
import { ProductCard, ProductGrid } from "@/components/products/product-card";
import { ButtonLink } from "@/components/ui/button";
import { site } from "@/config/site";
import { newArrivals } from "@/lib/catalog/filter";
import { getCatalog } from "@/lib/data/catalog";

export const metadata: Metadata = { alternates: { canonical: "/" } };

export default function HomePage() {
  const { hero, promotion } = site;
  const { categories, products } = getCatalog();
  const featured = products.filter((product) => product.isFeatured).slice(0, 4);

  return (
    <>
      <section aria-labelledby="home-title" className="bg-cream">
        <div className="mx-auto grid max-w-[100rem] lg:grid-cols-[0.9fr_1.1fr]">
          <div className="flex flex-col items-start justify-center px-safe py-13 sm:py-18 lg:min-h-[35rem] lg:pr-10 lg:pl-[max(2rem,calc((100vw-76rem)/2))]">
            <p className="flex items-center gap-3 text-xs font-semibold tracking-[0.24em] text-terracotta-deep uppercase">
              <span className="h-px w-7 bg-current" aria-hidden="true" />{hero.eyebrow}
            </p>
            <h1 id="home-title" className="mt-5 max-w-[10ch] text-[clamp(3.25rem,6.4vw,6.9rem)] leading-[0.97] text-forest">{hero.title}</h1>
            <p className="mt-5 max-w-sm text-base leading-relaxed text-muted sm:mt-6 sm:text-lg">{hero.description}</p>
            <ButtonLink size="lg" href="/collections" className="mt-7 sm:mt-8">
              {hero.action} <ArrowRight size={18} aria-hidden="true" />
            </ButtonLink>
          </div>
          <div className="relative aspect-[7/5] lg:aspect-auto">
            <Image src={hero.image} alt={hero.imageAlt} fill preload sizes="(min-width: 1024px) 55vw, 100vw" className="object-cover object-[62%_42%]" />
          </div>
        </div>
      </section>

      <section className="border-b border-line bg-surface" aria-label="Browse by category">
        <Container className="flex flex-wrap justify-center gap-x-5 gap-y-1 py-3 sm:gap-x-8">
          {[...categories, newArrivals].map((category) => (
            <Link key={category.id} href={"/collections?category=" + category.slug} className="inline-flex min-h-11 items-center gap-1.5 text-sm hover:text-forest hover:underline underline-offset-4">
              {category.name}<ArrowDownRight size={13} aria-hidden="true" className="text-terracotta-deep" />
            </Link>
          ))}
        </Container>
      </section>

      {featured.length > 0 && (
        <section className="py-12 sm:py-17" aria-labelledby="featured-title">
          <Container>
            <SectionHeading id="featured-title" title="The boutique edit" className="mb-7 sm:mb-9" action={
              <Link href="/collections" className="inline-flex min-h-11 items-center gap-2 text-sm text-forest underline underline-offset-5">
                View all pieces <ArrowRight size={16} aria-hidden="true" />
              </Link>
            } />
            <ProductGrid>
              {featured.map((product) => (
                <li key={product.slug}>
                  <ProductCard product={product} categoryName={categories.find((category) => category.id === product.categoryId)?.name ?? ""} />
                </li>
              ))}
            </ProductGrid>
          </Container>
        </section>
      )}

      {promotion.title && (
        <section className="bg-forest py-12 text-on-accent sm:py-16">
          <Container className="flex flex-col gap-6 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="text-3xl sm:text-4xl">{promotion.title}</h2>
              <p className="mt-3 max-w-lg text-sm leading-relaxed">{promotion.description}</p>
            </div>
            <ButtonLink variant="secondary" href={promotion.href} className="self-start focus-visible:outline-on-accent sm:self-auto">{promotion.action}<ArrowRight size={17} aria-hidden="true" /></ButtonLink>
          </Container>
        </section>
      )}
    </>
  );
}
