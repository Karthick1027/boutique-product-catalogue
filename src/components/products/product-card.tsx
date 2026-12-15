import { ArrowUpRight } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";
import { cn } from "@/lib/cn";
import { formatPrice } from "@/lib/money";
import { availabilityLabels, type Product } from "@/types";
import { ProductImage } from "./product-image";

export function ProductGrid({ children, className }: { children: ReactNode; className?: string }) {
  return <ul className={cn("grid grid-cols-2 gap-x-3.5 gap-y-7 sm:gap-x-6 md:grid-cols-3 lg:grid-cols-4", className)}>{children}</ul>;
}

export function ProductCard({ product, categoryName }: { product: Product; categoryName: string }) {
  return (
    <Link href={"/products/" + product.slug} className="group block h-full border border-line bg-surface">
      <div className="relative">
        <ProductImage src={product.imageUrls[0]} alt="" sizes="(min-width: 1024px) 25vw, (min-width: 768px) 33vw, 50vw" className="aspect-[4/5]" />
        {product.isNew && <span className="absolute top-2 left-2 bg-surface px-2 py-1 text-[0.63rem] leading-tight tracking-widest uppercase sm:top-3 sm:left-3 sm:text-xs">New arrival</span>}
      </div>
      <div className="relative px-3 py-3.5 sm:px-4 sm:py-4">
        <p className="text-[0.65rem] leading-snug tracking-[0.15em] text-terracotta-deep uppercase">{categoryName}</p>
        <h3 className="mt-2 pr-4 text-[1.18rem] leading-tight [overflow-wrap:anywhere] group-hover:text-forest sm:text-[1.45rem]">{product.name}</h3>
        <ArrowUpRight className="absolute top-9 right-3 size-4 text-forest sm:right-4" aria-hidden="true" />
        <p className="mt-2 text-sm text-muted">{product.price === undefined ? "Price on enquiry" : formatPrice(product.price)}</p>
        {product.availability !== "available" && <p className="mt-1 text-xs text-forest">{availabilityLabels[product.availability]}</p>}
      </div>
    </Link>
  );
}
