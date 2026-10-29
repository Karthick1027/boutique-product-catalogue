import { describe, expect, it } from "vitest";
import { prepareOrder } from "@/lib/ordering/prepare";
import { sniffImage } from "@/lib/security/image-upload";
import {
  businessSettingsSchema,
  customCakeInquiryInputSchema,
  orderInquiryInputSchema,
  productSchema,
  toFieldErrors,
} from "@/lib/validation/schemas";
import type { OrderInquiryInput } from "@/types";
import { makeProduct, makeSettings, makeSimpleProduct } from "../support/fixtures";

const validOrder = {
  items: [{ productId: "truffle", variantId: "1kg", addOnIds: ["candles"], quantity: 2, inscription: "" }],
  customerName: "Asha",
  customerPhone: "98765 43210",
  fulfilment: "pickup",
  preferredDate: "2026-11-02",
  timeSlot: "Morning",
  consent: true,
};

describe("checkout validation", () => {
  it("accepts a complete pickup order", () => {
    expect(orderInquiryInputSchema.safeParse(validOrder).success).toBe(true);
  });

  it("reports every missing required field", () => {
    const result = orderInquiryInputSchema.safeParse({ items: [], fulfilment: "pickup" });
    expect(result.success).toBe(false);
    if (result.success) return;
    const errors = toFieldErrors(result.error);
    expect(Object.keys(errors)).toEqual(
      expect.arrayContaining(["items", "customerName", "customerPhone", "preferredDate", "timeSlot", "consent"]),
    );
    expect(errors.consent).toMatch(/agree/);
  });

  it("requires an address for delivery only", () => {
    const delivery = orderInquiryInputSchema.safeParse({ ...validOrder, fulfilment: "delivery" });
    expect(delivery.success).toBe(false);
    if (!delivery.success) expect(toFieldErrors(delivery.error).addressLine).toBe("Enter your delivery address");
    expect(orderInquiryInputSchema.safeParse({ ...validOrder, fulfilment: "delivery", addressLine: "12 Rose Street, Bengaluru" }).success).toBe(true);
  });

  it("rejects the honeypot, unconsented and oversized submissions", () => {
    expect(orderInquiryInputSchema.safeParse({ ...validOrder, website: "spam.example" }).success).toBe(false);
    expect(orderInquiryInputSchema.safeParse({ ...validOrder, consent: false }).success).toBe(false);
    expect(orderInquiryInputSchema.safeParse({ ...validOrder, instructions: "x".repeat(1001) }).success).toBe(false);
    expect(orderInquiryInputSchema.safeParse({ ...validOrder, items: Array(31).fill(validOrder.items[0]) }).success).toBe(false);
  });

  it("validates custom cake inquiries", () => {
    const result = customCakeInquiryInputSchema.safeParse({ occasion: "Party", design: "short" });
    expect(result.success).toBe(false);
    if (!result.success) {
      const errors = toFieldErrors(result.error);
      expect(errors.occasion).toBe("Choose an occasion");
      expect(errors.design).toMatch(/at least 10/);
      expect(errors.budget).toBe("Choose a budget range");
    }
  });
});

describe("settings and product schemas", () => {
  it("normalises the saved WhatsApp number and explains invalid ones", () => {
    expect(businessSettingsSchema.parse({ bakeryName: "B", whatsappNumber: "+91 98765-43210" }).whatsappNumber).toBe("+919876543210");
    expect(businessSettingsSchema.parse({ bakeryName: "B", whatsappNumber: "98765 43210" }).whatsappNumber).toBe("+919876543210");
    expect(businessSettingsSchema.parse({ bakeryName: "B", whatsappNumber: "" }).whatsappNumber).toBe("");
    const invalid = businessSettingsSchema.safeParse({ bakeryName: "B", whatsappNumber: "12345" });
    expect(invalid.success).toBe(false);
    if (!invalid.success) expect(toFieldErrors(invalid.error).whatsappNumber).toMatch(/10-digit Indian mobile number/);
  });

  it("rejects duplicate option ids, bad slugs and fractional paise", () => {
    expect(
      productSchema.safeParse({
        ...makeProduct(),
        variants: [
          { id: "a", label: "A", pricePaise: 100, isAvailable: true },
          { id: "a", label: "B", pricePaise: 200, isAvailable: true },
        ],
      }).success,
    ).toBe(false);
    expect(productSchema.safeParse({ ...makeProduct(), slug: "Bad Slug" }).success).toBe(false);
    expect(productSchema.safeParse({ ...makeProduct(), basePricePaise: 10.5 }).success).toBe(false);
  });
});

