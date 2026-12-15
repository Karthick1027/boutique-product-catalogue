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
    <Container className="py-7 sm:py-11">
      <nav aria-label="Breadcrumb" className="mb-6">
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

      <div className="grid gap-8 md:grid-cols-2 lg:gap-17">
        <ProductGallery key={product.slug} images={product.imageUrls} name={product.name} />
        <div className="min-w-0 md:pt-7">
          <p className="text-xs font-semibold tracking-[0.18em] text-terracotta-deep uppercase">{category?.name}</p>
          <h1 className="mt-3 text-4xl leading-tight text-forest sm:text-5xl lg:text-6xl">{product.name}</h1>
          <p className="mt-4 text-lg text-espresso">{product.price === undefined ? "Price on enquiry" : formatPrice(product.price)}</p>
          <p className="mt-6 max-w-prose leading-relaxed text-muted">{product.description}</p>
          <dl className="mt-7 divide-y divide-line border-y border-line text-sm">
            <ProductDetail label="Availability" values={[availabilityLabels[product.availability]]} />
            <ProductDetail label="Available sizes" values={product.sizes} />
            <ProductDetail label="Available colours" values={product.colours} />
          </dl>
          <div className="mt-7">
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
    <div className="grid grid-cols-[minmax(7.5rem,1fr)_2fr] gap-3 py-3.5">
      <dt className="font-semibold">{label}</dt>
      <dd className="text-muted">{values.join(", ")}</dd>
    </div>
  );
}
