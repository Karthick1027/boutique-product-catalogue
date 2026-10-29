import type { Metadata } from "next";
import { Suspense } from "react";
import { AdminLoading, AdminPageHeader } from "@/components/admin/admin-page";
import { CategoryManager } from "@/components/admin/category-manager";
import { getAdminCategories, getAdminProducts, newCategoryId } from "@/lib/data/admin";

export const metadata: Metadata = { title: "Categories" };

export default function AdminCategoriesPage() {
  return (
    <>
      <AdminPageHeader
        title="Categories"
        description="Organise your menu. Hidden categories (and their products) are removed from the storefront until you activate them again."
      />
      <Suspense fallback={<AdminLoading label="Loading categories…" />}>
        <CategoriesContent />
      </Suspense>
    </>
  );
}

async function CategoriesContent() {
  // The reserved ID lets an image be uploaded before a new category is first saved.
  const [categories, { products }, reservedId] = await Promise.all([getAdminCategories(), getAdminProducts(), newCategoryId()]);
  const productCounts: Record<string, number> = {};
  for (const product of products) productCounts[product.categoryId] = (productCounts[product.categoryId] ?? 0) + 1;
  return <CategoryManager categories={categories} productCounts={productCounts} newCategoryId={reservedId} />;
}
