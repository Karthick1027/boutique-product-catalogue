import type { Metadata } from "next";
import { Suspense } from "react";
import { AdminLoading, AdminPageHeader } from "@/components/admin/admin-page";
import { ProductForm } from "@/components/admin/product-form";
import { getAdminCategories, newProductId } from "@/lib/data/admin";

export const metadata: Metadata = { title: "Add product" };

export default function NewProductPage() {
  return (
    <>
      <AdminPageHeader title="Add product" description="New products appear on the storefront as soon as they're published." />
      <Suspense fallback={<AdminLoading label="Loading…" />}>
        <NewProductContent />
      </Suspense>
    </>
  );
}

async function NewProductContent() {
  const [categories, productId] = await Promise.all([getAdminCategories(), newProductId()]);
  return <ProductForm product={null} productId={productId} categories={categories} />;
}
