import { ArrowUpRight, MessageCircle } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";
import { site } from "@/config/site";
import { cn } from "@/lib/cn";
import { buildProductQuestionMessage, buildWhatsAppUrl } from "@/lib/whatsapp/message";
import { availabilityLabels, type Category, type Product } from "@/types";
import { ProductImage } from "./product-image";
import { ProductPrice } from "./product-price";

export function ProductGrid({ children, className }: { children: ReactNode; className?: string }) {
  return <ul className={cn("grid grid-cols-2 gap-x-3 gap-y-7 sm:gap-x-5 md:grid-cols-3 lg:grid-cols-4 lg:gap-x-6", className)}>{children}</ul>;
}

export function ProductListing({ products, categories }: { products: Product[]; categories: Category[] }) {
  return (
    <ProductGrid>
      {products.map((product) => (
        <li key={product.slug}>
          <ProductCard product={product} categoryName={categories.find(({ id }) => id === product.categoryId)?.name ?? ""} />
        </li>
      ))}
    </ProductGrid>
  );
}

export function ProductCard({ product, categoryName }: { product: Product; categoryName: string }) {
  const path = "/products/" + product.slug;
  const enquiry = buildWhatsAppUrl(site.contact.whatsapp, buildProductQuestionMessage(site.name, product.name, site.url + path, { id: product.id ?? product.slug }));

  return (
    <article className="flex h-full flex-col border-b border-line">
      <Link href={path} className="group relative block" aria-label={"View photo of " + product.name}>
        <ProductImage src={product.imageUrls[0]} alt="" sizes="(min-width: 1024px) 25vw, (min-width: 768px) 33vw, 50vw" className="aspect-[4/5]" />
        {product.isNew && <span className="absolute top-2 left-2 bg-surface px-2 py-1 text-[0.63rem] font-semibold text-forest sm:top-3 sm:left-3">New Arrival</span>}
      </Link>
      <div className="flex flex-1 flex-col pt-3 sm:pt-4">
        {categoryName && <p className="eyebrow text-terracotta-deep">{categoryName}</p>}
        <h3 className="mt-1 text-lg leading-tight text-forest [overflow-wrap:anywhere] sm:text-2xl">
          <Link href={path} className="hover:underline hover:underline-offset-4">{product.name}</Link>
        </h3>
        <div className="mt-2 flex-1">
          <ProductPrice product={product} className="text-sm font-semibold" />
          {product.availability !== "available" && <p className="mt-1 text-xs text-muted">{availabilityLabels[product.availability]}</p>}
        </div>
        <div className="mt-2 flex flex-wrap items-center gap-x-3 pb-1 text-xs sm:text-sm">
          <Link href={path} className="inline-flex min-h-11 items-center gap-1 font-semibold text-forest hover:underline">View Details<ArrowUpRight size={13} aria-hidden="true" /></Link>
          {enquiry
            ? <a href={enquiry} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-11 items-center gap-1.5 text-forest hover:underline" aria-label={"Enquire on WhatsApp about " + product.name}><MessageCircle size={14} aria-hidden="true" />WhatsApp</a>
            : <Link href="/contact" className="inline-flex min-h-11 items-center gap-1.5 text-forest hover:underline" aria-label={"Enquire about " + product.name}><MessageCircle size={14} aria-hidden="true" />Enquire</Link>}
        </div>
      </div>
    </article>
  );
}
