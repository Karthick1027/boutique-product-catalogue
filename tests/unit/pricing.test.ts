import { describe, expect, it } from "vitest";
import { formatPrice, paiseToRupeesInput, rupeesToPaise } from "@/lib/money";
import { computeDeliveryFee, computeTotals, getDisplayPrice, isOrderable, priceLine } from "@/lib/pricing";
import { makeProduct, makeSettings, makeSimpleProduct } from "../support/fixtures";

describe("money", () => {
  it("formats paise as Indian rupees", () => {
    expect(formatPrice(125000)).toBe("₹1,250");
    expect(formatPrice(125050)).toBe("₹1,250.50");
    expect(formatPrice(12500000)).toBe("₹1,25,000");
    expect(formatPrice(0)).toBe("₹0");
  });

  it("parses rupee input into integer paise without floating-point drift", () => {
    expect(rupeesToPaise("650")).toBe(65000);
    expect(rupeesToPaise("1,250.5")).toBe(125050);
    expect(rupeesToPaise("₹ 0.1")).toBe(10);
    expect(rupeesToPaise("19.99")).toBe(1999);
    expect(rupeesToPaise("abc")).toBeNull();
    expect(rupeesToPaise("1.234")).toBeNull();
    expect(rupeesToPaise("-5")).toBeNull();
    expect(rupeesToPaise("")).toBeNull();
  });

  it("round-trips paise to an editable value", () => {
    expect(paiseToRupeesInput(65000)).toBe("650");
    expect(paiseToRupeesInput(125005)).toBe("1250.05");
  });
});

describe("variant selection and add-on pricing", () => {
  const product = makeProduct();

  it("uses the selected option's price plus add-ons, multiplied by quantity", () => {
    const result = priceLine(product, { variantId: "1kg", addOnIds: ["candles", "topper"], quantity: 2 });
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.line.unitPricePaise).toBe(120000 + 5000 + 15000);
    expect(result.line.lineTotalPaise).toBe(140000 * 2);
    expect(result.line.variantLabel).toBe("1 kg");
    expect(result.line.addOns.map((addOn) => addOn.label)).toEqual(["Candles", "Topper"]);
  });

  it("ignores duplicate add-on ids and keeps the bakery's add-on order", () => {
    const result = priceLine(product, { variantId: "500g", addOnIds: ["topper", "candles", "topper"], quantity: 1 });
    expect(result.ok && result.line.addOns.map((addOn) => addOn.id)).toEqual(["candles", "topper"]);
    expect(result.ok && result.line.unitPricePaise).toBe(65000 + 20000);
  });

  it("requires an option when the product has options", () => {
    expect(priceLine(product, { variantId: null, addOnIds: [], quantity: 1 })).toMatchObject({ ok: false, code: "variant_required" });
  });

  it("rejects unavailable or unknown options and add-ons", () => {
    expect(priceLine(product, { variantId: "2kg", addOnIds: [], quantity: 1 })).toMatchObject({ ok: false, code: "variant_unavailable" });
    expect(priceLine(product, { variantId: "3kg", addOnIds: [], quantity: 1 })).toMatchObject({ ok: false, code: "variant_not_found" });
    expect(priceLine(product, { variantId: "1kg", addOnIds: ["sparkler"], quantity: 1 })).toMatchObject({ ok: false, code: "addon_unavailable" });
    expect(priceLine(product, { variantId: "1kg", addOnIds: ["glitter"], quantity: 1 })).toMatchObject({ ok: false, code: "addon_not_found" });
  });

  it("uses the base price for products without options", () => {
    const simple = makeSimpleProduct();
    const result = priceLine(simple, { variantId: null, addOnIds: [], quantity: 3 });
    expect(result.ok && result.line.lineTotalPaise).toBe(42050 * 3);
    expect(priceLine(simple, { variantId: "1kg", addOnIds: [], quantity: 1 }).ok).toBe(false);
  });

  it("validates quantity and inscriptions", () => {
    expect(priceLine(product, { variantId: "1kg", addOnIds: [], quantity: 0 }).ok).toBe(false);
    expect(priceLine(product, { variantId: "1kg", addOnIds: [], quantity: 51 }).ok).toBe(false);
    expect(priceLine(product, { variantId: "1kg", addOnIds: [], quantity: 1.5 }).ok).toBe(false);
    expect(priceLine(product, { variantId: "1kg", addOnIds: [], quantity: 1, inscription: "x".repeat(21) })).toMatchObject({
      ok: false,
      code: "inscription_too_long",
    });
    expect(priceLine(makeSimpleProduct(), { variantId: null, addOnIds: [], quantity: 1, inscription: "Hi" })).toMatchObject({
      ok: false,
      code: "inscription_not_allowed",
    });
  });

  it("blocks unavailable and unpublished products", () => {
    expect(priceLine(makeProduct({ availability: "unavailable" }), { variantId: "1kg", addOnIds: [], quantity: 1 })).toMatchObject({
      ok: false,
      code: "product_unavailable",
    });
    expect(isOrderable(makeProduct({ isPublished: false }))).toBe(false);
    expect(isOrderable(makeProduct({ variants: [{ id: "a", label: "A", pricePaise: 1, servings: "", isAvailable: false }] }))).toBe(false);
  });

  it("shows the lowest available option as the 'from' price", () => {
    expect(getDisplayPrice(product)).toEqual({ pricePaise: 65000, hasOptions: true });
    expect(getDisplayPrice(makeSimpleProduct())).toEqual({ pricePaise: 42050, hasOptions: false });
  });
});

describe("order totals", () => {
  const lines = [{ lineTotalPaise: 100000 }, { lineTotalPaise: 25050 }];

  it("adds no delivery fee for pickup", () => {
    const settings = makeSettings({ deliveryFee: { mode: "flat", feePaise: 5000, freeAbovePaise: 0 } });
    expect(computeTotals(lines, settings, "pickup")).toEqual({ subtotalPaise: 125050, deliveryFeePaise: 0, taxPaise: 0, totalPaise: 125050 });
  });

  it("applies flat and free-above delivery rules", () => {
    expect(computeDeliveryFee(1000, "delivery", { mode: "flat", feePaise: 5000, freeAbovePaise: 0 })).toBe(5000);
    expect(computeDeliveryFee(99999, "delivery", { mode: "flat_free_above", feePaise: 5000, freeAbovePaise: 100000 })).toBe(5000);
    expect(computeDeliveryFee(100000, "delivery", { mode: "flat_free_above", feePaise: 5000, freeAbovePaise: 100000 })).toBe(0);
  });

  it("leaves a quoted delivery fee unknown instead of guessing", () => {
    const totals = computeTotals(lines, makeSettings(), "delivery");
    expect(totals.deliveryFeePaise).toBeNull();
    expect(totals.totalPaise).toBe(125050);
  });

  it("adds exclusive tax, rounded to the nearest paisa, and ignores inclusive tax", () => {
    const exclusive = makeSettings({ tax: { enabled: true, label: "GST", ratePercent: 5, inclusive: false } });
    expect(computeTotals(lines, exclusive, "pickup")).toMatchObject({ taxPaise: 6253, totalPaise: 131303 });
    const inclusive = makeSettings({ tax: { enabled: true, label: "GST", ratePercent: 5, inclusive: true } });
    expect(computeTotals(lines, inclusive, "pickup").taxPaise).toBe(0);
  });
});
