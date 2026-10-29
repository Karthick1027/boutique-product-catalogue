import { z } from "zod";
import { normalizePhone } from "@/lib/phone";

/**
 * Schemas for every record stored in Firestore and every payload accepted from
 * a browser. Monetary values are integer paise (₹1 = 100 paise) to avoid
 * floating-point rounding errors.
 */

export const MAX_PRICE_PAISE = 10_000_000; // ₹1,00,000 per item is a sane upper bound.
export const MAX_QUANTITY = 50;
export const MAX_BASKET_LINES = 30;

export const paiseSchema = z
  .number({ error: "Enter a price" })
  .int("Price must be a whole number of paise")
  .min(0, "Price cannot be negative")
  .max(MAX_PRICE_PAISE, "Price is too large");

export const slugSchema = z
  .string()
  .trim()
  .min(1, "Slug is required")
  .max(80, "Slug is too long")
  .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "Use lowercase letters, numbers and single hyphens");

export const idSchema = z
  .string()
  .trim()
  .min(1)
  .max(64)
  .regex(/^[A-Za-z0-9_-]+$/, "Invalid identifier");

const optionalText = (max: number) => z.string().trim().max(max).default("");

const httpsUrl = z
  .string()
  .trim()
  .max(1000)
  .refine((value) => {
    try {
      const url = new URL(value);
      return url.protocol === "https:" || url.hostname === "127.0.0.1" || url.hostname === "localhost";
    } catch {
      return value.startsWith("/");
    }
  }, "Enter a valid https:// URL");

const optionalUrl = z.union([z.literal(""), httpsUrl]).default("");

// ---------------------------------------------------------------------------
// Catalogue
// ---------------------------------------------------------------------------

export const dietaryLabelValues = ["eggless", "vegetarian", "vegan", "gluten-free"] as const;
export const dietaryLabelSchema = z.enum(dietaryLabelValues);

export const variantSchema = z.object({
  id: idSchema,
  /** e.g. "500 g", "1 kg", "Box of 6". */
  label: z.string().trim().min(1, "Option name is required").max(60),
  /** Complete price for this option (replaces the base price). */
  pricePaise: paiseSchema,
  /** e.g. "Serves 8–10". */
  servings: optionalText(60),
  isAvailable: z.boolean().default(true),
});

export const addOnSchema = z.object({
  id: idSchema,
  label: z.string().trim().min(1, "Add-on name is required").max(60),
  /** Added to the unit price for every item in the line. */
  pricePaise: paiseSchema,
  isAvailable: z.boolean().default(true),
});

export const availabilitySchema = z.enum(["available", "unavailable"]);

export const productSchema = z
  .object({
    id: idSchema,
    name: z.string().trim().min(1, "Name is required").max(120),
    slug: slugSchema,
    shortDescription: z.string().trim().max(200).default(""),
    description: z.string().trim().max(4000).default(""),
    categoryId: idSchema,
    imageUrls: z.array(httpsUrl).max(8, "Up to 8 images").default([]),
    basePricePaise: paiseSchema,
    variants: z.array(variantSchema).max(12, "Up to 12 options").default([]),
    addOns: z.array(addOnSchema).max(12, "Up to 12 add-ons").default([]),
    availability: availabilitySchema.default("available"),
    /** Drafts are hidden from the storefront and blocked by Firestore rules. */
    isPublished: z.boolean().default(true),
    isFeatured: z.boolean().default(false),
    isBestseller: z.boolean().default(false),
    isSeasonal: z.boolean().default(false),
    /** Only labels the owner has explicitly confirmed. Never inferred. */
    dietaryLabels: z.array(dietaryLabelSchema).max(4).default([]),
    /** Allergen statement supplied by the bakery. Hidden when empty. */
    allergens: optionalText(600),
    /** Overrides the default minimum notice when set. */
    leadTimeHours: z.number().int().min(0).max(24 * 60).nullable().default(null),
    allowsInscription: z.boolean().default(false),
    inscriptionMaxLength: z.number().int().min(5).max(80).default(30),
    displayOrder: z.number().int().min(0).max(100_000).default(0),
    /** Marks seeded sample content so it is never mistaken for real offerings. */
    isDemo: z.boolean().default(false),
    createdAt: z.string().default(""),
    updatedAt: z.string().default(""),
  })
  .superRefine((product, ctx) => {
    const variantIds = new Set<string>();
    product.variants.forEach((variant, index) => {
      if (variantIds.has(variant.id)) {
        ctx.addIssue({ code: "custom", path: ["variants", index, "id"], message: "Duplicate option" });
      }
      variantIds.add(variant.id);
    });
    const addOnIds = new Set<string>();
    product.addOns.forEach((addOn, index) => {
      if (addOnIds.has(addOn.id)) {
        ctx.addIssue({ code: "custom", path: ["addOns", index, "id"], message: "Duplicate add-on" });
      }
      addOnIds.add(addOn.id);
    });
  });

