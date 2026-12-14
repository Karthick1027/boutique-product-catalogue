import { ArrowRight, Bike, ChevronDown, MessageCircle, Quote, Store } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { Container, SectionHeading } from "@/components/layout/section";
import { CategoryCard } from "@/components/products/category-card";
import { ProductCard, ProductGrid } from "@/components/products/product-card";
import { ProductImage } from "@/components/products/product-image";
import { BakeryArt } from "@/components/ui/bakery-art";
import { ButtonLink, buttonClasses } from "@/components/ui/button";
import { site } from "@/config/site";
import { activeBakery } from "@/content/bakeries";
import { cn } from "@/lib/cn";
import { getCatalog, getSettings } from "@/lib/data/catalog";
import { formatLeadTime } from "@/lib/dates";
import { formatPrice } from "@/lib/money";
import { formatPhoneForDisplay } from "@/lib/phone";
import { isOrderable } from "@/lib/pricing";
import { buildGeneralMessage, buildWhatsAppUrl } from "@/lib/whatsapp/message";
import type { Catalog, Product } from "@/types";

const { customCakeImage, heroImage } = activeBakery;
const { customCakeBanner, faqs, hero, orderingSteps } = activeBakery.home;
const sectionSpacing = "py-5 sm:py-6 lg:py-8";

