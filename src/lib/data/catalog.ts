import "server-only";

import { cacheLife, cacheTag } from "next/cache";
import { defaultBusinessSettings } from "@/config/site";
import { demoCategories, demoProducts } from "@/content/demo-catalog";
import { adminDb } from "@/lib/firebase/admin";
import { isFirebaseConfigured } from "@/lib/firebase/env";
import { plainDocument } from "@/lib/firebase/serialize";
import { businessSettingsSchema, categorySchema, productSchema } from "@/lib/validation/schemas";
import type { BusinessSettings, Catalog, Category, Product } from "@/types";

/** Cache tags invalidated by admin mutations. */
export const CATALOG_TAG = "catalog";
export const SETTINGS_TAG = "settings";

const byDisplayOrder = <T extends { displayOrder: number; name: string }>(a: T, b: T) =>
  a.displayOrder - b.displayOrder || a.name.localeCompare(b.name);

/**
 * Public catalogue: active categories and published products only. Cached and
 * shared by all visitors; admin changes invalidate it immediately via updateTag.
 */
export async function getCatalog(): Promise<Catalog> {
  "use cache";
  cacheLife("hours");
  cacheTag(CATALOG_TAG);

  if (!isFirebaseConfigured) {
    return { source: "demo", categories: demoCategories, products: demoProducts };
  }

  const db = adminDb();
  const [categorySnap, productSnap] = await Promise.all([
    db.collection("categories").where("isActive", "==", true).get(),
    db.collection("products").where("isPublished", "==", true).get(),
  ]).catch((error: unknown) => {
    throw new Error(
      "Could not read the catalogue from Firestore. Pages are prerendered at build time, so the build environment needs " +
        "Firestore read access (see docs/DEPLOYMENT.md), and locally the emulators must be running.",
      { cause: error },
    );
  });

  const categories: Category[] = [];
  for (const doc of categorySnap.docs) {
    const parsed = categorySchema.safeParse({ ...plainDocument(doc.data()), id: doc.id });
    if (parsed.success) categories.push(parsed.data);
    else console.warn(`Skipping invalid category ${doc.id}`, parsed.error.issues[0]?.message);
  }
  const activeCategoryIds = new Set(categories.map((category) => category.id));

  const products: Product[] = [];
  for (const doc of productSnap.docs) {
    const parsed = productSchema.safeParse({ ...plainDocument(doc.data()), id: doc.id });
    if (!parsed.success) {
      console.warn(`Skipping invalid product ${doc.id}`, parsed.error.issues[0]?.message);
      continue;
    }
    // Products in a deactivated category are hidden with it.
    if (activeCategoryIds.has(parsed.data.categoryId)) products.push(parsed.data);
  }

  return {
    source: "firestore",
    categories: categories.sort(byDisplayOrder),
    products: products.sort(byDisplayOrder),
  };
}

export async function getProductBySlug(slug: string): Promise<Product | null> {
  const catalog = await getCatalog();
  return catalog.products.find((product) => product.slug === slug) ?? null;
}

/** Public business settings, merged over the defaults in src/config/site.ts. */
export async function getSettings(): Promise<BusinessSettings> {
  "use cache";
  cacheLife("hours");
  cacheTag(SETTINGS_TAG);

  const defaults = businessSettingsSchema.parse(defaultBusinessSettings);
  if (!isFirebaseConfigured) return defaults;

  const snapshot = await adminDb().collection("settings").doc("public").get();
  if (!snapshot.exists) return defaults;
  const stored = plainDocument(snapshot.data() ?? {});
  const parsed = businessSettingsSchema.safeParse({ ...defaults, ...stored });
  if (!parsed.success) {
    console.warn("Stored settings are invalid; using defaults.", parsed.error.issues[0]?.message);
    return defaults;
  }
  // A number saved in the dashboard wins; otherwise fall back to the env default.
  return { ...parsed.data, whatsappNumber: parsed.data.whatsappNumber || defaults.whatsappNumber };
}
