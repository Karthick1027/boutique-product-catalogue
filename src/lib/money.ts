import { site } from "@/config/site";
import type { Product } from "@/types";

const formatter = new Intl.NumberFormat(site.locale, {
  style: "currency",
  currency: site.currency,
  minimumFractionDigits: 0,
});

export function formatPrice(price: number): string {
  return formatter.format(price);
}

export function getProductPrice(product: Product): number | undefined {
  const { price, discountedPrice } = product;
  return price !== undefined && discountedPrice !== undefined && discountedPrice >= 0 && discountedPrice < price
    ? discountedPrice
    : price;
}
