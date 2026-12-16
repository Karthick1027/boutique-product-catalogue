// @vitest-environment node

import { describe, expect, it } from "vitest";
import { buildProductQuestionMessage, buildWhatsAppUrl } from "@/lib/whatsapp/message";

describe("WhatsApp enquiries", () => {
  it("encodes the selected product name and link in the message", () => {
    const message = buildProductQuestionMessage("Test Boutique", "Silk & Zari Saree", "https://example.test/products/silk-zari");
    const url = new URL(buildWhatsAppUrl("+1 (202) 555-0123", message)!);

    expect(url.origin).toBe("https://wa.me");
    expect(url.pathname).toBe("/12025550123");
    expect(url.searchParams.get("text")).toContain("Silk & Zari Saree");
    expect(url.searchParams.get("text")).toContain("https://example.test/products/silk-zari");
  });

  it.each(["", "01234", "call +12025550123", "1202555012345678"])("rejects invalid destinations (%s)", (number) => {
    expect(buildWhatsAppUrl(number, "Hello")).toBeNull();
  });
});
