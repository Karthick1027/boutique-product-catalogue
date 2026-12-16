import { ChevronRight } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Container, SectionHeading } from "@/components/layout/section";
import { ProductListing } from "@/components/products/product-card";
import { ProductEnquiry } from "@/components/products/product-enquiry";
import { ProductGallery } from "@/components/products/product-gallery";
import { ProductPrice } from "@/components/products/product-price";
import { site } from "@/config/site";
import { getCatalog, getProductBySlug } from "@/lib/data/catalog";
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

  const { categories, products } = getCatalog();
  const category = categories.find(({ id }) => id === product.categoryId);
  const productUrl = site.url + productPath(product.slug);
  const id = product.id ?? product.slug;
  const related = products.filter(({ slug }) => slug !== product.slug).sort((a, b) =>
    Number(b.categoryId === product.categoryId) - Number(a.categoryId === product.categoryId)
    || Number(Boolean(b.isFeatured)) - Number(Boolean(a.isFeatured)),
  ).slice(0, 4);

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
        <div className="min-w-0 md:py-5 lg:py-8">
          {category && <p className="eyebrow mb-3 text-terracotta-deep">{category.name}</p>}
          <h1 className="text-[clamp(2.35rem,5vw,4.25rem)] leading-[1.04] text-forest [overflow-wrap:anywhere]">{product.name}</h1>
          <ProductPrice product={product} className="mt-4 text-lg font-semibold text-forest" />
          <p className="mt-5 max-w-prose leading-relaxed text-muted">{product.description}</p>
          <dl className="mt-6 divide-y divide-line border-y border-line text-sm">
            <ProductDetail label="Availability" values={[availabilityLabels[product.availability]]} />
            {product.material && <ProductDetail label="Material" values={[product.material]} />}
            <ProductDetail label="Product ID" values={[id]} />
          </dl>
          <ProductEnquiry boutique={site.name} number={site.contact.whatsapp} url={productUrl} name={product.name} id={id} sizes={product.sizes} colours={product.colours} />
        </div>
      </div>
      {related.length > 0 && (
        <section aria-labelledby="related-title" className="mt-10 border-t border-line pt-9 sm:mt-16 sm:pt-14">
          <SectionHeading id="related-title" title="You May Also Like" className="mb-6 sm:mb-8" />
          <ProductListing products={related} categories={categories} />
        </section>
      )}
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
