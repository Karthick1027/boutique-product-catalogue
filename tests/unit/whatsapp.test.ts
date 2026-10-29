import { describe, expect, it } from "vitest";
import { formatPhoneForDisplay, normalizeCustomerPhone, toWhatsAppDigits } from "@/lib/phone";
import { buildCustomCakeMessage, buildOrderMessage, buildWhatsAppApiUrl, buildWhatsAppUrl } from "@/lib/whatsapp/message";
import type { OrderMessageInput } from "@/lib/whatsapp/message";

describe("phone numbers", () => {
  it("normalises the bakery number to 91 + 10-digit mobile for wa.me (no plus or spaces)", () => {
    expect(toWhatsAppDigits("+91 98765 43210")).toBe("919876543210");
    expect(toWhatsAppDigits("98765 43210")).toBe("919876543210");
    expect(toWhatsAppDigits("9876543210")).toBe("919876543210");
    expect(toWhatsAppDigits("098765-43210")).toBe("919876543210");
    expect(toWhatsAppDigits("91 98765 43210")).toBe("919876543210");
    expect(toWhatsAppDigits("0091-98765-43210")).toBe("919876543210");
    expect(toWhatsAppDigits("+44 (20) 7946 0958")).toBe("442079460958");
  });

  it("rejects numbers that can't be resolved unambiguously", () => {
    expect(toWhatsAppDigits("")).toBeNull();
    expect(toWhatsAppDigits("12345")).toBeNull();
    expect(toWhatsAppDigits("5876543210")).toBeNull(); // not an Indian mobile prefix
    expect(toWhatsAppDigits("98765 4321")).toBeNull(); // 9 digits
    expect(toWhatsAppDigits("+0123")).toBeNull();
    expect(toWhatsAppDigits("+1234567890123456")).toBeNull();
  });

  it("normalises customer numbers, assuming India for local mobiles", () => {
    expect(normalizeCustomerPhone("98765 43210")).toBe("+919876543210");
    expect(normalizeCustomerPhone("098765-43210")).toBe("+919876543210");
    expect(normalizeCustomerPhone("919876543210")).toBe("+919876543210");
    expect(normalizeCustomerPhone("+1 415 555 0100")).toBe("+14155550100");
    expect(normalizeCustomerPhone("12345")).toBeNull();
    expect(normalizeCustomerPhone("")).toBeNull();
  });

  it("formats numbers for display", () => {
    expect(formatPhoneForDisplay("+919876543210")).toBe("+91 98765 43210");
    expect(formatPhoneForDisplay("+14155550100")).toBe("+14155550100");
  });
});

const baseInput: OrderMessageInput = {
  bakeryName: "Test Bakery",
  reference: "LO-ABC234",
  lines: [
    {
      productId: "truffle",
      productName: "Chocolate Truffle Cake",
      productSlug: "chocolate-truffle-cake",
      variantId: "1kg",
      variantLabel: "1 kg",
      addOns: [{ id: "candles", label: "Candles", pricePaise: 5000 }],
      inscription: "Happy Birthday Asha & Ravi",
      quantity: 2,
      unitPricePaise: 125000,
      lineTotalPaise: 250000,
    },
    {
      productId: "loaf",
      productName: "Lemon Loaf",
      productSlug: "lemon-loaf",
      variantId: null,
      variantLabel: null,
      addOns: [],
      inscription: "",
      quantity: 1,
      unitPricePaise: 42000,
      lineTotalPaise: 42000,
    },
  ],
  totals: { subtotalPaise: 292000, deliveryFeePaise: null, taxPaise: 0, totalPaise: 292000 },
  tax: { enabled: false, label: "GST", ratePercent: 0, inclusive: true },
  customerName: "Asha",
  customerPhone: "+919876543210",
  fulfilment: "delivery",
  addressLine: "12 Rose Street\nIndiranagar",
  postalCode: "560038",
  preferredDate: "2026-11-02",
  timeSlot: "Evening (5 pm – 8 pm)",
  instructions: "No nuts please #allergy",
};