export default async function HomePage() {
  const [catalog, settings] = await Promise.all([getCatalog(), getSettings()]);
  const whatsappUrl = buildWhatsAppUrl(settings.whatsappNumber, buildGeneralMessage(settings.bakeryName));

  const featured = catalog.products.filter((product) => product.isFeatured).slice(0, 4);
  const bestsellers = catalog.products.filter((product) => product.isBestseller && isOrderable(product)).slice(0, 4);
  const seasonal = catalog.products.filter((product) => product.isSeasonal).slice(0, 4);
  const countByCategory = new Map<string, number>();
  for (const product of catalog.products) countByCategory.set(product.categoryId, (countByCategory.get(product.categoryId) ?? 0) + 1);

  const deliveryFeeText =
    settings.deliveryFee.mode === "flat"
      ? `Delivery fee: ${formatPrice(settings.deliveryFee.feePaise)}.`
      : settings.deliveryFee.mode === "flat_free_above"
        ? `Delivery fee: ${formatPrice(settings.deliveryFee.feePaise)}, free on orders above ${formatPrice(settings.deliveryFee.freeAbovePaise)}.`
        : "";

  const businessJsonLd =
    site.isProduction && settings.pickupAddress && settings.whatsappNumber
      ? {
          "@context": "https://schema.org",
          "@type": "Bakery",
          name: settings.bakeryName,
          url: site.url,
          telephone: settings.whatsappNumber,
          address: settings.pickupAddress,
          ...(settings.contactEmail ? { email: settings.contactEmail } : {}),
        }
      : null;

  return (
    <>
      {businessJsonLd && (
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(businessJsonLd).replace(/</g, "\\u003c") }} />
      )}

      {/* Hero */}
      <section aria-labelledby="hero-title" className="relative overflow-hidden">
        <div className="pointer-events-none absolute -right-40 -top-40 size-[32rem] rounded-full bg-sage-100/60 blur-3xl" aria-hidden="true" />
        <Container className="relative grid items-center gap-6 pt-7 pb-4 sm:pt-9 sm:pb-5 md:grid-cols-[1.05fr_1fr] md:gap-8 lg:gap-12 lg:pt-12 lg:pb-6">
          <div className="max-w-xl">
            <p className="mb-4 inline-flex items-center gap-2 rounded-full border border-sage-200 bg-surface/70 px-3.5 py-1.5 text-sm font-medium text-sage-deep">
              <span className="size-1.5 rounded-full bg-terracotta" aria-hidden="true" />
              {hero.eyebrow}
            </p>
            <h1 id="hero-title" className="text-[2.6rem] leading-[1.05] font-semibold text-espresso min-[400px]:text-5xl lg:text-[4.25rem]">
              {hero.headline}
            </h1>
            <p className="mt-4 text-lg leading-relaxed text-muted">{hero.body}</p>
            <div className="mt-6 flex flex-col gap-3 min-[420px]:flex-row">
              <ButtonLink href="/menu" size="lg" icon={<ArrowRight className="order-last size-5" aria-hidden="true" />}>
                {hero.primaryCta}
              </ButtonLink>
              {whatsappUrl ? (
                <a href={whatsappUrl} target="_blank" rel="noopener noreferrer" className={buttonClasses("secondary", "lg")}>
                  <MessageCircle className="size-5 text-terracotta-deep" aria-hidden="true" />
                  {hero.secondaryCta}
                </a>
              ) : (
                <ButtonLink href="/#how-it-works" variant="secondary" size="lg">
                  How ordering works
                </ButtonLink>
              )}
            </div>
            <p className="mt-4 text-sm text-muted">
              Freshly made to order · {formatLeadTime(settings.minLeadTimeHours)} notice ·{" "}
              {[settings.pickupEnabled && "pickup", settings.deliveryEnabled && "delivery"].filter(Boolean).join(" & ") || "ordering by WhatsApp"}
            </p>
          </div>
          <div className="relative mx-auto w-full max-w-md md:max-w-none md:self-end">
            <div className="relative aspect-[4/5] overflow-hidden rounded-t-[12rem] rounded-b-3xl bg-gradient-to-b from-sage-100 to-cream shadow-lift sm:aspect-[5/6]">
              {heroImage.src ? (
                <Image
                  src={heroImage.src}
                  alt={heroImage.alt}
                  fill
                  preload
                  quality={85}
                  sizes="(min-width: 768px) 45vw, 90vw"
                  className="object-cover"
                  style={{ objectPosition: heroImage.position }}
                />
              ) : (
                <div className="absolute inset-0 flex items-end justify-center px-[10%] pb-[12%]">
                  <BakeryArt kind="cake" className="w-full" />
                </div>
              )}
            </div>
            <div className="absolute -bottom-4 -left-2 hidden rounded-2xl border border-line bg-surface px-4 py-3 shadow-soft min-[420px]:block sm:-left-6">
              <p className="font-serif text-lg font-semibold text-forest">Made in small batches</p>
              <p className="text-sm text-muted">Every order is baked fresh.</p>
            </div>
          </div>
        </Container>
      </section>

      {featured.length > 0 && (
        <ProductSection
          id="featured"
          eyebrow="Featured"
          title="Cakes worth celebrating"
          products={featured}
          catalog={catalog}
          action={
            <Link href="/menu" className="inline-flex min-h-11 items-center gap-1.5 font-semibold text-forest underline-offset-4 hover:underline">
              View the full menu <ArrowRight className="size-4" aria-hidden="true" />
            </Link>
          }
        />
      )}

      {catalog.categories.length > 0 && (
        <section aria-labelledby="categories-title" className={cn("bg-cream/50", sectionSpacing)}>
          <Container>
            <SectionHeading id="categories-title" eyebrow="Browse" title="Shop by category" />
            <ul role="list" className="mt-5 grid grid-cols-1 gap-3 min-[480px]:grid-cols-2 sm:mt-6 sm:gap-4 lg:grid-cols-3">
              {catalog.categories.map((category) => (
                <li key={category.id}>
                  <CategoryCard category={category} count={countByCategory.get(category.id) ?? 0} />
                </li>
              ))}
            </ul>
          </Container>
        </section>
      )}

      {bestsellers.length > 0 && <ProductSection id="bestsellers" eyebrow="Customer favourites" title="Bestsellers" products={bestsellers} catalog={catalog} />}
      {seasonal.length > 0 && (
        <ProductSection id="seasonal" eyebrow="Limited time" title="Seasonal specials" products={seasonal} catalog={catalog} tinted />
      )}

      {/* Custom cake banner */}
      <section aria-labelledby="custom-title" className={sectionSpacing}>
        <Container>
          <div className="relative grid items-center gap-6 overflow-hidden rounded-3xl bg-forest px-6 py-7 text-ivory sm:px-8 md:grid-cols-[1.4fr_1fr] lg:px-12 lg:py-9">
            <div className="relative z-10">
              <p className="text-sm font-semibold uppercase tracking-[0.16em] text-sage-200">{customCakeBanner.eyebrow}</p>
              <h2 id="custom-title" className="mt-2 text-3xl font-semibold sm:text-4xl">
                {customCakeBanner.heading}
              </h2>
              <p className="mt-4 max-w-xl text-lg leading-relaxed text-ivory/85">{customCakeBanner.body}</p>
              <ButtonLink href="/custom-cake" variant="accent" size="lg" className="mt-7" icon={<ArrowRight className="order-last size-5" aria-hidden="true" />}>
                {customCakeBanner.cta}
              </ButtonLink>
            </div>
            <ProductImage
              src={customCakeImage}
              alt=""
              categoryHint="custom-cakes"
              sizes="(min-width: 768px) 320px, 70vw"
              className="mx-auto aspect-[4/3] w-full max-w-xs rounded-2xl"
            />
          </div>
        </Container>
      </section>

      {/* How ordering works */}
      <section id="how-it-works" aria-labelledby="how-title" className={cn("scroll-mt-24 bg-surface", sectionSpacing)}>
        <Container>
          <SectionHeading
            id="how-title"
            eyebrow="How ordering works"
            title="From basket to bakery in four steps"
            description="No accounts and no online payment. Your order is sent as a WhatsApp message and confirmed personally by the bakery."
          />
          <ol className="mt-5 grid gap-4 sm:mt-6 sm:grid-cols-2 lg:grid-cols-4">
            {orderingSteps.map((step, index) => (
              <li key={step.title} className="relative rounded-2xl border border-line bg-ivory p-6">
                <span className="flex size-10 items-center justify-center rounded-full bg-forest font-serif text-lg font-semibold text-ivory" aria-hidden="true">
                  {index + 1}
                </span>
                <h3 className="mt-4 text-xl font-semibold text-espresso">{step.title}</h3>
                <p className="mt-2 leading-relaxed text-muted">{step.body}</p>
              </li>
            ))}
          </ol>
        </Container>
      </section>

      {/* Story */}
      {settings.story.body && (
        <section aria-labelledby="story-title" className={sectionSpacing}>
          <Container className="grid items-center gap-6 md:grid-cols-[1fr_1.3fr] lg:gap-10">
            <div className="relative mx-auto aspect-square w-full max-w-sm overflow-hidden rounded-full bg-cream" aria-hidden="true">
              <div className="absolute inset-0 flex items-center justify-center p-[18%]">
                <BakeryArt kind="bread" />
              </div>
            </div>
            <div>
              <p className="mb-2 text-sm font-semibold uppercase tracking-[0.16em] text-terracotta-deep">The bakery</p>
              <h2 id="story-title" className="text-3xl font-semibold sm:text-4xl">
                {settings.story.heading}
              </h2>
              <div className="mt-5 space-y-4 text-lg leading-relaxed text-muted">
                {settings.story.body.split(/\n{2,}/).map((paragraph, index) => (
                  <p key={index}>{paragraph}</p>
                ))}
              </div>
            </div>
          </Container>
        </section>
      )}

      {/* Testimonials: rendered only when the bakery adds genuine ones. */}
      {settings.testimonials.length > 0 && (
        <section aria-labelledby="testimonials-title" className={cn("bg-cream/50", sectionSpacing)}>
          <Container>
            <SectionHeading id="testimonials-title" eyebrow="Kind words" title="What customers say" />
            <ul role="list" className="mt-5 grid gap-4 sm:mt-6 md:grid-cols-2 lg:grid-cols-3">
              {settings.testimonials.map((testimonial, index) => (
                <li key={index} className="rounded-2xl border border-line bg-surface p-6 shadow-soft">
                  <figure>
                    <Quote className="size-6 text-sage" aria-hidden="true" />
                    <blockquote className="mt-3 font-serif text-lg leading-relaxed text-espresso">{testimonial.quote}</blockquote>
                    <figcaption className="mt-4 text-sm font-medium text-muted">— {testimonial.author}</figcaption>
                  </figure>
                </li>
              ))}
            </ul>
          </Container>
        </section>
      )}

      {/* Delivery & pickup */}
      <section aria-labelledby="delivery-title" className={sectionSpacing}>
        <Container>
          <SectionHeading id="delivery-title" eyebrow="Getting your order" title="Pickup & delivery" />
          <div className="mt-5 grid gap-4 sm:mt-6 md:grid-cols-2">
            <InfoCard icon={<Store className="size-5" aria-hidden="true" />} title="Pickup" enabled={settings.pickupEnabled}>
              {settings.pickupInfo}
              {settings.pickupAddress && <span className="mt-2 block whitespace-pre-line text-espresso">{settings.pickupAddress}</span>}
            </InfoCard>
            <InfoCard icon={<Bike className="size-5" aria-hidden="true" />} title="Delivery" enabled={settings.deliveryEnabled}>
              {settings.deliveryInfo} {deliveryFeeText}
            </InfoCard>
          </div>
          <p className="mt-5 text-sm text-muted">
            Please order at least {formatLeadTime(settings.minLeadTimeHours)} ahead. Some items need longer — this is shown on each product.
            {settings.whatsappNumber && <> Questions? WhatsApp {formatPhoneForDisplay(settings.whatsappNumber)}.</>}
          </p>
        </Container>
      </section>

      {/* FAQ */}
      <section id="faq" aria-labelledby="faq-title" className={cn("scroll-mt-24 bg-surface", sectionSpacing)}>
        <Container className="grid gap-6 lg:grid-cols-[1fr_1.6fr] lg:gap-8">
          <SectionHeading id="faq-title" eyebrow="Questions" title="Frequently asked questions" />
          <div className="divide-y divide-line rounded-2xl border border-line bg-ivory">
            {faqs.map((faq) => (
              <details key={faq.question} className="group px-5 sm:px-6">
                <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-4 py-4 font-medium text-espresso [&::-webkit-details-marker]:hidden">
                  {faq.question}
                  <ChevronDown className="size-5 shrink-0 text-muted transition-transform group-open:rotate-180" aria-hidden="true" />
                </summary>
                <p className="pb-5 leading-relaxed text-muted">{faq.answer}</p>
              </details>
            ))}
          </div>
        </Container>
      </section>
    </>
  );
}

