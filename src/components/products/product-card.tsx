import { ArrowUpRight } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";
import { cn } from "@/lib/cn";
import { formatPrice } from "@/lib/money";
import { availabilityLabels, type Product } from "@/types";
import { ProductImage } from "./product-image";

export function ProductGrid({ children, className }: { children: ReactNode; className?: string }) {
  return <ul className={cn("grid grid-cols-2 gap-x-3 gap-y-7 sm:gap-x-5 md:grid-cols-3 lg:grid-cols-4 lg:gap-x-6", className)}>{children}</ul>;
}

export function ProductCard({ product, categoryName }: { product: Product; categoryName: string }) {
  return (
    <Link href={"/products/" + product.slug} className="group relative flex h-full flex-col overflow-hidden rounded-xs border border-line bg-surface transition-colors hover:border-line-strong">
      <div className="relative overflow-hidden bg-cream">
        <ProductImage src={product.imageUrls[0]} alt="" sizes="(min-width: 1024px) 25vw, (min-width: 768px) 33vw, 50vw" className="aspect-[4/5]" />
        {product.isNew && <span className="absolute top-2 left-2 rounded-xs bg-surface px-2 py-1 text-[0.65rem] font-semibold text-forest sm:top-3 sm:left-3">New arrival</span>}
      </div>
      <div className="flex flex-1 flex-col p-3 sm:p-4">
        {categoryName && <p className="eyebrow text-terracotta-deep">{categoryName}</p>}
        <h3 className="mt-1.5 text-lg leading-tight text-forest [overflow-wrap:anywhere] group-hover:underline sm:text-[1.35rem]">{product.name}</h3>
        <div className="mt-auto pt-2.5">
          <div className="flex items-center justify-between gap-1">
            <p className="text-sm font-semibold text-espresso">{product.price === undefined ? "Price on enquiry" : formatPrice(product.price)}</p>
            <ArrowUpRight className="size-4 shrink-0 text-terracotta-deep group-hover:text-forest" aria-hidden="true" />
          </div>
          {product.availability !== "available" && <p className="mt-1 text-xs text-muted">{availabilityLabels[product.availability]}</p>}
        </div>
      </div>
    </Link>
  );
}
