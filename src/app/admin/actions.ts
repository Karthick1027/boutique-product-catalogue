"use server";

import { FieldValue } from "firebase-admin/firestore";
import { refresh, revalidatePath, updateTag } from "next/cache";
import { isLibraryImage } from "@/content/image-library";
import { CATALOG_TAG, SETTINGS_TAG } from "@/lib/data/catalog";
import { adminBucket, adminDb, storagePathFromUrl } from "@/lib/firebase/admin";
import { isStorageEnabled } from "@/lib/firebase/env";
import { assertAdmin, NotAuthorizedError } from "@/lib/security/session";
import {
  businessSettingsSchema,
  categorySchema,
  idSchema,
  inquiryStatusSchema,
  productSchema,
  toFieldErrors,
} from "@/lib/validation/schemas";
import type { ActionResult } from "@/types";

/**
 * Admin mutations. Each action re-verifies the admin session (never trusting
 * the UI), validates input with the shared schemas and refreshes the cached
 * storefront data it affects.
 */

async function run<T>(task: () => Promise<ActionResult<T>>): Promise<ActionResult<T>> {
  try {
    await assertAdmin();
    return await task();
  } catch (error) {
    if (error instanceof NotAuthorizedError) return { ok: false, error: error.message };
    console.error("Admin action failed", error);
    return { ok: false, error: "Something went wrong. Please try again." };
  }
}

/**
 * Product pages are generated on demand and cached per URL. Besides the
 * catalogue tag, discard each affected page so a URL that was visited before
 * the product existed (or under an old slug) never keeps serving stale content.
 */
function refreshProductPages(...slugs: (string | undefined)[]) {
  updateTag(CATALOG_TAG);
  for (const slug of new Set(slugs.filter((value): value is string => Boolean(value)))) {
    revalidatePath(`/products/${slug}`);
  }
}

/** Only this project's uploads or the images bundled with the site; never arbitrary URLs. */
const isAllowedImage = (url: string) => isLibraryImage(url) || storagePathFromUrl(url) !== null;
const IMAGE_SOURCE_ERROR = "Images must be uploaded through the dashboard or chosen from the site images.";

async function deleteUnreferencedImages(prefix: string, keep: string[]) {
  if (!isStorageEnabled) return;
  const keepPaths = new Set(keep.map(storagePathFromUrl).filter(Boolean));
  try {
    const [files] = await adminBucket().getFiles({ prefix });
    await Promise.all(files.filter((file) => !keepPaths.has(file.name)).map((file) => file.delete({ ignoreNotFound: true })));
  } catch (error) {
    // Orphaned images waste a little storage but never break the catalogue.
    console.warn(`Image cleanup skipped for ${prefix}`, error);
  }
}

// ---------------------------------------------------------------------------
// Products
// ---------------------------------------------------------------------------

export async function saveProduct(input: unknown, productId: string, isNew: boolean): Promise<ActionResult<{ id: string; slug: string }>> {
  return run(async () => {
    const id = idSchema.safeParse(productId);
    if (!id.success) return { ok: false, error: "Invalid product." };
    const parsed = productSchema.safeParse({ ...(input as object), id: id.data, createdAt: "", updatedAt: "" });
    if (!parsed.success) {
      return { ok: false, error: "Please fix the highlighted fields.", fieldErrors: toFieldErrors(parsed.error) };
    }
    const product = parsed.data;
    if (!product.imageUrls.every(isAllowedImage)) {
      return { ok: false, error: IMAGE_SOURCE_ERROR };
    }

    const db = adminDb();
    const [category, slugClash] = await Promise.all([
      db.collection("categories").doc(product.categoryId).get(),
      db.collection("products").where("slug", "==", product.slug).limit(2).get(),
    ]);
    if (!category.exists) return { ok: false, error: "Choose a category.", fieldErrors: { categoryId: "Choose a category" } };
    if (slugClash.docs.some((doc) => doc.id !== product.id)) {
      return { ok: false, error: "Another product already uses this URL slug.", fieldErrors: { slug: "This slug is already in use" } };
    }

    const { id: _id, createdAt: _createdAt, updatedAt: _updatedAt, ...data } = product;
    const ref = db.collection("products").doc(product.id);
    let previousSlug: string | undefined;
    if (isNew) {
      await ref.create({ ...data, createdAt: FieldValue.serverTimestamp(), updatedAt: FieldValue.serverTimestamp() });
    } else {
      const existing = await ref.get();
      if (!existing.exists) return { ok: false, error: "This product no longer exists." };
      previousSlug = existing.get("slug");
      await ref.set({
        ...data,
        createdAt: existing.get("createdAt") ?? FieldValue.serverTimestamp(),
        updatedAt: FieldValue.serverTimestamp(),
      });
    }
    await deleteUnreferencedImages(`catalog/products/${product.id}/`, product.imageUrls);
    refreshProductPages(product.slug, previousSlug);
    return { ok: true, data: { id: product.id, slug: product.slug }, message: isNew ? "Product created." : "Changes saved." };
  });
}