export const categorySchema = z.object({
  id: idSchema,
  name: z.string().trim().min(1, "Name is required").max(80),
  slug: slugSchema,
  description: z.string().trim().max(300).default(""),
  imageUrl: optionalUrl,
  displayOrder: z.number().int().min(0).max(100_000).default(0),
  isActive: z.boolean().default(true),
  isDemo: z.boolean().default(false),
});

// ---------------------------------------------------------------------------
// Business settings
// ---------------------------------------------------------------------------

/**
 * Bakery WhatsApp number. Accepts "98765 43210", "+91 98765 43210" or any
 * international number; stored normalised as "+919876543210".
 */
export const internationalPhoneSchema = z
  .string()
  .trim()
  .max(24)
  .refine(
    (value) => value === "" || normalizePhone(value) !== null,
    "Enter a 10-digit Indian mobile number (e.g. 98765 43210) or an international number starting with + and the country code",
  )
  .transform((value) => (value === "" ? "" : normalizePhone(value)!));

export const businessSettingsSchema = z.object({
  bakeryName: z.string().trim().min(1, "Bakery name is required").max(80),
  tagline: z.string().trim().max(120).default(""),
  logoUrl: optionalUrl,
  whatsappNumber: internationalPhoneSchema.default(""),
  contactEmail: z.union([z.literal(""), z.email("Enter a valid email")]).default(""),
  pickupAddress: optionalText(300),
  businessHours: z
    .array(
      z.object({
        label: z.string().trim().min(1, "Day label is required").max(40),
        value: z.string().trim().min(1, "Hours are required").max(60),
      }),
    )
    .max(10)
    .default([]),
  pickupEnabled: z.boolean().default(true),
  deliveryEnabled: z.boolean().default(true),
  pickupInfo: optionalText(400),
  deliveryInfo: optionalText(400),
  deliveryFee: z
    .object({
      mode: z.enum(["quote", "flat", "flat_free_above"]),
      feePaise: paiseSchema.default(0),
      freeAbovePaise: paiseSchema.default(0),
    })
    .default({ mode: "quote", feePaise: 0, freeAbovePaise: 0 }),
  minLeadTimeHours: z.number().int().min(0).max(24 * 60).default(24),
  orderingDays: z
    .array(z.number().int().min(0).max(6))
    .min(1, "Choose at least one ordering day")
    .max(7)
    .default([0, 1, 2, 3, 4, 5, 6]),
  maxAdvanceDays: z.number().int().min(1).max(365).default(60),
  timeSlots: z
    .array(z.string().trim().min(1).max(60))
    .min(1, "Add at least one time slot")
    .max(12)
    .default(["Any time"]),
  socialLinks: z
    .object({
      instagram: optionalUrl,
      facebook: optionalUrl,
      youtube: optionalUrl,
    })
    .default({ instagram: "", facebook: "", youtube: "" }),
  tax: z
    .object({
      enabled: z.boolean(),
      label: z.string().trim().max(20).default("GST"),
      ratePercent: z.number().min(0).max(50).default(0),
      inclusive: z.boolean().default(true),
    })
    .default({ enabled: false, label: "GST", ratePercent: 0, inclusive: true }),
  announcement: z
    .object({
      enabled: z.boolean(),
      text: optionalText(160),
      linkUrl: optionalText(300),
      linkLabel: optionalText(40),
    })
    .default({ enabled: false, text: "", linkUrl: "", linkLabel: "" }),
  story: z
    .object({
      heading: z.string().trim().max(80).default("Our story"),
      body: optionalText(2000),
    })
    .default({ heading: "Our story", body: "" }),
  testimonials: z
    .array(
      z.object({
        quote: z.string().trim().min(1).max(400),
        author: z.string().trim().min(1).max(80),
      }),
    )
    .max(12)
    .default([]),
});

