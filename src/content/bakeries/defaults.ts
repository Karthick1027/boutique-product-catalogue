import type { BakeryInput } from "./types";

/**
 * Settings every bakery starts from. A bakery's own `settings` override any of
 * these. Empty values are intentional: the UI hides anything not configured,
 * and real business details are never guessed.
 */
export const defaultSettings: BakeryInput["settings"] = {
  logoUrl: "",
  /** International format, e.g. "+91 98765 43210". Empty = ordering is shown as unavailable. */
  whatsappNumber: "",
  contactEmail: "",
  /** Shown only when the bakery provides it, e.g. a pickup address or area. */
  pickupAddress: "",
  /** e.g. [{ label: "Tue – Sun", value: "10:00 am – 7:00 pm" }]. Empty = hidden. */
  businessHours: [],
  pickupEnabled: true,
  deliveryEnabled: true,
  pickupInfo: "Pickup details are shared on WhatsApp once your order is confirmed.",
  deliveryInfo: "Delivery availability and charges depend on your location and are confirmed on WhatsApp.",
  /** "quote" = confirmed on WhatsApp; "flat" = fixed fee; "flat_free_above" = fixed fee waived above a subtotal. */
  deliveryFee: { mode: "quote", feePaise: 0, freeAbovePaise: 0 },
  /** Minimum notice before the preferred date, in hours. */
  minLeadTimeHours: 24,
  /** Days of the week orders can be scheduled for (0 = Sunday … 6 = Saturday). */
  orderingDays: [0, 1, 2, 3, 4, 5, 6],
  /** How far ahead customers may request a date. */
  maxAdvanceDays: 60,
  timeSlots: ["Morning (10 am – 1 pm)", "Afternoon (1 pm – 5 pm)", "Evening (5 pm – 8 pm)"],
  socialLinks: { instagram: "", facebook: "", youtube: "" },
  /** inclusive = catalogue prices already include tax. */
  tax: { enabled: false, label: "GST", ratePercent: 0, inclusive: true },
  announcement: { enabled: false, text: "", linkUrl: "", linkLabel: "" },
  story: {
    heading: "Our story",
    body: "This space is for the bakery's own story — who bakes, what inspires the menu and what makes each order special.",
  },
  /** Genuine customer testimonials only. The section is hidden while empty. */
  testimonials: [],
};