export async function deleteProduct(productId: string): Promise<ActionResult> {
  return run(async () => {
    const id = idSchema.safeParse(productId);
    if (!id.success) return { ok: false, error: "Invalid product." };
    const ref = adminDb().collection("products").doc(id.data);
    const slug = (await ref.get()).get("slug") as string | undefined;
    await ref.delete();
    await deleteUnreferencedImages(`catalog/products/${id.data}/`, []);
    refreshProductPages(slug);
    refresh();
    return { ok: true, data: undefined, message: "Product deleted." };
  });
}

const flagKeys = ["availability", "isFeatured", "isPublished"] as const;

export async function updateProductFlags(
  productId: string,
  flags: Partial<{ availability: "available" | "unavailable"; isFeatured: boolean; isPublished: boolean }>,
): Promise<ActionResult> {
  return run(async () => {
    const id = idSchema.safeParse(productId);
    if (!id.success) return { ok: false, error: "Invalid product." };
    const update: Record<string, unknown> = {};
    for (const key of flagKeys) {
      const value = flags[key];
      if (value === undefined) continue;
      if (key === "availability" ? value === "available" || value === "unavailable" : typeof value === "boolean") update[key] = value;
    }
    if (Object.keys(update).length === 0) return { ok: false, error: "Nothing to update." };
    const ref = adminDb().collection("products").doc(id.data);
    await ref.update({ ...update, updatedAt: FieldValue.serverTimestamp() });
    refreshProductPages((await ref.get()).get("slug"));
    refresh();
    return { ok: true, data: undefined, message: "Product updated." };
  });
}

// ---------------------------------------------------------------------------
// Categories
// ---------------------------------------------------------------------------

export async function saveCategory(input: unknown, categoryId: string, isNew: boolean): Promise<ActionResult<{ id: string }>> {
  return run(async () => {
    const id = idSchema.safeParse(categoryId);
    if (!id.success) return { ok: false, error: "Invalid category." };
    const db = adminDb();
    const ref = db.collection("categories").doc(id.data);
    const parsed = categorySchema.safeParse({ ...(input as object), id: ref.id });
    if (!parsed.success) return { ok: false, error: "Please fix the highlighted fields.", fieldErrors: toFieldErrors(parsed.error) };
    const category = parsed.data;
    if (category.imageUrl && !isAllowedImage(category.imageUrl)) {
      return { ok: false, error: IMAGE_SOURCE_ERROR };
    }
    const clash = await db.collection("categories").where("slug", "==", category.slug).limit(2).get();
    if (clash.docs.some((doc) => doc.id !== ref.id)) {
      return { ok: false, error: "Another category already uses this slug.", fieldErrors: { slug: "This slug is already in use" } };
    }
    const { id: _id, displayOrder: _displayOrder, ...data } = category;
    if (isNew) {
      const count = (await db.collection("categories").count().get()).data().count;
      await ref.create({ ...data, displayOrder: count, createdAt: FieldValue.serverTimestamp(), updatedAt: FieldValue.serverTimestamp() });
    } else {
      const existing = await ref.get();
      if (!existing.exists) return { ok: false, error: "This category no longer exists." };
      // Order is managed by moveCategory; keep the stored position.
      await ref.set({ ...data, updatedAt: FieldValue.serverTimestamp() }, { merge: true });
    }
    await deleteUnreferencedImages(`catalog/categories/${ref.id}/`, category.imageUrl ? [category.imageUrl] : []);
    updateTag(CATALOG_TAG);
    refresh();
    return { ok: true, data: { id: ref.id }, message: isNew ? "Category created." : "Category saved." };
  });
}

export async function deleteCategory(categoryId: string): Promise<ActionResult> {
  return run(async () => {
    const id = idSchema.safeParse(categoryId);
    if (!id.success) return { ok: false, error: "Invalid category." };
    const db = adminDb();
    const inUse = (await db.collection("products").where("categoryId", "==", id.data).count().get()).data().count;
    if (inUse > 0) {
      return {
        ok: false,
        error: `This category still has ${inUse} ${inUse === 1 ? "product" : "products"}. Move or delete ${inUse === 1 ? "it" : "them"} first, or deactivate the category instead.`,
      };
    }
    await db.collection("categories").doc(id.data).delete();
    await deleteUnreferencedImages(`catalog/categories/${id.data}/`, []);
    updateTag(CATALOG_TAG);
    refresh();
    return { ok: true, data: undefined, message: "Category deleted." };
  });
}

