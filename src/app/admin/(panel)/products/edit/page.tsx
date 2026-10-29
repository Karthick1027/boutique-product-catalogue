import type { Metadata } from "next";
import { Suspense } from "react";
import { AdminLoading, AdminPageHeader } from "@/components/admin/admin-page";
import { ProductForm } from "@/components/admin/product-form";
import { ButtonLink } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { getAdminCategories, getAdminProduct } from "@/lib/data/admin";
import { idSchema } from "@/lib/validation/schemas";

export const metadata: Metadata = { title: "Edit product" };

export default function EditProductPage({ searchParams }: PageProps<"/admin/products/edit">) {
  return (
    <>
      <AdminPageHeader title="Edit product" />
      <Suspense fallback={<AdminLoading label="Loading product…" />}>
        <EditProductContent searchParams={searchParams} />
      </Suspense>
    </>
  );
}

async function EditProductContent({ searchParams }: Pick<PageProps<"/admin/products/edit">, "searchParams">) {
  const { id } = await searchParams;
  const parsedId = idSchema.safeParse(typeof id === "string" ? id : "");
  const [product, categories] = await Promise.all([parsedId.success ? getAdminProduct(parsedId.data) : null, getAdminCategories()]);
  if (!product) {
    return (
      <EmptyState title="Product not found" action={<ButtonLink href="/admin/products">Back to products</ButtonLink>}>
        It may have been deleted.
      </EmptyState>
    );
  }
  return <ProductForm key={product.id + product.updatedAt} product={product} productId={product.id} categories={categories} />;
}