describe("order message", () => {
  const message = buildOrderMessage(baseInput);

  it("lists each product with option, add-ons, quantity, message and line price", () => {
    expect(message).toContain("Reference: LO-ABC234");
    expect(message).toContain("1. Chocolate Truffle Cake (1 kg) × 2");
    expect(message).toContain("Add-ons: Candles (+₹50)");
    expect(message).toContain('Message on cake: "Happy Birthday Asha & Ravi"');
    expect(message).toContain("₹2,500 (₹1,250 each)");
    expect(message).toContain("2. Lemon Loaf × 1");
  });

  it("includes totals, fulfilment, schedule, customer and notes", () => {
    expect(message).toContain("Subtotal: ₹2,920");
    expect(message).toContain("Delivery: charge to be confirmed");
    expect(message).toContain("Estimated total: ₹2,920 + delivery");
    expect(message).toContain("Address: 12 Rose Street, Indiranagar - 560038");
    expect(message).toContain("Preferred date: Mon, 2 Nov 2026");
    expect(message).toContain("Time slot: Evening (5 pm – 8 pm)");
    expect(message).toContain("WhatsApp: +91 98765 43210");
    expect(message).toContain("No nuts please #allergy");
    expect(message).toContain("Please confirm availability and the final total.");
  });

  it("omits the address for pickup and shows exclusive tax", () => {
    const pickup = buildOrderMessage({
      ...baseInput,
      fulfilment: "pickup",
      reference: null,
      totals: { subtotalPaise: 292000, deliveryFeePaise: 0, taxPaise: 14600, totalPaise: 306600 },
      tax: { enabled: true, label: "GST", ratePercent: 5, inclusive: false },
    });
    expect(pickup).toContain("*Pickup*");
    expect(pickup).not.toContain("Address:");
    expect(pickup).not.toContain("Reference:");
    expect(pickup).toContain("GST (5%): ₹146");
    expect(pickup).toContain("Estimated total: ₹3,066");
  });
});

describe("WhatsApp URLs", () => {
  it("URL-encodes the whole message so special characters survive", () => {
    const message = buildOrderMessage(baseInput);
    const url = buildWhatsAppUrl("+91 90000 00000", message)!;
    expect(url.startsWith("https://wa.me/919000000000?text=")).toBe(true);
    const encoded = url.split("?text=")[1]!;
    expect(encoded).not.toMatch(/[\s&#"]/);
    expect(encoded).toContain("%0A");
    expect(decodeURIComponent(encoded)).toBe(message);
    expect(new URL(url).searchParams.get("text")).toBe(message);
  });

  it("builds the fallback endpoint", () => {
    const url = buildWhatsAppApiUrl("+919000000000", "Hi & bye")!;
    expect(url).toBe("https://api.whatsapp.com/send?phone=919000000000&text=Hi%20%26%20bye");
  });

  it("refuses to build a link without a valid configured number", () => {
    expect(buildWhatsAppUrl("", "Hello")).toBeNull();
    expect(buildWhatsAppUrl("5000000000", "Hello")).toBeNull();
    expect(buildWhatsAppUrl("90000 00000", "Hello")).toBe("https://wa.me/919000000000?text=Hello");
    expect(buildWhatsAppApiUrl("not a number", "Hello")).toBeNull();
  });

  it("builds the custom cake message", () => {
    const message = buildCustomCakeMessage({
      bakeryName: "Test Bakery",
      reference: null,
      occasion: "Birthday",
      servings: "About 20 people",
      flavour: "",
      design: "Jungle theme with a lion topper",
      preferredDate: "2026-12-24",
      budget: "₹3,000 – ₹5,000",
      customerName: "Ravi",
      customerPhone: "+919876543210",
    });
    expect(message).toContain("Occasion: Birthday");
    expect(message).not.toContain("Flavour:");
    expect(message).toContain("Jungle theme with a lion topper");
    expect(message).toContain("Preferred date: Thu, 24 Dec 2026");
  });
});