function ProductSection({
  id,
  eyebrow,
  title,
  products,
  catalog,
  action,
  tinted,
}: {
  id: string;
  eyebrow: string;
  title: string;
  products: Product[];
  catalog: Catalog;
  action?: React.ReactNode;
  tinted?: boolean;
}) {
  const categoryById = new Map(catalog.categories.map((category) => [category.id, category]));
  return (
    <section aria-labelledby={`${id}-title`} className={cn(sectionSpacing, tinted && "bg-cream/50")}>
      <Container>
        <SectionHeading id={`${id}-title`} eyebrow={eyebrow} title={title} action={action} />
        <ProductGrid className="mt-5 sm:mt-6">
          {products.map((product) => {
            const category = categoryById.get(product.categoryId);
            return (
              <li key={product.id}>
                <ProductCard product={product} categoryName={category?.name ?? ""} categorySlug={category?.slug ?? ""} />
              </li>
            );
          })}
        </ProductGrid>
      </Container>
    </section>
  );
}

function InfoCard({ icon, title, enabled, children }: { icon: React.ReactNode; title: string; enabled: boolean; children: React.ReactNode }) {
  return (
    <div className="rounded-2xl border border-line bg-surface p-6 shadow-soft">
      <div className="flex items-center gap-3">
        <span className="flex size-10 items-center justify-center rounded-full bg-sage-50 text-forest">{icon}</span>
        <h3 className="text-xl font-semibold">{title}</h3>
        {!enabled && <span className="ml-auto rounded-full bg-cream px-2.5 py-1 text-xs font-medium text-muted">Not available right now</span>}
      </div>
      <p className="mt-3 leading-relaxed text-muted">{children}</p>
    </div>
  );
}