describe("server-side order preparation", () => {
  const products = [makeProduct(), makeSimpleProduct()];
  const now = new Date("2026-10-29T04:30:00Z");
  const input = orderInquiryInputSchema.parse(validOrder) as OrderInquiryInput;

  it("re-prices from the catalogue and normalises the phone number", () => {
    const result = prepareOrder(input, products, makeSettings(), now);
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.order.lines[0]!.lineTotalPaise).toBe((120000 + 5000) * 2);
    expect(result.order.totals.subtotalPaise).toBe(250000);
    expect(result.order.customerPhone).toBe("+919876543210");
  });

  it("refuses when the bakery number isn't configured", () => {
    const result = prepareOrder(input, products, makeSettings({ whatsappNumber: "" }), now);
    expect(result).toMatchObject({ ok: false });
    if (!result.ok) expect(result.error).toMatch(/WhatsApp number has not been configured/);
  });

  it("refuses unavailable products, closed fulfilment, bad dates and slots", () => {
    expect(prepareOrder(input, [makeProduct({ availability: "unavailable" })], makeSettings(), now).ok).toBe(false);
    expect(prepareOrder({ ...input, items: [{ ...input.items[0]!, productId: "gone" }] }, products, makeSettings(), now).ok).toBe(false);
    expect(prepareOrder(input, products, makeSettings({ pickupEnabled: false }), now)).toMatchObject({ ok: false, fieldErrors: { fulfilment: expect.any(String) } });
    expect(prepareOrder({ ...input, preferredDate: "2026-10-29" }, products, makeSettings(), now)).toMatchObject({
      ok: false,
      fieldErrors: { preferredDate: expect.stringMatching(/earliest/) },
    });
    expect(prepareOrder({ ...input, timeSlot: "Midnight" }, products, makeSettings(), now)).toMatchObject({ ok: false, fieldErrors: { timeSlot: expect.any(String) } });
  });

  it("uses the longest product lead time", () => {
    // 120 hours after 29 Oct 10:00 IST is 3 Nov, so the requested 2 Nov is too soon.
    const slow = makeProduct({ leadTimeHours: 120 });
    const result = prepareOrder(input, [slow], makeSettings(), now);
    expect(result).toMatchObject({ ok: false, fieldErrors: { preferredDate: expect.stringMatching(/earliest/) } });
    expect(prepareOrder({ ...input, preferredDate: "2026-11-03" }, [slow], makeSettings(), now).ok).toBe(true);
  });
});

describe("image upload sniffing", () => {
  const bytes = (...values: (number | string)[]) =>
    new Uint8Array(values.flatMap((value) => (typeof value === "string" ? [...value].map((c) => c.charCodeAt(0)) : [value])).concat(Array(16).fill(0)));

  it("recognises allowed image formats from their signatures", () => {
    expect(sniffImage(bytes(0xff, 0xd8, 0xff, 0xe0))?.contentType).toBe("image/jpeg");
    expect(sniffImage(bytes(0x89, "PNG", 0x0d, 0x0a, 0x1a, 0x0a))?.contentType).toBe("image/png");
    expect(sniffImage(bytes("RIFF", 0, 0, 0, 0, "WEBP"))?.contentType).toBe("image/webp");
    expect(sniffImage(bytes(0, 0, 0, 0x1c, "ftypavif"))?.contentType).toBe("image/avif");
  });

  it("rejects SVG, HTML and other files regardless of their name", () => {
    expect(sniffImage(bytes("<svg xmlns='http://www.w3.org/2000/svg'>"))).toBeNull();
    expect(sniffImage(bytes("<!doctype html><script>"))).toBeNull();
    expect(sniffImage(bytes("GIF89a"))).toBeNull();
    expect(sniffImage(new Uint8Array([0xff, 0xd8]))).toBeNull();
  });
});
