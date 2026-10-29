import { CalendarClock, ChevronRight, MessageCircle } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { Container } from "@/components/layout/section";
import { DietaryBadges, MerchBadges } from "@/components/products/product-badges";
import { ProductCard, ProductGrid } from "@/components/products/product-card";
import { ProductConfigurator } from "@/components/products/product-configurator";
import { ProductGallery } from "@/components/products/product-gallery";
import { site } from "@/config/site";
import { getCatalog, getProductBySlug, getSettings } from "@/lib/data/catalog";
import { formatLeadTime } from "@/lib/dates";
import { formatPrice } from "@/lib/money";
import { getDisplayPrice, isOrderable } from "@/lib/pricing";
import { buildProductQuestionMessage, buildWhatsAppUrl } from "@/lib/whatsapp/message";

/** Placeholder keeps the build valid when the catalogue is empty; it always 404s. */
const PLACEHOLDER_SLUG = "__placeholder__";

/** Static export: only the catalogue's products get pages; anything else is the 404 page. */
export const dynamicParams = false;

export async function generateStaticParams() {
  const catalog = await getCatalog();
  return catalog.products.length > 0 ? catalog.products.map((product) => ({ slug: product.slug })) : [{ slug: PLACEHOLDER_SLUG }];
}

export async function generateMetadata({ params }: PageProps<"/products/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const product = await getProductBySlug(slug);
  if (!product) return { title: "Product not found", robots: { index: false } };
  const description = product.shortDescription || product.description.slice(0, 160) || `${product.name} — order on WhatsApp.`;
  return {
    title: product.name,
    description,
    alternates: { canonical: `/products/${product.slug}` },
    openGraph: {
      title: product.name,
      description,
      url: `/products/${product.slug}`,
      ...(product.imageUrls[0] ? { images: [{ url: product.imageUrls[0], alt: product.name }] } : {}),
    },
    // Sample products should never be indexed as real offerings.
    ...(product.isDemo ? { robots: { index: false, follow: true } } : {}),
  };
}

export default function ProductPage({ params }: PageProps<"/products/[slug]">) {
  return (
    <Suspense fallback={<ProductSkeleton />}>
      <ProductContent params={params} />
    </Suspense>
  );
}

