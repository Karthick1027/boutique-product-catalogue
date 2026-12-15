import { ArrowRight, ArrowUpRight, MessageCircle, Sparkles } from "lucide-react";
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { Container, SectionHeading } from "@/components/layout/section";
import { ProductCard, ProductGrid } from "@/components/products/product-card";
import { ButtonLink } from "@/components/ui/button";
import { site } from "@/config/site";
import { getCatalog } from "@/lib/data/catalog";
import { formatPrice } from "@/lib/money";

export const metadata: Metadata = { alternates: { canonical: "/" } };

const occasionEdits = [
  { label: "Wedding", category: "lehengas", product: "rose-embroidered-lehenga" },
  { label: "Festive", category: "sarees", product: "plum-zari-silk-saree" },
  { label: "Party", category: "salwar-suits", product: "ivory-threadwork-salwar-suit" },
  { label: "Mehendi", category: "kurtis", product: "sage-garden-kurti" },
  { label: "Everyday", category: "kurtis", product: "ivory-threadwork-salwar-suit" },
  { label: "Accessories", category: "accessories", product: "antique-gold-jhumkas" },
];

const collectionLinks = [
  { label: "Best sellers", href: "/collections?sort=featured" },
  { label: "New arrivals", href: "/collections?category=new-arrivals" },
  { label: "Ethnic sets", href: "/collections?category=salwar-suits" },
  { label: "Premium edit", href: "/collections?category=lehengas" },
];

const services = [
  { icon: Sparkles, title: "Curated with care", description: "Pieces for every occasion" },
  { icon: MessageCircle, title: "Personal styling", description: "Here to help you choose" },
  { icon: ArrowUpRight, title: "Easy enquiries", description: "Ask about fit and availability" },
];

const stylingEdits = [
  { label: "Drape & shine", slug: "plum-zari-silk-saree" },
  { label: "Celebrate in colour", slug: "rose-embroidered-lehenga" },
  { label: "Everyday elegance", slug: "sage-garden-kurti" },
  { label: "Finishing touches", slug: "antique-gold-jhumkas" },
];

