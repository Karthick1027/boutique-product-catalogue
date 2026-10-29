import { validateOrderDate } from "@/lib/dates";
import { composeOrderMessage, prepareOrder } from "@/lib/ordering/prepare";
import { normalizeCustomerPhone } from "@/lib/phone";
import { customCakeInquiryInputSchema, orderInquiryInputSchema, toFieldErrors } from "@/lib/validation/schemas";
import { buildCustomCakeMessage, buildWhatsAppApiUrl, buildWhatsAppUrl } from "@/lib/whatsapp/message";
import type { ActionResult, BusinessSettings, Product } from "@/types";

/**
 * Builds the WhatsApp hand-off entirely in the browser: there is no server and
 * nothing is stored. Prices come from the bakery's catalogue (never from the
 * basket's saved prices) and the destination is always the active bakery's
 * configured number. Nothing here confirms an order; the bakery does that on WhatsApp.
 */

export type WhatsAppHandoff = {
  /** Reference codes need a server to store inquiries; always null on the static site. */
  reference: string | null;
  message: string;
  whatsappUrl: string;
  fallbackUrl: string;
  bakeryNumber: string;
};

const GENERIC_ERROR = "Something went wrong while preparing your message. Please try again.";
const NOT_CONFIGURED = "Online ordering isn't set up yet: the bakery's WhatsApp number has not been configured.";

function handoff(bakeryNumber: string, message: string): ActionResult<WhatsAppHandoff> {
  const whatsappUrl = buildWhatsAppUrl(bakeryNumber, message);
  const fallbackUrl = buildWhatsAppApiUrl(bakeryNumber, message);
  if (!whatsappUrl || !fallbackUrl) return { ok: false, error: NOT_CONFIGURED };
  return { ok: true, data: { reference: null, message, whatsappUrl, fallbackUrl, bakeryNumber } };
}

export function prepareOrderHandoff(raw: unknown, products: Product[], settings: BusinessSettings, now: Date): ActionResult<WhatsAppHandoff> {
  const parsed = orderInquiryInputSchema.safeParse(raw);
  if (!parsed.success) {
    const fieldErrors = toFieldErrors(parsed.error);
    // Honeypot filled in: a bot, not a customer.
    if (fieldErrors.website) return { ok: false, error: GENERIC_ERROR };
    return { ok: false, error: "Please check the highlighted fields.", fieldErrors };
  }
  const prepared = prepareOrder(parsed.data, products, settings, now);
  if (!prepared.ok) return prepared;
  return handoff(settings.whatsappNumber, composeOrderMessage(parsed.data, prepared.order, settings, null));
}

export function prepareCustomCakeHandoff(raw: unknown, settings: BusinessSettings, now: Date): ActionResult<WhatsAppHandoff> {
  const parsed = customCakeInquiryInputSchema.safeParse(raw);
  if (!parsed.success) {
    const fieldErrors = toFieldErrors(parsed.error);
    if (fieldErrors.website) return { ok: false, error: GENERIC_ERROR };
    return { ok: false, error: "Please check the highlighted fields.", fieldErrors };
  }
  const input = parsed.data;
  const customerPhone = normalizeCustomerPhone(input.customerPhone);
  if (!customerPhone) {
    return {
      ok: false,
      error: "Please check your phone number.",
      fieldErrors: { customerPhone: "Enter a 10-digit mobile number or an international number starting with +" },
    };
  }
  // Custom designs need at least the bakery's minimum notice; the bakery may ask for more.
  const dateError = validateOrderDate(input.preferredDate, now, {
    leadTimeHours: settings.minLeadTimeHours,
    orderingDays: settings.orderingDays,
    maxAdvanceDays: Math.max(settings.maxAdvanceDays, 180),
  });
  if (dateError) return { ok: false, error: dateError, fieldErrors: { preferredDate: dateError } };

  const message = buildCustomCakeMessage({
    bakeryName: settings.bakeryName,
    reference: null,
    occasion: input.occasion,
    servings: input.servings,
    flavour: input.flavour,
    design: input.design,
    preferredDate: input.preferredDate,
    budget: input.budget,
    customerName: input.customerName,
    customerPhone,
  });
  return handoff(settings.whatsappNumber, message);
}
