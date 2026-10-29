import type { BusinessSettings, Fulfilment, OrderTotals, PricedLine, Product } from "@/types";
import { MAX_QUANTITY } from "@/lib/validation/schemas";

export type LineSelection = {
  variantId: string | null;
  addOnIds: string[];
  quantity: number;
  inscription?: string;
};

export type PricingErrorCode =
  | "product_unavailable"
  | "variant_required"
  | "variant_not_found"
  | "variant_unavailable"
  | "addon_not_found"
  | "addon_unavailable"
  | "inscription_not_allowed"
  | "inscription_too_long"
  | "invalid_quantity";

export type PriceLineResult =
  | { ok: true; line: PricedLine }
  | { ok: false; code: PricingErrorCode; message: string };

/** Whether a product can currently be ordered at all. */
export function isOrderable(product: Product): boolean {
  if (!product.isPublished || product.availability !== "available") return false;
  if (product.variants.length > 0) return product.variants.some((variant) => variant.isAvailable);
  return true;
}

/** Lowest orderable price, used for "From ₹…" labels on cards. */
export function getDisplayPrice(product: Product): { pricePaise: number; hasOptions: boolean } {
  if (product.variants.length === 0) {
    return { pricePaise: product.basePricePaise, hasOptions: false };
  }
  const candidates = product.variants.filter((variant) => variant.isAvailable);
  const pool = candidates.length > 0 ? candidates : product.variants;
  const prices = pool.map((variant) => variant.pricePaise);
  const min = Math.min(...prices);
  return { pricePaise: min, hasOptions: new Set(prices).size > 1 };
}

/**
 * Validates a selection against the live product and prices it.
 *
 * Pricing rule: the unit price is the chosen option's price (or the base price
 * when the product has no options) plus every selected add-on. The line total
 * is the unit price multiplied by the quantity.
 */
export function priceLine(product: Product, selection: LineSelection): PriceLineResult {
  if (!Number.isInteger(selection.quantity) || selection.quantity < 1 || selection.quantity > MAX_QUANTITY) {
    return { ok: false, code: "invalid_quantity", message: `Quantity must be between 1 and ${MAX_QUANTITY}.` };
  }
  if (!product.isPublished || product.availability !== "available") {
    return { ok: false, code: "product_unavailable", message: `${product.name} is currently unavailable.` };
  }

  let basePaise = product.basePricePaise;
  let variantLabel: string | null = null;
  if (product.variants.length > 0) {
    if (!selection.variantId) {
      return { ok: false, code: "variant_required", message: "Please choose a size or option." };
    }
    const variant = product.variants.find((candidate) => candidate.id === selection.variantId);
    if (!variant) {
      return { ok: false, code: "variant_not_found", message: "The selected option no longer exists." };
    }
    if (!variant.isAvailable) {
      return { ok: false, code: "variant_unavailable", message: `${variant.label} is currently unavailable.` };
    }
    basePaise = variant.pricePaise;
    variantLabel = variant.label;
  } else if (selection.variantId) {
    return { ok: false, code: "variant_not_found", message: "The selected option no longer exists." };
  }

  const uniqueAddOnIds = [...new Set(selection.addOnIds)];
  const addOns: PricedLine["addOns"] = [];
  for (const addOnId of uniqueAddOnIds) {
    const addOn = product.addOns.find((candidate) => candidate.id === addOnId);
    if (!addOn) {
      return { ok: false, code: "addon_not_found", message: "A selected add-on no longer exists." };
    }
    if (!addOn.isAvailable) {
      return { ok: false, code: "addon_unavailable", message: `${addOn.label} is currently unavailable.` };
    }
    addOns.push({ id: addOn.id, label: addOn.label, pricePaise: addOn.pricePaise });
  }
  // Keep add-ons in the order the bakery listed them.
  addOns.sort(
    (a, b) =>
      product.addOns.findIndex((addOn) => addOn.id === a.id) - product.addOns.findIndex((addOn) => addOn.id === b.id),
  );

  const inscription = (selection.inscription ?? "").trim();
  if (inscription) {
    if (!product.allowsInscription) {
      return { ok: false, code: "inscription_not_allowed", message: "This product does not take a custom message." };
    }
    if (inscription.length > product.inscriptionMaxLength) {
      return {
        ok: false,
        code: "inscription_too_long",
        message: `Message must be ${product.inscriptionMaxLength} characters or fewer.`,
      };
    }
  }

  const unitPricePaise = basePaise + addOns.reduce((sum, addOn) => sum + addOn.pricePaise, 0);
  return {
    ok: true,
    line: {
      productId: product.id,
      productName: product.name,
      productSlug: product.slug,
      variantId: variantLabel ? selection.variantId : null,
      variantLabel,
      addOns,
      inscription,
      quantity: selection.quantity,
      unitPricePaise,
      lineTotalPaise: unitPricePaise * selection.quantity,
    },
  };
}

type TotalsSettings = Pick<BusinessSettings, "deliveryFee" | "tax">;

export function computeDeliveryFee(
  subtotalPaise: number,
  fulfilment: Fulfilment,
  deliveryFee: TotalsSettings["deliveryFee"],
): number | null {
  if (fulfilment === "pickup") return 0;
  switch (deliveryFee.mode) {
    case "flat":
      return deliveryFee.feePaise;
    case "flat_free_above":
      return subtotalPaise >= deliveryFee.freeAbovePaise ? 0 : deliveryFee.feePaise;
    default:
      return null;
  }
}

export function computeTotals(
  lines: Pick<PricedLine, "lineTotalPaise">[],
  settings: TotalsSettings,
  fulfilment: Fulfilment,
): OrderTotals {
  const subtotalPaise = lines.reduce((sum, line) => sum + line.lineTotalPaise, 0);
  const deliveryFeePaise = computeDeliveryFee(subtotalPaise, fulfilment, settings.deliveryFee);
  const taxPaise =
    settings.tax.enabled && !settings.tax.inclusive && settings.tax.ratePercent > 0
      ? Math.round((subtotalPaise * settings.tax.ratePercent) / 100)
      : 0;
  return {
    subtotalPaise,
    deliveryFeePaise,
    taxPaise,
    totalPaise: subtotalPaise + taxPaise + (deliveryFeePaise ?? 0),
  };
}