async function ProductContent({ params }: { params: PageProps<"/products/[slug]">["params"] }) {
  const { slug } = await params;
  const [catalog, settings] = await Promise.all([getCatalog(), getSettings()]);
  const product = catalog.products.find((candidate) => candidate.slug === slug);
  if (!product) notFound();

  const category = catalog.categories.find((candidate) => candidate.id === product.categoryId);
  const { pricePaise, hasOptions } = getDisplayPrice(product);
  const orderable = isOrderable(product);
  const leadTimeHours = Math.max(settings.minLeadTimeHours, product.leadTimeHours ?? 0);
  const productUrl = `${site.url}/products/${product.slug}`;
  const questionUrl = buildWhatsAppUrl(settings.whatsappNumber, buildProductQuestionMessage(settings.bakeryName, product.name, productUrl));
  const related = catalog.products
    .filter((candidate) => candidate.categoryId === product.categoryId && candidate.id !== product.id && isOrderable(candidate))
    .slice(0, 4);

  const jsonLd =
    !product.isDemo
      ? {
          "@context": "https://schema.org",
          "@type": "Product",
          name: product.name,
          description: product.description || product.shortDescription,
          ...(product.imageUrls.length ? { image: product.imageUrls } : {}),
          offers: {
            "@type": "Offer",
            priceCurrency: site.currency,
            price: (pricePaise / 100).toFixed(2),
            availability: orderable ? "https://schema.org/InStock" : "https://schema.org/OutOfStock",
            url: productUrl,
          },
        }
      : null;

  return (
    <>
      {jsonLd && <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />}
      <Container className="py-6 sm:py-10">
        <nav aria-label="Breadcrumb" className="mb-6">
          <ol className="flex flex-wrap items-center gap-1 text-sm text-muted">
            <li>
              <Link href="/menu" className="inline-flex min-h-10 items-center hover:text-forest hover:underline">
                Menu
              </Link>
            </li>
            {category && (
              <>
                <ChevronRight className="size-4" aria-hidden="true" />
                <li>
                  <Link href={`/menu?category=${category.slug}`} className="inline-flex min-h-10 items-center hover:text-forest hover:underline">
                    {category.name}
                  </Link>
                </li>
              </>
            )}
            <ChevronRight className="size-4" aria-hidden="true" />
            <li aria-current="page" className="font-medium text-espresso">
              {product.name}
            </li>
          </ol>
        </nav>

        <div className="grid gap-8 md:grid-cols-2 lg:gap-14">
          <div className="md:sticky md:top-24 md:self-start">
            <ProductGallery images={product.imageUrls} name={product.name} categoryHint={category?.slug ?? ""} muted={!orderable} />
          </div>

          <div className="min-w-0">
            <div className="flex flex-wrap gap-1.5">
              <MerchBadges product={product} />
              <DietaryBadges labels={product.dietaryLabels} />
            </div>
            <h1 className="mt-3 text-4xl leading-tight font-semibold text-espresso sm:text-5xl">{product.name}</h1>
            <p className="mt-3 text-2xl font-semibold text-espresso">
              {hasOptions && <span className="text-base font-normal text-muted">From </span>}
              {formatPrice(pricePaise)}
            </p>
            {product.shortDescription && <p className="mt-4 text-lg leading-relaxed text-muted">{product.shortDescription}</p>}

            <p className="mt-5 flex items-start gap-2.5 rounded-xl bg-sage-50 px-4 py-3 text-sm text-forest">
              <CalendarClock className="mt-0.5 size-4.5 shrink-0" aria-hidden="true" />
              <span>
                Please order at least <strong>{formatLeadTime(leadTimeHours)}</strong> in advance. Final timing is confirmed by the bakery on
                WhatsApp.
              </span>
            </p>

            <div className="mt-8">
              <ProductConfigurator product={product} />
            </div>

            {questionUrl && (
              <a
                href={questionUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-4 inline-flex min-h-11 items-center gap-2 font-medium text-terracotta-deep underline-offset-4 hover:underline"
              >
                <MessageCircle className="size-4.5" aria-hidden="true" />
                Ask a question about this on WhatsApp
              </a>
            )}

            <div className="mt-10 space-y-8 border-t border-line pt-8">
              {product.description && (
                <section aria-labelledby="description-title">
                  <h2 id="description-title" className="text-2xl font-semibold">
                    About this bake
                  </h2>
                  <div className="mt-3 space-y-3 leading-relaxed text-muted">
                    {product.description.split(/\n{2,}/).map((paragraph, index) => (
                      <p key={index}>{paragraph}</p>
                    ))}
                  </div>
                </section>
              )}
              <section aria-labelledby="allergens-title">
                <h2 id="allergens-title" className="text-2xl font-semibold">
                  Allergens &amp; dietary information
                </h2>
                <p className="mt-3 leading-relaxed text-muted">
                  {product.allergens ||
                    "The bakery hasn't listed allergen information for this item. If you have an allergy, please ask on WhatsApp before ordering."}
                </p>
              </section>
            </div>
          </div>
        </div>
      </Container>

      {related.length > 0 && (
        <section aria-labelledby="related-title" className="border-t border-line bg-cream/40 py-12 sm:py-16">
          <Container>
            <h2 id="related-title" className="text-3xl font-semibold">
              More from {category?.name ?? "the menu"}
            </h2>
            <ProductGrid className="mt-6">
              {related.map((item) => (
                <li key={item.id}>
                  <ProductCard product={item} categoryName={category?.name ?? ""} categorySlug={category?.slug ?? ""} />
                </li>
              ))}
            </ProductGrid>
          </Container>
        </section>
      )}
    </>
  );
}

function ProductSkeleton() {
  return (
    <Container className="py-6 sm:py-10">
      <span className="sr-only" role="status">
        Loading product…
      </span>
      <div className="mb-6 h-6 w-48 animate-pulse rounded bg-cream" />
      <div className="grid gap-8 md:grid-cols-2 lg:gap-14">
        <div className="aspect-square animate-pulse rounded-3xl bg-cream" />
        <div className="space-y-4">
          <div className="h-12 w-3/4 animate-pulse rounded bg-cream" />
          <div className="h-8 w-32 animate-pulse rounded bg-cream" />
          <div className="h-24 animate-pulse rounded-xl bg-cream" />
          <div className="h-40 animate-pulse rounded-xl bg-cream" />
        </div>
      </div>
    </Container>
  );
}