// ---------------------------------------------------------------------------
// Customer inquiries
// ---------------------------------------------------------------------------

/**
 * Customer phone: accepts a 10-digit local mobile (prefixed with the default
 * country code) or an international number.
 */
export const customerPhoneSchema = z
  .string({ error: "Enter your WhatsApp number" })
  .trim()
  .min(1, "Enter your WhatsApp number")
  .max(24, "Phone number is too long")
  .refine((value) => /^\+?[\d\s().-]{8,22}$/.test(value), "Enter a valid phone number");

export const isoDateSchema = z
  .string({ error: "Choose a date" })
  .regex(/^\d{4}-\d{2}-\d{2}$/, "Choose a date");

export const basketItemInputSchema = z.object({
  productId: idSchema,
  variantId: idSchema.nullable(),
  addOnIds: z.array(idSchema).max(12).default([]),
  quantity: z.number().int().min(1).max(MAX_QUANTITY),
  inscription: z.string().trim().max(80).default(""),
});

export const fulfilmentSchema = z.enum(["pickup", "delivery"]);

export const orderInquiryInputSchema = z
  .object({
    items: z
      .array(basketItemInputSchema)
      .min(1, "Your basket is empty")
      .max(MAX_BASKET_LINES, "Too many items in one inquiry"),
    customerName: z
      .string({ error: "Enter your name" })
      .trim()
      .min(2, "Enter your name")
      .max(80, "Name is too long"),
    customerPhone: customerPhoneSchema,
    fulfilment: fulfilmentSchema,
    addressLine: z.string().trim().max(400, "Address is too long").default(""),
    postalCode: z.string().trim().max(12).default(""),
    preferredDate: isoDateSchema,
    timeSlot: z.string({ error: "Choose a time slot" }).trim().min(1, "Choose a time slot").max(60),
    instructions: z.string().trim().max(1000, "Please keep instructions under 1000 characters").default(""),
    consent: z.literal(true, { error: "Please agree to share your details with the bakery" }),
    /** Honeypot. Real visitors never see or fill this field. */
    website: z.string().max(0).default(""),
  })
  .superRefine((value, ctx) => {
    if (value.fulfilment === "delivery" && value.addressLine.trim().length < 8) {
      ctx.addIssue({ code: "custom", path: ["addressLine"], message: "Enter your delivery address" });
    }
  });

export const budgetRanges = [
  "Under ₹1,500",
  "₹1,500 – ₹3,000",
  "₹3,000 – ₹5,000",
  "₹5,000 – ₹10,000",
  "Above ₹10,000",
  "Not sure yet",
] as const;

export const occasions = [
  "Birthday",
  "Anniversary",
  "Wedding",
  "Baby shower",
  "Engagement",
  "Corporate event",
  "Festival",
  "Other",
] as const;

export const customCakeInquiryInputSchema = z.object({
  occasion: z.enum(occasions, { error: "Choose an occasion" }),
  servings: z.string({ error: "Tell us the approximate size" }).trim().min(1, "Tell us the approximate size").max(60),
  flavour: z.string().trim().max(120).default(""),
  design: z
    .string({ error: "Describe the design or theme" })
    .trim()
    .min(10, "Describe the design or theme (at least 10 characters)")
    .max(1500, "Please keep the description under 1500 characters"),
  preferredDate: isoDateSchema,
  budget: z.enum(budgetRanges, { error: "Choose a budget range" }),
  customerName: z.string({ error: "Enter your name" }).trim().min(2, "Enter your name").max(80),
  customerPhone: customerPhoneSchema,
  consent: z.literal(true, { error: "Please agree to share your details with the bakery" }),
  website: z.string().max(0).default(""),
});

export const inquiryStatusValues = ["pending", "confirmed", "declined", "completed", "cancelled"] as const;
export const inquiryStatusSchema = z.enum(inquiryStatusValues);

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

export type FieldErrors = Record<string, string>;

/** Flattens Zod issues into { "path.to.field": "first message" }. */
export function toFieldErrors(error: z.ZodError): FieldErrors {
  const errors: FieldErrors = {};
  for (const issue of error.issues) {
    const key = issue.path.map(String).join(".") || "_form";
    if (!errors[key]) errors[key] = issue.message;
  }
  return errors;
}
