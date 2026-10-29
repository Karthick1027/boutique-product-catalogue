"use server";

import { headers } from "next/headers";
import { getCatalog, getSettings } from "@/lib/data/catalog";
import { isInquiryStorageEnabled, storeCustomCakeInquiry, storeOrderInquiry } from "@/lib/data/inquiries";
import { validateOrderDate } from "@/lib/dates";
import { composeOrderMessage, prepareOrder } from "@/lib/ordering/prepare";
import { normalizeCustomerPhone } from "@/lib/phone";
import { consumeRateLimit } from "@/lib/security/rate-limit";
import { clientIpFrom } from "@/lib/security/request";
import { customCakeInquiryInputSchema, orderInquiryInputSchema, toFieldErrors } from "@/lib/validation/schemas";
import { buildCustomCakeMessage, buildWhatsAppApiUrl, buildWhatsAppUrl } from "@/lib/whatsapp/message";
import type { ActionResult } from "@/types";

export type WhatsAppHandoff = {
  /** Present when the inquiry was stored for the bakery's dashboard. */
  reference: string | null;
  message: string;
  whatsappUrl: string;
  fallbackUrl: string;
  bakeryNumber: string;
};

/** Inquiries allowed per visitor (hashed IP) per 10 minutes. */
const RATE_LIMIT = { limit: Number(process.env.INQUIRY_RATE_LIMIT) || 6, windowMs: 10 * 60 * 1000 };
const GENERIC_ERROR = "Something went wrong while preparing your message. Please try again in a moment.";

async function allowRequest(scope: string): Promise<boolean> {
  try {
    return await consumeRateLimit(scope, clientIpFrom(await headers()), RATE_LIMIT.limit, RATE_LIMIT.windowMs);
  } catch (error) {
    // Never block genuine customers because the limiter itself failed.
    console.error("Rate limiter unavailable", error);
    return true;
  }
}

function handoff(bakeryNumber: string, message: string, reference: string | null): ActionResult<WhatsAppHandoff> {
  const whatsappUrl = buildWhatsAppUrl(bakeryNumber, message);
  const fallbackUrl = buildWhatsAppApiUrl(bakeryNumber, message);
  if (!whatsappUrl || !fallbackUrl) {
    return { ok: false, error: "Online ordering isn't set up yet: the bakery's WhatsApp number has not been configured." };
  }
  return { ok: true, data: { reference, message, whatsappUrl, fallbackUrl, bakeryNumber } };
}

/**
 * Validates a basket checkout, optionally stores it as a *pending* inquiry and
 * returns the WhatsApp message. Nothing here confirms an order: the bakery
 * confirms it after the customer sends the message.
 */
export async function submitOrderInquiry(raw: unknown): Promise<ActionResult<WhatsAppHandoff>> {
  const parsed = orderInquiryInputSchema.safeParse(raw);
  if (!parsed.success) {
    const fieldErrors = toFieldErrors(parsed.error);
    if (fieldErrors.website) return { ok: false, error: GENERIC_ERROR };
    return { ok: false, error: "Please check the highlighted fields.", fieldErrors };
  }
  if (!(await allowRequest("order"))) {
    return { ok: false, error: "Too many attempts. Please wait a few minutes and try again." };
  }

  try {
    const [catalog, settings] = await Promise.all([getCatalog(), getSettings()]);
    const input = parsed.data;
    const prepared = prepareOrder(input, catalog.products, settings, new Date());
    if (!prepared.ok) return prepared;

    let reference: string | null = null;
    if (isInquiryStorageEnabled()) {
      reference = await storeOrderInquiry({
        customerName: input.customerName,
        customerPhone: prepared.order.customerPhone,
        fulfilment: input.fulfilment,
        addressLine: input.fulfilment === "delivery" ? input.addressLine : "",
        postalCode: input.fulfilment === "delivery" ? input.postalCode : "",
        preferredDate: input.preferredDate,
        timeSlot: input.timeSlot,
        instructions: input.instructions,
        lines: prepared.order.lines,
        totals: prepared.order.totals,
      });
    }

    return handoff(settings.whatsappNumber, composeOrderMessage(input, prepared.order, settings, reference), reference);
  } catch (error) {
    console.error("submitOrderInquiry failed", error);
    return { ok: false, error: GENERIC_ERROR };
  }
}

export async function submitCustomCakeInquiry(raw: unknown): Promise<ActionResult<WhatsAppHandoff>> {
  const parsed = customCakeInquiryInputSchema.safeParse(raw);
  if (!parsed.success) {
    const fieldErrors = toFieldErrors(parsed.error);
    if (fieldErrors.website) return { ok: false, error: GENERIC_ERROR };
    return { ok: false, error: "Please check the highlighted fields.", fieldErrors };
  }
  if (!(await allowRequest("custom"))) {
    return { ok: false, error: "Too many attempts. Please wait a few minutes and try again." };
  }

  try {
    const settings = await getSettings();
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
    const dateError = validateOrderDate(input.preferredDate, new Date(), {
      leadTimeHours: settings.minLeadTimeHours,
      orderingDays: settings.orderingDays,
      maxAdvanceDays: Math.max(settings.maxAdvanceDays, 180),
    });
    if (dateError) return { ok: false, error: dateError, fieldErrors: { preferredDate: dateError } };

    const record = {
      occasion: input.occasion,
      servings: input.servings,
      flavour: input.flavour,
      design: input.design,
      preferredDate: input.preferredDate,
      budget: input.budget,
      customerName: input.customerName,
      customerPhone,
    };
    const reference = isInquiryStorageEnabled() ? await storeCustomCakeInquiry(record) : null;
    const message = buildCustomCakeMessage({ bakeryName: settings.bakeryName, reference, ...record });
    return handoff(settings.whatsappNumber, message, reference);
  } catch (error) {
    console.error("submitCustomCakeInquiry failed", error);
    return { ok: false, error: GENERIC_ERROR };
  }
}