export async function setCategoryActive(categoryId: string, isActive: boolean): Promise<ActionResult> {
  return run(async () => {
    const id = idSchema.safeParse(categoryId);
    if (!id.success || typeof isActive !== "boolean") return { ok: false, error: "Invalid category." };
    await adminDb().collection("categories").doc(id.data).update({ isActive, updatedAt: FieldValue.serverTimestamp() });
    updateTag(CATALOG_TAG);
    refresh();
    return { ok: true, data: undefined, message: isActive ? "Category activated." : "Category hidden from the menu." };
  });
}

export async function moveCategory(categoryId: string, direction: "up" | "down"): Promise<ActionResult> {
  return run(async () => {
    const db = adminDb();
    const snapshot = await db.collection("categories").get();
    const ordered = snapshot.docs
      .map((doc) => ({ id: doc.id, order: Number(doc.get("displayOrder") ?? 0), name: String(doc.get("name") ?? "") }))
      .sort((a, b) => a.order - b.order || a.name.localeCompare(b.name));
    const index = ordered.findIndex((category) => category.id === categoryId);
    const target = direction === "up" ? index - 1 : index + 1;
    if (index === -1 || target < 0 || target >= ordered.length) return { ok: false, error: "Can't move this category further." };
    [ordered[index], ordered[target]] = [ordered[target]!, ordered[index]!];
    const batch = db.batch();
    ordered.forEach((category, position) => batch.update(db.collection("categories").doc(category.id), { displayOrder: position }));
    await batch.commit();
    updateTag(CATALOG_TAG);
    refresh();
    return { ok: true, data: undefined };
  });
}

// ---------------------------------------------------------------------------
// Settings
// ---------------------------------------------------------------------------

export async function saveSettings(input: unknown): Promise<ActionResult> {
  return run(async () => {
    const parsed = businessSettingsSchema.safeParse(input);
    if (!parsed.success) return { ok: false, error: "Please fix the highlighted fields.", fieldErrors: toFieldErrors(parsed.error) };
    if (parsed.data.logoUrl && !isAllowedImage(parsed.data.logoUrl)) {
      return { ok: false, error: "The logo must be uploaded through the dashboard or chosen from the site images." };
    }
    await adminDb().collection("settings").doc("public").set({ ...parsed.data, updatedAt: FieldValue.serverTimestamp() });
    updateTag(SETTINGS_TAG);
    refresh();
    return { ok: true, data: undefined, message: "Settings saved." };
  });
}

// ---------------------------------------------------------------------------
// Inquiries
// ---------------------------------------------------------------------------

const inquiryCollections = { order: "orderInquiries", custom: "customCakeInquiries" } as const;

export async function updateInquiry(
  kind: "order" | "custom",
  inquiryId: string,
  changes: { status: string; ownerNote: string },
): Promise<ActionResult> {
  return run(async () => {
    const id = idSchema.safeParse(inquiryId);
    const status = inquiryStatusSchema.safeParse(changes.status);
    const collection = inquiryCollections[kind];
    if (!id.success || !status.success || !collection) return { ok: false, error: "Invalid update." };
    const ownerNote = String(changes.ownerNote ?? "").trim().slice(0, 1000);
    await adminDb().collection(collection).doc(id.data).update({ status: status.data, ownerNote, updatedAt: FieldValue.serverTimestamp() });
    refresh();
    return { ok: true, data: undefined, message: "Inquiry updated." };
  });
}

export async function deleteInquiry(kind: "order" | "custom", inquiryId: string): Promise<ActionResult> {
  return run(async () => {
    const id = idSchema.safeParse(inquiryId);
    const collection = inquiryCollections[kind];
    if (!id.success || !collection) return { ok: false, error: "Invalid inquiry." };
    await adminDb().collection(collection).doc(id.data).delete();
    refresh();
    return { ok: true, data: undefined, message: "Inquiry deleted." };
  });
}

// ---------------------------------------------------------------------------
// Demo content
// ---------------------------------------------------------------------------

/** Removes every seeded sample product and category (records flagged isDemo). */
export async function removeDemoContent(): Promise<ActionResult<{ removed: number }>> {
  return run(async () => {
    const db = adminDb();
    const [products, categories] = await Promise.all([
      db.collection("products").where("isDemo", "==", true).get(),
      db.collection("categories").where("isDemo", "==", true).get(),
    ]);
    const remainingInDemoCategories = await Promise.all(
      categories.docs.map(async (doc) => {
        const all = await db.collection("products").where("categoryId", "==", doc.id).get();
        return all.docs.filter((product) => product.get("isDemo") !== true).length;
      }),
    );
    const batch = db.batch();
    products.docs.forEach((doc) => batch.delete(doc.ref));
    // Keep sample categories that now hold real products, but mark them as real.
    categories.docs.forEach((doc, index) =>
      remainingInDemoCategories[index] ? batch.update(doc.ref, { isDemo: false }) : batch.delete(doc.ref),
    );
    await batch.commit();
    updateTag(CATALOG_TAG);
    refresh();
    return { ok: true, data: { removed: products.size + categories.size }, message: "Sample content removed." };
  });
}
