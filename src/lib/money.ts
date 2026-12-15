import { site } from "@/config/site";

const formatter = new Intl.NumberFormat(site.locale, {
  style: "currency",
  currency: site.currency,
  minimumFractionDigits: 0,
});

export function formatPrice(price: number): string {
  return formatter.format(price);
}
