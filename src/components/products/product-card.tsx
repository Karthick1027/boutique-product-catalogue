import Link from "next/link";
import { formatPrice } from "@/lib/money";
import { getDisplayPrice, isOrderable } from "@/lib/pricing";
import type { Product } from "@/types";
import { DietaryBadges, MerchBadges } from "./product-badges";
import { ProductImage } from "./product-image";

export const productGridSizes = "(min-width: 1280px) 300px, (min-width: 1024px) 23vw, (min-width: 768px) 31vw, (min-width: 380px) 47vw, 92vw";

export function ProductCard({
  product,
  categoryName,
  categorySlug,
  preload,
  preview = false,
}: {
  product: Product;
  categoryName: string;
  categorySlug: string;
  preload?: boolean;
  /** Admin preview: no link, so the router never prefetches a page that doesn't exist yet. */
  preview?: boolean;
}) {
  const { pricePaise, hasOptions } = getDisplayPrice(product);
  const orderable = isOrderable(product);

  return (
    <article className="group relative flex h-full flex-col overflow-hidden rounded-2xl border border-line bg-surface shadow-soft transition-[box-shadow,transform] duration-300 ease-[var(--ease-gentle)] hover:-translate-y-0.5 hover:shadow-lift">
      <ProductImage
        src={product.imageUrls[0]}
        alt={product.name}
        categoryHint={categorySlug}
        sizes={productGridSizes}
        preload={preload}
        muted={!orderable}
        className="aspect-[4/3] min-[380px]:aspect-square [&_img]:group-hover:scale-[1.03]"
      />
      <div className="pointer-events-none absolute left-2.5 top-2.5 flex max-w-[calc(100%-1.25rem)] flex-wrap gap-1.5">
        <MerchBadges product={product} />
      </div>
      <div className="flex flex-1 flex-col gap-1.5 p-3.5 sm:p-4">
        <p className="text-xs font-medium uppercase tracking-[0.12em] text-sage-deep">{categoryName}</p>
        <h3 className="text-lg leading-snug font-semibold text-espresso sm:text-xl">
          {preview ? (
            product.name
          ) : (
            <Link href={`/products/${product.slug}`} className="after:absolute after:inset-0 after:content-[''] focus-visible:outline-none">
              {product.name}
            </Link>
          )}
        </h3>
        {product.shortDescription && <p className="line-clamp-2 text-sm leading-relaxed text-muted">{product.shortDescription}</p>}
        {product.dietaryLabels.length > 0 && (
          <div className="flex flex-wrap gap-1.5 pt-0.5">
            <DietaryBadges labels={product.dietaryLabels} />
          </div>
        )}
        <p className="mt-auto pt-2 text-base font-semibold text-espresso">
          {hasOptions && <span className="text-sm font-normal text-muted">From </span>}
          {formatPrice(pricePaise)}
        </p>
      </div>
      {/* Visible focus ring for the stretched link. */}
      <span className="pointer-events-none absolute inset-0 rounded-2xl ring-terracotta-deep ring-offset-2 group-has-[a:focus-visible]:ring-3" aria-hidden="true" />
    </article>
  );
}

export function ProductGrid({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return (
    <ul
      role="list"
      className={`grid grid-cols-1 gap-4 min-[380px]:grid-cols-2 sm:gap-5 md:grid-cols-3 lg:grid-cols-4 lg:gap-6 ${className}`}
    >
      {children}
    </ul>
  );
}
