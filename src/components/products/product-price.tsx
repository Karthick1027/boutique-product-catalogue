import { formatPrice, getProductPrice } from "@/lib/money";
import type { Product } from "@/types";

export function ProductPrice({ product, className }: { product: Product; className?: string }) {
  const price = getProductPrice(product);

  return (
    <p className={className}>
      {price === undefined ? "Price on enquiry" : formatPrice(price)}
      {product.price !== undefined && price !== product.price && (
        <del className="ml-2 font-normal text-muted"><span className="sr-only">Original price </span>{formatPrice(product.price)}</del>
      )}
    </p>
  );
}
