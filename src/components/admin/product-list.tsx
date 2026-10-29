"use client";

import { Eye, Pencil, Star, Trash2 } from "lucide-react";
import Link from "next/link";
import { useState, useTransition } from "react";
import { deleteProduct, updateProductFlags } from "@/app/admin/actions";
import { ProductImage } from "@/components/products/product-image";
import { Badge } from "@/components/ui/badge";
import { buttonClasses } from "@/components/ui/button";
import { cn } from "@/lib/cn";
import { formatPrice } from "@/lib/money";
import { getDisplayPrice } from "@/lib/pricing";
import type { Category, Product } from "@/types";
import { ConfirmDialog } from "./confirm-dialog";
import { useToast } from "./toast";

type Props = { products: Product[]; categories: Category[] };

export function ProductList({ products, categories }: Props) {
  const categoryById = new Map(categories.map((category) => [category.id, category]));
  const [toDelete, setToDelete] = useState<Product | null>(null);
  const [pending, startTransition] = useTransition();
  const [busyId, setBusyId] = useState<string | null>(null);
  const { notify } = useToast();

  function setFlags(product: Product, flags: Parameters<typeof updateProductFlags>[1]) {
    setBusyId(product.id);
    startTransition(async () => {
      const result = await updateProductFlags(product.id, flags);
      notify(result.ok ? "success" : "error", result.ok ? `${product.name} updated.` : result.error);
      setBusyId(null);
    });
  }

  function availabilityToggle(product: Product, compact = false) {
    const available = product.availability === "available";
    return (
      <label className={cn("inline-flex min-h-11 cursor-pointer items-center gap-2 text-sm", compact && "min-h-10")}>
        <input
          type="checkbox"
          role="switch"
          checked={available}
          disabled={busyId === product.id}
          onChange={() => setFlags(product, { availability: available ? "unavailable" : "available" })}
          aria-label={`${product.name} available to order`}
          className="peer sr-only"
        />
        <span
          aria-hidden="true"
          className="relative h-6 w-10 shrink-0 rounded-full bg-line-strong transition-colors peer-checked:bg-forest peer-focus-visible:outline-3 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-terracotta-deep after:absolute after:left-0.5 after:top-0.5 after:size-5 after:rounded-full after:bg-white after:shadow after:transition-transform peer-checked:after:translate-x-4"
        />
        <span aria-hidden="true">{available ? "Available" : "Unavailable"}</span>
      </label>
    );
  }

  function featuredButton(product: Product) {
    return (
      <button
        type="button"
        onClick={() => setFlags(product, { isFeatured: !product.isFeatured })}
        disabled={busyId === product.id}
        aria-pressed={product.isFeatured}
        className="inline-flex size-11 items-center justify-center rounded-full hover:bg-sage-50"
        aria-label={product.isFeatured ? `Remove ${product.name} from featured` : `Feature ${product.name}`}
        title={product.isFeatured ? "Featured" : "Not featured"}
      >
        <Star className={cn("size-5", product.isFeatured ? "fill-terracotta text-terracotta-deep" : "text-muted")} aria-hidden="true" />
      </button>
    );
  }

  function actions(product: Product) {
    return (
      <div className="flex items-center gap-1">
        <Link href={`/admin/products/edit?id=${product.id}`} className={buttonClasses("secondary", "sm")} aria-label={`Edit ${product.name}`}>
          <Pencil className="size-4" aria-hidden="true" />
          Edit
        </Link>
        {product.isPublished && (
          <Link
            href={`/products/${product.slug}`}
            target="_blank"
            className="inline-flex size-11 items-center justify-center rounded-full text-muted hover:bg-sage-50 hover:text-espresso"
            aria-label={`View ${product.name} on the storefront`}
          >
            <Eye className="size-4.5" aria-hidden="true" />
          </Link>
        )}
        <button
          type="button"
          onClick={() => setToDelete(product)}
          className="inline-flex size-11 items-center justify-center rounded-full text-danger hover:bg-danger-50"
          aria-label={`Delete ${product.name}`}
        >
          <Trash2 className="size-4.5" aria-hidden="true" />
        </button>
      </div>
    );
  }

  function statusBadges(product: Product) {
    return (
      <span className="flex flex-wrap gap-1">
        {!product.isPublished && <Badge tone="neutral">Draft</Badge>}
        {product.isDemo && <Badge tone="outline">Sample</Badge>}
      </span>
    );
  }

  return (
    <>
      {/* Wide screens: full table (below 1280px the sidebar leaves too little room) */}
      <div className="hidden overflow-hidden rounded-2xl border border-line bg-surface shadow-soft xl:block">
        <table className="w-full text-left text-sm">
          <caption className="sr-only">Products</caption>
          <thead className="border-b border-line bg-cream/50 text-xs uppercase tracking-wider text-muted">
            <tr>
              <th scope="col" className="px-4 py-3 font-semibold">
                Product
              </th>
              <th scope="col" className="px-4 py-3 font-semibold">
                Category
              </th>
              <th scope="col" className="px-4 py-3 font-semibold">
                Price
              </th>
              <th scope="col" className="px-4 py-3 font-semibold">
                Availability
              </th>
              <th scope="col" className="px-4 py-3 text-center font-semibold">
                Featured
              </th>
              <th scope="col" className="px-4 py-3 text-right font-semibold">
                <span className="sr-only">Actions</span>
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {products.map((product) => {
              const { pricePaise, hasOptions } = getDisplayPrice(product);
              const category = categoryById.get(product.categoryId);
              return (
                <tr key={product.id} className="align-middle">
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-3">
                      <ProductImage src={product.imageUrls[0]} alt="" categoryHint={category?.slug ?? ""} sizes="48px" className="size-12 shrink-0 rounded-lg" />
                      <div className="min-w-0">
                        <p className="font-semibold text-espresso">{product.name}</p>
                        {statusBadges(product)}
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-3 text-muted">{category?.name ?? "—"}</td>
                  <td className="px-4 py-3 whitespace-nowrap">
                    {hasOptions && <span className="text-muted">from </span>}
                    {formatPrice(pricePaise)}
                  </td>
                  <td className="px-4 py-3">{availabilityToggle(product)}</td>
                  <td className="px-4 py-3 text-center">{featuredButton(product)}</td>
                  <td className="px-4 py-3">
                    <div className="flex justify-end">{actions(product)}</div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Mobile, tablet and small laptops: cards instead of a squeezed table */}
      <ul role="list" className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:hidden">
        {products.map((product) => {
          const { pricePaise, hasOptions } = getDisplayPrice(product);
          const category = categoryById.get(product.categoryId);
          return (
            <li key={product.id} className="rounded-2xl border border-line bg-surface p-4 shadow-soft">
              <div className="flex gap-3">
                <ProductImage src={product.imageUrls[0]} alt="" categoryHint={category?.slug ?? ""} sizes="64px" className="size-16 shrink-0 rounded-xl" />
                <div className="min-w-0 flex-1">
                  <p className="font-semibold leading-snug">{product.name}</p>
                  <p className="text-sm text-muted">
                    {category?.name ?? "No category"} · {hasOptions && "from "}
                    {formatPrice(pricePaise)}
                  </p>
                  {statusBadges(product)}
                </div>
                {featuredButton(product)}
              </div>
              <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-line pt-3">
                {availabilityToggle(product, true)}
                {actions(product)}
              </div>
            </li>
          );
        })}
      </ul>

      <ConfirmDialog
        open={Boolean(toDelete)}
        onClose={() => setToDelete(null)}
        title={`Delete ${toDelete?.name ?? "product"}?`}
        confirmLabel="Delete product"
        pending={pending && Boolean(toDelete)}
        onConfirm={() => {
          if (!toDelete) return;
          const product = toDelete;
          startTransition(async () => {
            const result = await deleteProduct(product.id);
            notify(result.ok ? "success" : "error", result.ok ? `${product.name} deleted.` : result.error);
            setToDelete(null);
          });
        }}
      >
        This permanently removes the product and its photos. Customers who already have it in their basket will see that it is no longer
        available. To hide it temporarily, mark it unavailable or as a draft instead.
      </ConfirmDialog>
      {pending && !toDelete && (
        <span className="sr-only" role="status">
          Saving…
        </span>
      )}
    </>
  );
}
