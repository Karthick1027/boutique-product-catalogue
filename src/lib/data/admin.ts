import "server-only";

import { defaultBusinessSettings } from "@/config/site";
import { adminDb } from "@/lib/firebase/admin";
import { plainDocument } from "@/lib/firebase/serialize";
import { requireAdmin } from "@/lib/security/session";
import { toIsoDateInZone } from "@/lib/dates";
import { businessSettingsSchema, categorySchema, inquiryStatusValues, productSchema } from "@/lib/validation/schemas";
import type { BusinessSettings, Category, CustomCakeInquiry, InquiryStatus, OrderInquiry, Product } from "@/types";

/**
 * Admin data access layer. Reads are never cached (the owner always sees fresh
 * data) and every function verifies the admin session itself, so a page that
 * forgets to check can't leak data.
 */

const byOrder = <T extends { displayOrder: number; name: string }>(a: T, b: T) => a.displayOrder - b.displayOrder || a.name.localeCompare(b.name);

export async function getAdminProducts(): Promise<{ products: Product[]; invalid: string[] }> {
  await requireAdmin();
  const snapshot = await adminDb().collection("products").get();
  const products: Product[] = [];
  const invalid: string[] = [];
  for (const doc of snapshot.docs) {
    const parsed = productSchema.safeParse({ ...plainDocument(doc.data()), id: doc.id });
    if (parsed.success) products.push(parsed.data);
    else invalid.push(doc.id);
  }
  return { products: products.sort(byOrder), invalid };
}

export async function getAdminProduct(id: string): Promise<Product | null> {
  await requireAdmin();
  const doc = await adminDb().collection("products").doc(id).get();
  if (!doc.exists) return null;
  const parsed = productSchema.safeParse({ ...plainDocument(doc.data() ?? {}), id: doc.id });
  return parsed.success ? parsed.data : null;
}

/** Reserves a stable ID for a new product so images can be uploaded before the first save. */
export async function newProductId(): Promise<string> {
  await requireAdmin();
  return adminDb().collection("products").doc().id;
}

export async function newCategoryId(): Promise<string> {
  await requireAdmin();
  return adminDb().collection("categories").doc().id;
}

export async function getAdminCategories(): Promise<Category[]> {
  await requireAdmin();
  const snapshot = await adminDb().collection("categories").get();
  return snapshot.docs
    .map((doc) => categorySchema.safeParse({ ...plainDocument(doc.data()), id: doc.id }))
    .flatMap((parsed) => (parsed.success ? [parsed.data] : []))
    .sort(byOrder);
}

export async function getAdminSettings(): Promise<{ settings: BusinessSettings; saved: boolean }> {
  await requireAdmin();
  const defaults = businessSettingsSchema.parse(defaultBusinessSettings);
  const doc = await adminDb().collection("settings").doc("public").get();
  if (!doc.exists) return { settings: defaults, saved: false };
  const parsed = businessSettingsSchema.safeParse({ ...defaults, ...plainDocument(doc.data() ?? {}) });
  return { settings: parsed.success ? parsed.data : defaults, saved: true };
}

function toStatus(value: unknown): InquiryStatus {
  return inquiryStatusValues.includes(value as InquiryStatus) ? (value as InquiryStatus) : "pending";
}

function toOrderInquiry(id: string, raw: Record<string, unknown>): OrderInquiry {
  const data = plainDocument(raw);
  return {
    id,
    reference: String(data.reference ?? ""),
    status: toStatus(data.status),
    createdAt: String(data.createdAt ?? ""),
    updatedAt: String(data.updatedAt ?? ""),
    customerName: String(data.customerName ?? ""),
    customerPhone: String(data.customerPhone ?? ""),
    fulfilment: data.fulfilment === "delivery" ? "delivery" : "pickup",
    addressLine: String(data.addressLine ?? ""),
    postalCode: String(data.postalCode ?? ""),
    preferredDate: String(data.preferredDate ?? ""),
    timeSlot: String(data.timeSlot ?? ""),
    instructions: String(data.instructions ?? ""),
    lines: Array.isArray(data.lines) ? (data.lines as OrderInquiry["lines"]) : [],
    totals: (data.totals as OrderInquiry["totals"]) ?? { subtotalPaise: 0, deliveryFeePaise: null, taxPaise: 0, totalPaise: 0 },
    ownerNote: String(data.ownerNote ?? ""),
  };
}

