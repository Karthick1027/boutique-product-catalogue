import type { z } from "zod";
import type {
  addOnSchema,
  basketItemInputSchema,
  businessSettingsSchema,
  categorySchema,
  customCakeInquiryInputSchema,
  dietaryLabelSchema,
  fulfilmentSchema,
  inquiryStatusSchema,
  orderInquiryInputSchema,
  productSchema,
  variantSchema,
} from "@/lib/validation/schemas";

export type Variant = z.output<typeof variantSchema>;
export type AddOn = z.output<typeof addOnSchema>;
export type DietaryLabel = z.output<typeof dietaryLabelSchema>;
export type Product = z.output<typeof productSchema>;
export type Category = z.output<typeof categorySchema>;
export type BusinessSettings = z.output<typeof businessSettingsSchema>;
export type BasketItemInput = z.output<typeof basketItemInputSchema>;
export type OrderInquiryInput = z.output<typeof orderInquiryInputSchema>;
export type CustomCakeInquiryInput = z.output<typeof customCakeInquiryInputSchema>;
export type Fulfilment = z.output<typeof fulfilmentSchema>;
export type InquiryStatus = z.output<typeof inquiryStatusSchema>;

/** "demo" = the catalogue still contains labelled sample products; "static" = the bakery's real menu. */
export type DataSource = "demo" | "static";

export type Catalog = {
  source: DataSource;
  categories: Category[];
  products: Product[];
};

/** A priced line, computed from the live catalogue. */
export type PricedLine = {
  productId: string;
  productName: string;
  productSlug: string;
  variantId: string | null;
  variantLabel: string | null;
  addOns: { id: string; label: string; pricePaise: number }[];
  inscription: string;
  quantity: number;
  unitPricePaise: number;
  lineTotalPaise: number;
};

export type OrderTotals = {
  subtotalPaise: number;
  /** null = to be confirmed by the bakery. */
  deliveryFeePaise: number | null;
  /** Tax added on top of prices; 0 when tax is inclusive or disabled. */
  taxPaise: number;
  /** Estimated total; excludes the delivery fee when it is to be confirmed. */
  totalPaise: number;
};

export type InquiryRecord = {
  id: string;
  reference: string;
  status: InquiryStatus;
  createdAt: string;
  updatedAt: string;
};

export type OrderInquiry = InquiryRecord & {
  customerName: string;
  customerPhone: string;
  fulfilment: Fulfilment;
  addressLine: string;
  postalCode: string;
  preferredDate: string;
  timeSlot: string;
  instructions: string;
  /** Price snapshot at the time of the inquiry. */
  lines: PricedLine[];
  totals: OrderTotals;
  ownerNote: string;
};

export type CustomCakeInquiry = InquiryRecord & {
  occasion: string;
  servings: string;
  flavour: string;
  design: string;
  preferredDate: string;
  budget: string;
  customerName: string;
  customerPhone: string;
  ownerNote: string;
};

export type ActionResult<T = undefined> =
  | { ok: true; data: T; message?: string }
  | { ok: false; error: string; fieldErrors?: Record<string, string> };
