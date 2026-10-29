import { businessSettingsSchema, productSchema } from "@/lib/validation/schemas";
import type { BusinessSettings, Product } from "@/types";

export function makeProduct(overrides: Partial<Product> = {}): Product {
  return productSchema.parse({
    id: "truffle",
    name: "Chocolate Truffle Cake",
    slug: "chocolate-truffle-cake",
    categoryId: "cakes",
    basePricePaise: 65000,
    variants: [
      { id: "500g", label: "500 g", pricePaise: 65000, servings: "Serves 4–6", isAvailable: true },
      { id: "1kg", label: "1 kg", pricePaise: 120000, servings: "Serves 8–10", isAvailable: true },
      { id: "2kg", label: "2 kg", pricePaise: 230000, servings: "", isAvailable: false },
    ],
    addOns: [
      { id: "candles", label: "Candles", pricePaise: 5000, isAvailable: true },
      { id: "topper", label: "Topper", pricePaise: 15000, isAvailable: true },
      { id: "sparkler", label: "Sparkler", pricePaise: 3000, isAvailable: false },
    ],
    allowsInscription: true,
    inscriptionMaxLength: 20,
    ...overrides,
  });
}

export function makeSimpleProduct(overrides: Partial<Product> = {}): Product {
  return productSchema.parse({
    id: "loaf",
    name: "Lemon Drizzle Loaf",
    slug: "lemon-drizzle-loaf",
    categoryId: "cakes",
    basePricePaise: 42050,
    ...overrides,
  });
}

export function makeSettings(overrides: Partial<BusinessSettings> = {}): BusinessSettings {
  return businessSettingsSchema.parse({
    bakeryName: "Test Bakery",
    whatsappNumber: "+91 90000 00000",
    timeSlots: ["Morning", "Evening"],
    minLeadTimeHours: 24,
    orderingDays: [0, 1, 2, 3, 4, 5, 6],
    maxAdvanceDays: 60,
    ...overrides,
  });
}