export default function HomePage() {
  const { hero, promotion, about } = site;
  const { categories, products } = getCatalog();
  const featured = products.filter((product) => product.isFeatured).slice(0, 4);
  const occasions = occasionEdits.flatMap((occasion) => {
    const category = categories.find((item) => item.slug === occasion.category);
    const product = products.find((item) => item.slug === occasion.product);
    const image = product?.imageUrls[0];
    return category && image ? [{ label: occasion.label, href: "/collections?category=" + category.slug, image }] : [];
  });
  const accessory = products.find((product) => product.slug === "antique-gold-jhumkas" && product.imageUrls[0]);
  const stylingPicks = stylingEdits.flatMap((pick) => {
    const product = products.find((item) => item.slug === pick.slug);
    return product?.imageUrls[0] ? [{ ...pick, product }] : [];
  });
  const titleBreak = hero.title.trim().lastIndexOf(" ");

  return (
    <>
      <section aria-labelledby="home-title" className="border-b border-line bg-cream">
        <div className="mx-auto grid max-w-[100rem] md:grid-cols-[0.85fr_1.15fr]">
          <div className="flex min-w-0 flex-col items-start justify-center px-safe py-9 sm:py-16 md:pr-6 lg:py-20 lg:pl-[max(2rem,calc((min(100vw,100rem)-76rem)/2))]">
            {hero.eyebrow && (
              <p className="eyebrow flex items-center gap-3 text-terracotta-deep">
                <span className="h-px w-7 bg-current" aria-hidden="true" />{hero.eyebrow}
              </p>
            )}
            <h1 id="home-title" className="mt-5 max-w-full text-[clamp(3.25rem,7.2vw,7.25rem)] leading-[0.93] text-forest [overflow-wrap:anywhere]">
              {titleBreak > 0 ? (
                <>
                  {hero.title.trim().slice(0, titleBreak)}{" "}
                  <em className="block font-normal">{hero.title.trim().slice(titleBreak + 1)}</em>
                </>
              ) : hero.title}
            </h1>
            <p className="mt-5 max-w-xs text-base leading-relaxed text-muted sm:mt-7">{hero.description}</p>
            <ButtonLink size="lg" href="/collections" className="mt-7 px-6 sm:mt-8">
              {hero.action}<ArrowRight size={17} aria-hidden="true" />
            </ButtonLink>
          </div>
          <div className="relative aspect-[1.25] md:aspect-auto md:min-h-[29rem] lg:min-h-[36rem]">
            <Image
              src={hero.image}
              alt={hero.imageAlt}
              fill
              preload
              sizes="(min-width: 768px) 58vw, 100vw"
              className="object-cover object-[68%_28%]"
            />
            <span className="pointer-events-none absolute inset-3 border border-white/45 sm:inset-5" aria-hidden="true" />
          </div>
        </div>
      </section>

      <section aria-label="Boutique services" className="border-b border-line bg-surface">
        <Container>
          <ul className="grid grid-cols-3 divide-x divide-line">
            {services.map(({ icon: Icon, title, description }) => (
              <li key={title} className="flex flex-col items-center justify-center gap-1.5 px-1 py-3 text-center sm:flex-row sm:gap-3 sm:px-3 sm:py-5 sm:text-left">
                <Icon className="size-5 shrink-0 text-terracotta-deep" strokeWidth={1.5} aria-hidden="true" />
                <p className="text-xs leading-snug sm:text-sm">
                  <strong className="block font-semibold text-forest">{title}</strong>
                  <span className="hidden text-muted sm:block">{description}</span>
                </p>
              </li>
            ))}
          </ul>
        </Container>
      </section>

      {occasions.length > 0 && (
        <section aria-labelledby="occasion-title" className="py-12 sm:py-17">
          <Container>
            <SectionHeading id="occasion-title" title="Shop by occasion" className="mb-7 justify-center text-center sm:mb-9" />
            <ul className="grid grid-cols-3 gap-x-3 gap-y-6 md:grid-cols-6 md:gap-x-5">
              {occasions.map((occasion) => (
                <li key={occasion.label}>
                  <Link href={occasion.href} className="group mx-auto block max-w-48 text-center">
                    <span className="relative block aspect-[4/4.8] overflow-hidden rounded-t-[50%_41%] bg-cream">
                      <Image src={occasion.image} alt="" fill sizes="(min-width: 768px) 16vw, 32vw" className="object-cover object-top transition-transform duration-500 motion-safe:group-hover:scale-105" />
                    </span>
                    <span className="mt-2.5 flex items-center justify-center gap-1 font-serif text-base text-forest sm:text-xl">
                      {occasion.label}<ArrowUpRight size={14} className="hidden sm:block" aria-hidden="true" />
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </Container>
        </section>
      )}

      {featured.length > 0 && (
        <section aria-labelledby="featured-title" className="border-y border-line bg-surface py-12 sm:py-17">
          <Container>
            <SectionHeading
              id="featured-title"
              title="Curated collections"
              action={<Link href="/collections" className="inline-flex min-h-10 items-center gap-2 text-sm font-semibold text-forest underline decoration-line-strong underline-offset-5 hover:decoration-forest">View all collections <ArrowRight size={16} aria-hidden="true" /></Link>}
            />
            <nav aria-label="Curated collection links" className="mt-5 mb-7">
              <ul className="flex flex-wrap gap-2">
                {collectionLinks.map((item) => (
                  <li key={item.label}>
                    <Link href={item.href} className="inline-flex min-h-10 items-center rounded-full border border-line px-3.5 text-xs font-semibold text-forest transition-colors hover:border-forest hover:bg-cream sm:text-sm">
                      {item.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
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

      <section aria-labelledby="craft-title" className="py-12 sm:py-17">
        <Container>
          <div className="grid overflow-hidden bg-forest text-on-accent md:grid-cols-2">
            <div className="flex flex-col items-start justify-center px-6 py-10 sm:px-11 lg:px-15">
              <p className="eyebrow text-on-accent/80">Our story</p>
              <h2 id="craft-title" className="mt-3 max-w-[13ch] text-4xl leading-tight sm:text-5xl">Craft in every detail</h2>
              <p className="mt-4 max-w-sm text-sm leading-relaxed text-on-accent/85 sm:text-base">
                From woven borders to fine embroidery, discover the artistry behind pieces made for moments worth remembering.
              </p>
              <Link href="/about" className="mt-4 inline-flex min-h-11 items-center gap-3 text-sm font-semibold underline underline-offset-5 focus-visible:outline-on-accent">
                Meet our story<ArrowRight size={16} aria-hidden="true" />
              </Link>
            </div>
            <div className="relative aspect-[1.6] md:aspect-auto md:min-h-84">
              <Image src={about.image} alt={about.imageAlt} fill sizes="(min-width: 768px) 50vw, 100vw" className="object-cover object-[50%_60%]" />
            </div>
          </div>
        </Container>
      </section>

      {accessory && (
        <section aria-labelledby="jewelry-title" className="border-y border-line bg-cream">
          <Container className="grid items-center gap-6 py-8 md:grid-cols-2 md:gap-12 md:py-10 lg:gap-20">
            <Link href={"/products/" + accessory.slug} className="group relative block aspect-[1.65] overflow-hidden bg-surface" aria-label={"Explore " + accessory.name}>
              <Image src={accessory.imageUrls[0]} alt="" fill sizes="(min-width: 768px) 50vw, 100vw" className="object-cover object-[50%_45%] transition-transform duration-700 motion-safe:group-hover:scale-[1.04]" />
            </Link>
            <div className="pb-2 md:py-6">
              <SectionHeading id="jewelry-title" title="Jewelry collection" description="Traditional details bring a little extra grace to every look." />
              <ButtonLink variant="secondary" href="/collections?category=accessories" className="mt-5">
                Explore jewelry<ArrowRight size={16} aria-hidden="true" />
              </ButtonLink>
            </div>
          </Container>
        </section>
      )}

      {stylingPicks.length > 0 && (
        <section aria-labelledby="styling-title" className="py-12 sm:py-16">
          <Container>
            <SectionHeading id="styling-title" title="Style it your way" className="mb-6" />
            <ul className="grid gap-x-6 sm:grid-cols-2 lg:grid-cols-4">
              {stylingPicks.map(({ label, product }) => (
                <li key={product.slug}>
                  <Link href={"/products/" + product.slug} className="group flex h-full items-center gap-3 border-b border-line py-3">
                    <span className="relative size-16 shrink-0 overflow-hidden bg-cream">
                      <Image src={product.imageUrls[0]} alt="" fill sizes="64px" className="object-cover object-top transition-transform duration-500 motion-safe:group-hover:scale-105" />
                    </span>
                    <span className="min-w-0">
                      <span className="block text-xs text-terracotta-deep">{label}</span>
                      <span className="mt-1 block font-serif text-base leading-snug text-forest group-hover:underline">{product.name}</span>
                      <span className="mt-1 block text-xs text-muted">{product.price === undefined ? "Price on enquiry" : formatPrice(product.price)}</span>
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </Container>
        </section>
      )}

      {promotion.title && (
        <section className="border-t border-line bg-cream py-9 sm:py-12">
          <Container>
            <SectionHeading
              title={promotion.title}
              description={promotion.description}
              action={<ButtonLink href={promotion.href} size="lg">{promotion.action}<ArrowRight size={16} aria-hidden="true" /></ButtonLink>}
            />
          </Container>
        </section>
      )}
    </>
  );
}
