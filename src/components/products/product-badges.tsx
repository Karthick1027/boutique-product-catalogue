import { Leaf } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { isOrderable } from "@/lib/pricing";
import type { DietaryLabel, Product } from "@/types";

export const dietaryLabelText: Record<DietaryLabel, string> = {
  eggless: "Eggless",
  vegetarian: "Vegetarian",
  vegan: "Vegan",
  "gluten-free": "Gluten-free",
};

/** Merchandising badges appear only when the owner has set them. */
export function MerchBadges({ product }: { product: Product }) {
  return (
    <>
      {!isOrderable(product) && <Badge tone="danger">Currently unavailable</Badge>}
      {product.isBestseller && <Badge tone="terracotta">Bestseller</Badge>}
      {product.isSeasonal && <Badge tone="sage">Seasonal</Badge>}
      {product.isDemo && <Badge tone="outline">Sample item</Badge>}
    </>
  );
}

/** Dietary labels are shown only when explicitly confirmed by the bakery. */
export function DietaryBadges({ labels }: { labels: DietaryLabel[] }) {
  if (labels.length === 0) return null;
  return (
    <>
      {labels.map((label) => (
        <Badge key={label} tone="success">
          <Leaf className="size-3" aria-hidden="true" />
          {dietaryLabelText[label]}
        </Badge>
      ))}
    </>
  );
}
