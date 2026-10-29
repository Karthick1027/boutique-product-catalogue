import { validateOrderDate } from "@/lib/dates";
import { normalizeCustomerPhone, toWhatsAppDigits } from "@/lib/phone";
import { computeTotals, priceLine } from "@/lib/pricing";
import { buildOrderMessage } from "@/lib/whatsapp/message";
import type { BusinessSettings, OrderInquiryInput, OrderTotals, PricedLine, Product } from "@/types";

export type PreparedOrder = {
  lines: PricedLine[];
  totals: OrderTotals;
  customerPhone: string;
  leadTimeHours: number;
};

export type PrepareResult =
  | { ok: true; order: PreparedOrder }
  | { ok: false; error: string; fieldErrors?: Record<string, string> };

/** Longest notice required by any item, never less than the bakery minimum. */
export function requiredLeadTimeHours(products: Pick<Product, "leadTimeHours">[], settings: Pick<BusinessSettings, "minLeadTimeHours">): number {
  return Math.max(settings.minLeadTimeHours, ...products.map((product) => product.leadTimeHours ?? 0));
}

/**
 * Server-side authority for an order inquiry: re-prices every line from the
 * live catalogue and checks the bakery's scheduling rules. Prices sent by the
 * browser are never trusted.
 */
export function prepareOrder(
  input: OrderInquiryInput,
  products: Product[],
  settings: BusinessSettings,
  now: Date,
): PrepareResult {
  if (!toWhatsAppDigits(settings.whatsappNumber)) {
    return { ok: false, error: "Online ordering isn't set up yet: the bakery's WhatsApp number has not been configured." };
  }
  if (input.fulfilment === "delivery" && !settings.deliveryEnabled) {
    return { ok: false, error: "Delivery isn't available right now.", fieldErrors: { fulfilment: "Delivery isn't available right now." } };
  }
  if (input.fulfilment === "pickup" && !settings.pickupEnabled) {
    return { ok: false, error: "Pickup isn't available right now.", fieldErrors: { fulfilment: "Pickup isn't available right now." } };
  }

  const customerPhone = normalizeCustomerPhone(input.customerPhone);
  if (!customerPhone) {
    return {
      ok: false,
      error: "Please check your phone number.",
      fieldErrors: { customerPhone: "Enter a 10-digit mobile number or an international number starting with +" },
    };
  }

  const productsById = new Map(products.map((product) => [product.id, product]));
  const lines: PricedLine[] = [];
  const orderedProducts: Product[] = [];
  for (const item of input.items) {
    const product = productsById.get(item.productId);
    if (!product) {
      return { ok: false, error: "An item in your basket is no longer on the menu. Please review your basket." };
    }
    const result = priceLine(product, item);
    if (!result.ok) {
      return { ok: false, error: `${product.name}: ${result.message} Please review your basket.` };
    }
    lines.push(result.line);
    orderedProducts.push(product);
  }

  const leadTimeHours = requiredLeadTimeHours(orderedProducts, settings);
  const dateError = validateOrderDate(input.preferredDate, now, {
    leadTimeHours,
    orderingDays: settings.orderingDays,
    maxAdvanceDays: settings.maxAdvanceDays,
  });
  if (dateError) {
    return { ok: false, error: dateError, fieldErrors: { preferredDate: dateError } };
  }
  if (!settings.timeSlots.includes(input.timeSlot)) {
    return { ok: false, error: "Please choose one of the available time slots.", fieldErrors: { timeSlot: "Choose a time slot" } };
  }

  return { ok: true, order: { lines, totals: computeTotals(lines, settings, input.fulfilment), customerPhone, leadTimeHours } };
}

export function composeOrderMessage(
  input: OrderInquiryInput,
  order: PreparedOrder,
  settings: BusinessSettings,
  reference: string | null,
): string {
  return buildOrderMessage({
    bakeryName: settings.bakeryName,
    reference,
    lines: order.lines,
    totals: order.totals,
    tax: settings.tax,
    customerName: input.customerName,
    customerPhone: order.customerPhone,
    fulfilment: input.fulfilment,
    addressLine: input.fulfilment === "delivery" ? input.addressLine : "",
    postalCode: input.fulfilment === "delivery" ? input.postalCode : "",
    preferredDate: input.preferredDate,
    timeSlot: input.timeSlot,
    instructions: input.instructions,
  });
}
