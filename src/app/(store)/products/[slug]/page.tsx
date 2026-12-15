import { ChevronRight, MessageCircle } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Container } from "@/components/layout/section";
import { ProductGallery } from "@/components/products/product-gallery";
import { buttonClasses, ButtonLink } from "@/components/ui/button";
import { site } from "@/config/site";
import { getCatalog, getProductBySlug } from "@/lib/data/catalog";
import { formatPrice } from "@/lib/money";
import { buildProductQuestionMessage, buildWhatsAppUrl } from "@/lib/whatsapp/message";
import { availabilityLabels } from "@/types";

const productPath = (slug: string) => "/products/" + slug;
export const dynamicParams = false;

export function generateStaticParams() {
  const { products } = getCatalog();
  return products.length ? products.map(({ slug }) => ({ slug })) : [{ slug: "__placeholder__" }];
}

export async function generateMetadata({ params }: PageProps<"/products/[slug]">): Promise<Metadata> {
  const product = getProductBySlug((await params).slug);
  if (!product) return { title: "Product not found", robots: { index: false } };

  const path = productPath(product.slug);
  return {
    title: product.name,
    description: product.description,
    alternates: { canonical: path },
    openGraph: {
      title: product.name,
      description: product.description,
      siteName: site.name,
      url: path,
      images: product.imageUrls.slice(0, 1).map((url) => ({ url, alt: product.name })),
    },
  };
}

export default async function ProductPage({ params }: PageProps<"/products/[slug]">) {
  const product = getProductBySlug((await params).slug);
  if (!product) notFound();

  const category = getCatalog().categories.find(({ id }) => id === product.categoryId);
  const productUrl = site.url + productPath(product.slug);
  const enquiryUrl = buildWhatsAppUrl(site.contact.whatsapp, buildProductQuestionMessage(site.name, product.name, productUrl));

  return (
    <Container className="py-6 sm:py-10 lg:pb-16">
      <nav aria-label="Breadcrumb" className="mb-5 border-b border-line pb-4 sm:mb-7">
        <ol className="flex flex-wrap items-center gap-2 text-sm text-muted">
          <li><Link href="/collections" className="hover:underline">Collections</Link></li>
          {category && (
            <li className="flex items-center gap-2">
              <ChevronRight className="size-3.5" aria-hidden="true" />
              <Link href={"/collections?category=" + category.slug} className="hover:underline">{category.name}</Link>
            </li>
          )}
          <li aria-current="page" className="flex items-center gap-2 text-espresso">
            <ChevronRight className="size-3.5" aria-hidden="true" />{product.name}
          </li>
        </ol>
      </nav>

      <div className="grid items-start gap-7 md:grid-cols-2 lg:gap-15">
        <ProductGallery key={product.slug} images={product.imageUrls} name={product.name} />
        <div className="min-w-0 rounded-xs border border-line bg-surface p-5 sm:p-8 lg:p-10">
          {category && <p className="eyebrow mb-3 text-terracotta-deep">{category.name}</p>}
          <h1 className="text-[clamp(2.35rem,5vw,4.25rem)] leading-[1.04] text-forest [overflow-wrap:anywhere]">{product.name}</h1>
          <p className="mt-4 text-lg font-semibold text-forest">{product.price === undefined ? "Price on enquiry" : formatPrice(product.price)}</p>
          <p className="mt-5 max-w-prose leading-relaxed text-muted">{product.description}</p>
          <dl className="mt-6 divide-y divide-line border-y border-line text-sm">
            <ProductDetail label="Availability" values={[availabilityLabels[product.availability]]} />
            <ProductDetail label="Available sizes" values={product.sizes} />
            <ProductDetail label="Available colours" values={product.colours} />
          </dl>
          <div className="mt-6">
            {enquiryUrl ? (
              <a href={enquiryUrl} target="_blank" rel="noopener noreferrer" className={buttonClasses("whatsapp", "lg", "w-full sm:w-auto")}>
                <MessageCircle size={19} aria-hidden="true" /> Enquire Now <span className="sr-only">on WhatsApp</span>
              </a>
            ) : (
              <ButtonLink href="/contact" size="lg" className="w-full sm:w-auto">Contact the boutique</ButtonLink>
            )}
          </div>
        </div>
      </div>
    </Container>
  );
}

function ProductDetail({ label, values }: { label: string; values: string[] }) {
  if (!values.length) return null;

  return (
    <div className="grid grid-cols-[minmax(6rem,1fr)_1.5fr] gap-2 py-3.5 sm:gap-3">
      <dt className="font-semibold">{label}</dt>
      <dd className="text-muted [overflow-wrap:anywhere]">{values.join(", ")}</dd>
    </div>
  );
}
