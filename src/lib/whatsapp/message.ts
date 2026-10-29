import { formatDisplayDate } from "@/lib/dates";
import { formatPrice } from "@/lib/money";
import { formatPhoneForDisplay, toWhatsAppDigits } from "@/lib/phone";
import type { BusinessSettings, Fulfilment, OrderTotals, PricedLine } from "@/types";

/**
 * WhatsApp click-to-chat URL with the message pre-filled. The customer still
 * has to press Send in WhatsApp; opening this link does not place an order.
 * Returns null when the bakery number is missing or not in international format.
 */
export function buildWhatsAppUrl(bakeryNumber: string, message: string): string | null {
  const digits = toWhatsAppDigits(bakeryNumber);
  if (!digits) return null;
  return `https://wa.me/${digits}?text=${encodeURIComponent(message)}`;
}

/** Alternative endpoint used as a fallback when wa.me is blocked or fails. */
export function buildWhatsAppApiUrl(bakeryNumber: string, message: string): string | null {
  const digits = toWhatsAppDigits(bakeryNumber);
  if (!digits) return null;
  return `https://api.whatsapp.com/send?phone=${digits}&text=${encodeURIComponent(message)}`;
}

export type OrderMessageInput = {
  bakeryName: string;
  reference: string | null;
  lines: PricedLine[];
  totals: OrderTotals;
  tax: Pick<BusinessSettings["tax"], "enabled" | "label" | "ratePercent" | "inclusive">;
  customerName: string;
  customerPhone: string;
  fulfilment: Fulfilment;
  addressLine: string;
  postalCode: string;
  preferredDate: string;
  timeSlot: string;
  instructions: string;
};

export function buildOrderMessage(input: OrderMessageInput): string {
  const out: string[] = [];
  out.push(`Hello ${input.bakeryName}! I'd like to place an order inquiry.`);
  if (input.reference) out.push(`Reference: ${input.reference}`);
  out.push("");
  out.push("*Order*");
  input.lines.forEach((line, index) => {
    const name = line.variantLabel ? `${line.productName} (${line.variantLabel})` : line.productName;
    out.push(`${index + 1}. ${name} × ${line.quantity}`);
    if (line.addOns.length > 0) {
      out.push(`   Add-ons: ${line.addOns.map((addOn) => `${addOn.label} (+${formatPrice(addOn.pricePaise)})`).join(", ")}`);
    }
    if (line.inscription) out.push(`   Message on cake: "${line.inscription}"`);
    const each = line.quantity > 1 ? ` (${formatPrice(line.unitPricePaise)} each)` : "";
    out.push(`   ${formatPrice(line.lineTotalPaise)}${each}`);
  });
  out.push("");
  out.push(`Subtotal: ${formatPrice(input.totals.subtotalPaise)}`);
  if (input.tax.enabled && input.tax.ratePercent > 0) {
    out.push(
      input.tax.inclusive
        ? `Prices include ${input.tax.ratePercent}% ${input.tax.label}`
        : `${input.tax.label} (${input.tax.ratePercent}%): ${formatPrice(input.totals.taxPaise)}`,
    );
  }
  if (input.fulfilment === "delivery") {
    out.push(
      input.totals.deliveryFeePaise === null
        ? "Delivery: charge to be confirmed"
        : `Delivery: ${input.totals.deliveryFeePaise === 0 ? "Free" : formatPrice(input.totals.deliveryFeePaise)}`,
    );
  }
  out.push(
    `Estimated total: ${formatPrice(input.totals.totalPaise)}${
      input.fulfilment === "delivery" && input.totals.deliveryFeePaise === null ? " + delivery" : ""
    }`,
  );
  out.push("");
  out.push(input.fulfilment === "delivery" ? "*Delivery*" : "*Pickup*");
  if (input.fulfilment === "delivery") {
    out.push(`Address: ${input.addressLine.replace(/\s*\n\s*/g, ", ")}${input.postalCode ? ` - ${input.postalCode}` : ""}`);
  }
  out.push(`Preferred date: ${formatDisplayDate(input.preferredDate)}`);
  out.push(`Time slot: ${input.timeSlot}`);
  out.push("");
  out.push("*Customer*");
  out.push(`Name: ${input.customerName}`);
  out.push(`WhatsApp: ${formatPhoneForDisplay(input.customerPhone)}`);
  if (input.instructions) {
    out.push("");
    out.push("*Notes*");
    out.push(input.instructions);
  }
  out.push("");
  out.push("Please confirm availability and the final total. Thank you!");
  return out.join("\n");
}

export type CustomCakeMessageInput = {
  bakeryName: string;
  reference: string | null;
  occasion: string;
  servings: string;
  flavour: string;
  design: string;
  preferredDate: string;
  budget: string;
  customerName: string;
  customerPhone: string;
};

export function buildCustomCakeMessage(input: CustomCakeMessageInput): string {
  const out = [
    `Hello ${input.bakeryName}! I'd like to ask about a custom cake.`,
    ...(input.reference ? [`Reference: ${input.reference}`] : []),
    "",
    `Occasion: ${input.occasion}`,
    `Size / servings: ${input.servings}`,
    ...(input.flavour ? [`Flavour: ${input.flavour}`] : []),
    `Preferred date: ${formatDisplayDate(input.preferredDate)}`,
    `Budget: ${input.budget}`,
    "",
    "*Design / theme*",
    input.design,
    "",
    `Name: ${input.customerName}`,
    `WhatsApp: ${formatPhoneForDisplay(input.customerPhone)}`,
    "",
    "I'll share any reference pictures in this chat. Please let me know if this is possible and the price. Thank you!",
  ];
  return out.join("\n");
}

export function buildProductQuestionMessage(bakeryName: string, productName: string, productUrl: string): string {
  return `Hello ${bakeryName}! I have a question about "${productName}".\n${productUrl}`;
}

export function buildGeneralMessage(bakeryName: string): string {
  return `Hello ${bakeryName}! I'd like to place an order.`;
}
