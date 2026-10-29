import { describe, expect, it } from "vitest";
import { activeBakery, bakeryIds, themeCss, validateAllBakeries } from "@/content/bakeries";
import { toWhatsAppDigits } from "@/lib/phone";

/** Bakery config files are validated here so a broken one fails before it's deployed. */
describe("bakery configurations", () => {
  const bakeries = validateAllBakeries();

  it("every bakery is valid, with unique IDs and its own products", () => {
    expect(new Set(bakeryIds).size).toBe(bakeryIds.length);
    for (const bakery of bakeries) {
      expect(bakery.settings.bakeryName).not.toBe("");
      expect(bakery.products.length).toBeGreaterThan(0);
      const slugs = bakery.products.map((product) => product.slug);
      expect(new Set(slugs).size, `${bakery.id}: duplicate product slugs`).toBe(slugs.length);
    }
  });

  it("each bakery's WhatsApp number is empty or a valid international number", () => {
    for (const bakery of bakeries) {
      const number = bakery.settings.whatsappNumber;
      if (number) expect(toWhatsAppDigits(number), bakery.id).toMatch(/^\d{10,15}$/);
    }
  });

  it("keeps bakeries separate: different names, numbers and catalogues", () => {
    const [first, second] = bakeries;
    expect(first!.settings.bakeryName).not.toBe(second!.settings.bakeryName);
    expect(first!.settings.whatsappNumber).not.toBe(second!.settings.whatsappNumber);
    const firstIds = new Set(first!.products.map((product) => product.id));
    expect(second!.products.some((product) => firstIds.has(product.id))).toBe(false);
  });

  it("defaults to The Little Oven when no bakery is chosen", () => {
    expect(activeBakery.id).toBe(process.env.NEXT_PUBLIC_BAKERY_ID || "little-oven");
  });
});

describe("themeCss", () => {
  it("is empty without a theme, so the default palette applies", () => {
    expect(themeCss(undefined)).toBe("");
  });

  it("sets the brand colours and derived shades", () => {
    const css = themeCss({ primary: "#7a2e3a", accent: "#b4485a" });
    expect(css).toContain("--color-forest:#7a2e3a");
    expect(css).toContain("--color-terracotta-deep:color-mix(in oklab, #b4485a 82%, black)");
  });

  it("rejects anything that isn't a plain colour value", () => {
    expect(() => themeCss({ primary: "red;}</style><script>alert(1)</script>" })).toThrow(/Theme colour/);
    expect(() => themeCss({ background: "url(https://evil.example/x.png)" })).toThrow(/Theme colour/);
  });
});
