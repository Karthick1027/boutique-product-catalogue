import { ArrowRight, ArrowUpRight, Camera } from "lucide-react";
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { Container, SectionHeading } from "@/components/layout/section";
import { ProductListing } from "@/components/products/product-card";
import { site } from "@/config/site";
import { filterProducts } from "@/lib/catalog/filter";
import { getCatalog } from "@/lib/data/catalog";
import type { Category, Product } from "@/types";

export const metadata: Metadata = { alternates: { canonical: "/" } };

export default function HomePage() {
  const { hero, promotion, about, gallery, instagram } = site;
  const { categories, products } = getCatalog();
  const newArrivals = filterProducts(products.filter(({ isNew }) => isNew), { sort: "newest" }).slice(0, 4);
  const bestSellers = products.filter(({ isFeatured }) => isFeatured).slice(0, 4);
  const accent = hero.titleAccent && hero.title.endsWith(hero.titleAccent) ? hero.titleAccent : "";

  return (
    <>
      <section className="editorial-hero" aria-labelledby="home-title">
        <picture>
          {hero.mobileImage && <source media="(max-width: 767px)" srcSet={hero.mobileImage} />}
          <Image src={hero.image} alt={hero.imageAlt} fill loading="eager" fetchPriority="high" sizes="100vw" className="editorial-hero-image" />
        </picture>
        <div className="editorial-hero-shade" aria-hidden="true" />
        <Container className="editorial-hero-content">
          <p className="eyebrow flex items-center gap-3"><span className="h-px w-6 bg-current" aria-hidden="true" />{hero.eyebrow}</p>
          <h1 id="home-title">
            {accent ? <>{hero.title.slice(0, -accent.length).trimEnd()} <em>{accent}</em></> : hero.title}
          </h1>
          <p className="hero-description">{hero.description}</p>
          <div className="hero-actions">
            <Link href="/collections" className="hero-button hero-button-primary">{hero.action}<ArrowRight size={15} aria-hidden="true" /></Link>
            <Link href="/collections?category=new-arrivals" className="hero-button">New Arrivals<ArrowUpRight size={14} aria-hidden="true" /></Link>
          </div>
        </Container>
      </section>

      <section className="border-b border-line py-10 sm:py-14 lg:py-16" aria-labelledby="categories-title">
        <Container>
          <SectionHeading id="categories-title" title="Shop by Category" eyebrow="The Collections" className="mb-8 justify-center text-center sm:mb-11" />
          <ul className="grid grid-cols-2 gap-x-4 gap-y-5 sm:grid-cols-3 sm:gap-x-6 lg:grid-cols-6">
            {categories.map((category) => {
              const sample = products.find((product) => product.categoryId === category.id && product.imageUrls[0]);
              const crop = category.id === "accessories" || category.id === "blouses" ? "object-[50%_34%]" : "object-top";
              return (
                <li key={category.id}>
                  <Link href={"/collections?category=" + category.slug} className="group flex h-full flex-col items-center rounded-lg text-center text-forest">
                    <span className="block w-full max-w-38 rounded-full border border-line p-1 transition-colors group-hover:border-forest group-focus-visible:border-forest">
                      <span className="relative block aspect-square overflow-hidden rounded-full bg-cream">
                        {sample && (
                          <Image src={sample.imageUrls[0]} alt="" fill sizes="(min-width: 640px) 142px, min(44vw, 142px)" className={"object-cover " + crop} />
                        )}
                      </span>
                    </span>
                    <span className="mt-2 inline-flex min-h-11 items-center justify-center gap-1.5 px-1 text-sm font-semibold underline-offset-4 group-hover:underline sm:text-base">
                      {category.name}<ArrowUpRight size={14} className="shrink-0" aria-hidden="true" />
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </Container>
      </section>

      <ProductEdit id="new-arrivals" title="New Arrivals" eyebrow="Just In" href="/collections?category=new-arrivals" products={newArrivals} categories={categories} />

      {promotion.title && (
        <section aria-labelledby="promotion-title" className="bg-forest text-on-accent">
          <div className="mx-auto grid max-w-[100rem] md:grid-cols-2">
            <div className="relative aspect-[1.55] md:aspect-auto md:min-h-100">
              <Image src={promotion.image} alt={promotion.imageAlt} fill sizes="(min-width: 768px) 50vw, 100vw" className="object-cover object-[58%_35%]" />
            </div>
            <div className="flex flex-col items-start justify-center px-safe py-10 sm:px-12 lg:px-20 lg:py-16">
              <p className="eyebrow text-on-accent/85">{promotion.eyebrow}</p>
              <h2 id="promotion-title" className="mt-3 max-w-[13ch] text-4xl leading-[1.04] sm:text-5xl lg:text-6xl">{promotion.title}</h2>
              <p className="mt-4 max-w-sm text-sm leading-relaxed text-on-accent/85 sm:text-base">{promotion.description}</p>
              <Link href={promotion.href} className="hero-button hero-button-primary mt-6">{promotion.action}<ArrowRight size={16} aria-hidden="true" /></Link>
              <div className="mt-4 flex flex-wrap gap-x-5">
                {promotion.links.map(({ label, href }) => <Link key={href} href={href} className="inline-flex min-h-11 items-center text-sm underline underline-offset-4 focus-visible:outline-on-accent">{label}</Link>)}
              </div>
            </div>
          </div>
        </section>
      )}

      <ProductEdit id="best-sellers" title="Best Sellers" eyebrow="Boutique Favourites" href="/collections?sort=featured" products={bestSellers} categories={categories} />

      <section className="border-y border-line bg-cream py-10 sm:py-16" aria-labelledby="story-title">
        <Container className="grid items-center gap-8 md:grid-cols-2 lg:gap-20">
          <div>
            <SectionHeading id="story-title" title={about.title} eyebrow="Our Story" />
            <p className="mt-5 max-w-lg leading-relaxed text-muted">{about.paragraphs[0]}</p>
            <Link href="/about" className="editorial-link mt-4">About the Boutique <ArrowRight size={16} aria-hidden="true" /></Link>
          </div>
          <div className="relative aspect-[1.35] overflow-hidden">
            <Image src={about.image} alt={about.imageAlt} fill sizes="(min-width: 768px) 50vw, 100vw" className="object-cover object-center" />
          </div>
        </Container>
      </section>

      {gallery.length > 0 && (
        <section aria-labelledby="gallery-title" className="py-12 sm:py-16">
          <Container>
            <SectionHeading id="gallery-title" title="From the Style Journal" eyebrow="Instagram Gallery" className="mb-7" action={instagram ? <a href={instagram} className="editorial-link"><Camera size={17} aria-hidden="true" />Follow on Instagram</a> : undefined} />
            <ul className="grid grid-cols-2 gap-3 sm:grid-cols-4 sm:gap-5">
              {gallery.map(({ image, alt, href }) => (
                <li key={image}>
                  <Link href={href} className="group relative block aspect-square overflow-hidden bg-cream">
                    <Image src={image} alt={alt} fill sizes="(min-width: 640px) 25vw, 50vw" className="object-cover transition-transform duration-700 motion-safe:group-hover:scale-105" />
                  </Link>
                </li>
              ))}
            </ul>
          </Container>
        </section>
      )}
    </>
  );
}

function ProductEdit({ id, title, eyebrow, href, products, categories }: {
  id: string;
  title: string;
  eyebrow: string;
  href: string;
  products: Product[];
  categories: Category[];
}) {
  if (products.length === 0) return null;

  return (
    <section aria-labelledby={id} className="py-12 sm:py-16 lg:py-20">
      <Container>
        <SectionHeading id={id} title={title} eyebrow={eyebrow} className="mb-6 sm:mb-8" action={<Link href={href} className="editorial-link">View Collection <ArrowRight size={16} aria-hidden="true" /></Link>} />
        <ProductListing products={products} categories={categories} />
      </Container>
    </section>
  );
}
