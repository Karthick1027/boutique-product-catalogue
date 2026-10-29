/**
 * Central brand and site configuration.
 *
 * Change the bakery's name, tagline and default ordering rules here. Values the
 * owner edits in Admin → Settings (stored in Firestore) override the defaults
 * below at runtime, so this file only needs editing for branding or when the
 * site runs without Firebase.
 *
 * Do not put real business details here unless the bakery has confirmed them.
 * Empty values are intentional: the UI hides anything that is not configured.
 */

export const brand = {
  /** Temporary text-based brand name. Rename freely. */
  name: "The Little Oven",
  shortName: "Little Oven",
  tagline: "Handcrafted treats, made with love.",
  description:
    "Freshly prepared cakes, pastries, cookies and baked treats from a home bakery. Browse the menu and send your order on WhatsApp.",
  /** Prefix for order inquiry reference codes, e.g. LO-7K3D9Q. */
  referencePrefix: "LO",
} as const;

function readEnv(value: string | undefined): string {
  return value?.trim() ?? "";
}

/** Vercel sets this automatically for Next.js projects, e.g. "my-bakery.vercel.app". */
const vercelProductionHost = readEnv(process.env.NEXT_PUBLIC_VERCEL_PROJECT_PRODUCTION_URL);

export const site = {
  /**
   * Domain used for canonical URLs and the sitemap. NEXT_PUBLIC_SITE_URL wins
   * (set it once a custom domain is connected); on Vercel it otherwise falls
   * back to the project's production URL.
   */
  url: (
    readEnv(process.env.NEXT_PUBLIC_SITE_URL) ||
    (vercelProductionHost ? `https://${vercelProductionHost}` : "http://localhost:3000")
  ).replace(/\/$/, ""),
  /** Only "production" may be indexed by search engines. */
  isProduction: readEnv(process.env.NEXT_PUBLIC_SITE_ENV) === "production",
  locale: "en-IN",
  currency: "INR",
  /** Country calling code used when a customer types a 10-digit local number. */
  defaultCountryCode: "91",
  timeZone: "Asia/Kolkata",
} as const;

/**
 * Defaults for owner-editable business settings. Every value here can be
 * changed in Admin → Settings once Firebase is connected.
 */
export const defaultBusinessSettings = {
  bakeryName: brand.name,
  tagline: brand.tagline,
  logoUrl: "",
  /** International format, e.g. +91XXXXXXXXXX. Never guessed. */
  whatsappNumber: readEnv(process.env.NEXT_PUBLIC_BAKERY_WHATSAPP_NUMBER),
  contactEmail: readEnv(process.env.NEXT_PUBLIC_BAKERY_CONTACT_EMAIL),
  /** Shown only when the bakery provides it, e.g. a pickup address or area. */
  pickupAddress: "",
  /** e.g. [{ label: "Tue – Sun", value: "10:00 am – 7:00 pm" }]. Empty = hidden. */
  businessHours: [] as { label: string; value: string }[],
  pickupEnabled: true,
  deliveryEnabled: true,
  pickupInfo: "Pickup details are shared on WhatsApp once your order is confirmed.",
  deliveryInfo:
    "Delivery availability and charges depend on your location and are confirmed on WhatsApp.",
  deliveryFee: {
    /** "quote" = confirmed on WhatsApp; "flat" = fixed fee; "flat_free_above" = fixed fee waived above a subtotal. */
    mode: "quote" as "quote" | "flat" | "flat_free_above",
    feePaise: 0,
    freeAbovePaise: 0,
  },
  /** Minimum notice before the preferred date, in hours. */
  minLeadTimeHours: 24,
  /** Days of the week orders can be scheduled for (0 = Sunday … 6 = Saturday). */
  orderingDays: [0, 1, 2, 3, 4, 5, 6],
  /** How far ahead customers may request a date. */
  maxAdvanceDays: 60,
  /** Generic default windows; replace with the bakery's real slots in Admin → Settings. */
  timeSlots: ["Morning (10 am – 1 pm)", "Afternoon (1 pm – 5 pm)", "Evening (5 pm – 8 pm)"],
  socialLinks: {
    instagram: "",
    facebook: "",
    youtube: "",
  },
  tax: {
    enabled: false,
    label: "GST",
    ratePercent: 0,
    /** true = catalogue prices already include tax. */
    inclusive: true,
  },
  announcement: {
    enabled: false,
    text: "",
    linkUrl: "",
    linkLabel: "",
  },
  story: {
    heading: "Our story",
    body: "This space is for the bakery's own story — who bakes, what inspires the menu and what makes each order special. Edit it in Admin → Settings.",
  },
  /** Genuine customer testimonials only. The section is hidden while empty. */
  testimonials: [] as { quote: string; author: string }[],
};

export type DefaultBusinessSettings = typeof defaultBusinessSettings;

/**
 * Hero photo in /public. Leave `src` empty to show the illustrated cake instead.
 * `position` keeps the subject in view when the arch frame crops the photo.
 */
export const heroImage = {
  src: "/images/hero-cake.png" as string,
  alt: "A two-tier vanilla celebration cake decorated with piped cream, fresh strawberries and raspberries",
  position: "64% center",
};