function toCustomInquiry(id: string, raw: Record<string, unknown>): CustomCakeInquiry {
  const data = plainDocument(raw);
  return {
    id,
    reference: String(data.reference ?? ""),
    status: toStatus(data.status),
    createdAt: String(data.createdAt ?? ""),
    updatedAt: String(data.updatedAt ?? ""),
    occasion: String(data.occasion ?? ""),
    servings: String(data.servings ?? ""),
    flavour: String(data.flavour ?? ""),
    design: String(data.design ?? ""),
    preferredDate: String(data.preferredDate ?? ""),
    budget: String(data.budget ?? ""),
    customerName: String(data.customerName ?? ""),
    customerPhone: String(data.customerPhone ?? ""),
    ownerNote: String(data.ownerNote ?? ""),
  };
}

export async function getOrderInquiries(status: InquiryStatus | null, limit = 50): Promise<OrderInquiry[]> {
  await requireAdmin();
  let query = adminDb().collection("orderInquiries").orderBy("createdAt", "desc");
  if (status) query = adminDb().collection("orderInquiries").where("status", "==", status).orderBy("createdAt", "desc");
  const snapshot = await query.limit(limit).get();
  return snapshot.docs.map((doc) => toOrderInquiry(doc.id, doc.data()));
}

export async function getCustomInquiries(status: InquiryStatus | null, limit = 50): Promise<CustomCakeInquiry[]> {
  await requireAdmin();
  let query = adminDb().collection("customCakeInquiries").orderBy("createdAt", "desc");
  if (status) query = adminDb().collection("customCakeInquiries").where("status", "==", status).orderBy("createdAt", "desc");
  const snapshot = await query.limit(limit).get();
  return snapshot.docs.map((doc) => toCustomInquiry(doc.id, doc.data()));
}

export type UpcomingRequest = {
  id: string;
  kind: "order" | "custom";
  reference: string;
  customerName: string;
  preferredDate: string;
  status: InquiryStatus;
  summary: string;
};

export async function getDashboard() {
  await requireAdmin();
  const db = adminDb();
  const today = toIsoDateInZone(new Date());
  const [products, categories, recentOrders, pendingOrders, pendingCustom, upcomingOrders, upcomingCustom] = await Promise.all([
    getAdminProducts(),
    getAdminCategories(),
    getOrderInquiries(null, 5),
    db.collection("orderInquiries").where("status", "==", "pending").count().get(),
    db.collection("customCakeInquiries").where("status", "==", "pending").count().get(),
    db.collection("orderInquiries").where("preferredDate", ">=", today).orderBy("preferredDate").limit(25).get(),
    db.collection("customCakeInquiries").where("preferredDate", ">=", today).orderBy("preferredDate").limit(25).get(),
  ]);

  const upcoming: UpcomingRequest[] = [
    ...upcomingOrders.docs.map((doc) => {
      const inquiry = toOrderInquiry(doc.id, doc.data());
      return {
        id: inquiry.id,
        kind: "order" as const,
        reference: inquiry.reference,
        customerName: inquiry.customerName,
        preferredDate: inquiry.preferredDate,
        status: inquiry.status,
        summary: inquiry.lines.map((line) => `${line.productName} × ${line.quantity}`).join(", "),
      };
    }),
    ...upcomingCustom.docs.map((doc) => {
      const inquiry = toCustomInquiry(doc.id, doc.data());
      return {
        id: inquiry.id,
        kind: "custom" as const,
        reference: inquiry.reference,
        customerName: inquiry.customerName,
        preferredDate: inquiry.preferredDate,
        status: inquiry.status,
        summary: `Custom cake · ${inquiry.occasion}`,
      };
    }),
  ]
    .filter((request) => request.status === "pending" || request.status === "confirmed")
    .sort((a, b) => a.preferredDate.localeCompare(b.preferredDate))
    .slice(0, 8);

  const live = products.products.filter((product) => product.isPublished);
  return {
    activeProducts: live.filter((product) => product.availability === "available").length,
    unavailableProducts: live.filter((product) => product.availability === "unavailable").length,
    draftProducts: products.products.length - live.length,
    totalCategories: categories.length,
    activeCategories: categories.filter((category) => category.isActive).length,
    pendingOrders: pendingOrders.data().count,
    pendingCustom: pendingCustom.data().count,
    recentOrders,
    upcoming,
    demoItems: products.products.filter((product) => product.isDemo).length + categories.filter((category) => category.isDemo).length,
  };
}
