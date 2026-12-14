import type { z } from "zod";
import type { businessSettingsSchema } from "@/lib/validation/schemas";
import type { Category, Product } from "@/types";

/**
 * Brand colours. Each one is optional: unset colours keep the default warm
 * artisan palette from globals.css. Lighter and darker shades are derived
 * automatically, so a bakery only picks the main colours.
 */
export type BakeryTheme = {
  /** Buttons, headings, navigation (default forest green #354b3a). */
  primary?: string;
  /** Soft backgrounds, chips and borders (default sage #78866b). */
  secondary?: string;
  /** Highlights, the main WhatsApp button and focus rings (default terracotta #c96d4a). */
  accent?: string;
  /** Page background (default ivory #faf6ef). */
  background?: string;
  /** Cards and panels on the background (default cream #f3ebdf). */
  surface?: string;
  /** Body text (default espresso #34251f). */
  text?: string;
};

export type HomeContent = {
  hero: { eyebrow: string; headline: string; body: string; primaryCta: string; secondaryCta: string };
  orderingSteps: { title: string; body: string }[];
  customCakeBanner: { eyebrow: string; heading: string; body: string; cta: string };
  faqs: { question: string; answer: string }[];
};

export type BakeryPaymentMethods = {
  /** Public merchant QR issued by the bakery's payment provider. */
  upiQrImage?: { src: `/images/${string}`; width: number; height: number };
  /** Payment methods the bakery has confirmed it accepts. */
  other?: readonly string[];
};

/** What a bakery's folder in src/content/bakeries provides. */
export type BakeryInput = {
  /** Stable ID used to choose the bakery at build time (NEXT_PUBLIC_BAKERY_ID). Lowercase letters, numbers, hyphens. */
  id: string;
  brand: { name: string; shortName: string; tagline: string; description: string };
  /**
   * Business settings: name, WhatsApp number for orders, contact details,
   * hours, pickup/delivery, lead time, time slots, story, testimonials…
   * Anything left out uses the defaults in defaults.ts. Validated at build time.
   */
  settings: Partial<z.input<typeof businessSettingsSchema>>;
  theme?: BakeryTheme;
  /** Photo in public/images, or src "" for the illustrated cake. `position` keeps the subject in view when cropped. */
  heroImage: { src: string; alt: string; position?: string };
  customCakeImage?: string;
  paymentMethods?: BakeryPaymentMethods;
  home: HomeContent;
  categories: Category[];
  products: Product[];
};

export type Bakery = Omit<BakeryInput, "settings"> & { settings: z.output<typeof businessSettingsSchema> };
