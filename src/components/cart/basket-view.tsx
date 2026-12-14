"use client";

import { ArrowLeft, ArrowRight, Pencil, ShoppingBasket, Trash2 } from "lucide-react";
import Link from "next/link";
import { useMemo, useState } from "react";
import { ProductConfigurator } from "@/components/products/product-configurator";
import { ProductImage } from "@/components/products/product-image";
import { Alert } from "@/components/ui/alert";
import { Button, ButtonLink } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { EmptyState } from "@/components/ui/empty-state";
import { QuantityStepper } from "@/components/ui/quantity-stepper";
import { reconcileBasket, type ReconciledLine } from "@/lib/cart/basket";
import { basketActions, useBasket } from "@/lib/cart/store";
import { formatPrice } from "@/lib/money";
import type { BusinessSettings, Category, Product } from "@/types";

type BasketViewProps = {
  products: Product[];
  categories: Category[];
  deliveryFee: BusinessSettings["deliveryFee"];
  deliveryEnabled: boolean;
};

export function useReconciledBasket(products: Product[]) {
  const { lines, hydrated } = useBasket();
  const productsById = useMemo(() => new Map(products.map((product) => [product.id, product])), [products]);
  const reconciled = useMemo(() => reconcileBasket(lines, productsById), [lines, productsById]);
  const priced = reconciled.flatMap((entry) => (entry.status === "unavailable" ? [] : [entry.priced]));
  const unavailable = reconciled.filter((entry) => entry.status === "unavailable");
  return { reconciled, priced, unavailable, hydrated, productsById };
}

export function BasketView({ products, categories, deliveryFee, deliveryEnabled }: BasketViewProps) {
  const { reconciled, priced, unavailable, hydrated, productsById } = useReconciledBasket(products);
  const [editing, setEditing] = useState<ReconciledLine | null>(null);
  const slugByCategory = useMemo(() => new Map(categories.map((category) => [category.id, category.slug])), [categories]);

  const subtotal = priced.reduce((sum, line) => sum + line.lineTotalPaise, 0);
  const itemCount = priced.reduce((sum, line) => sum + line.quantity, 0);
  const canCheckout = priced.length > 0 && unavailable.length === 0;
  const editingProduct = editing ? productsById.get(editing.line.productId) : undefined;

  if (!hydrated) {
    return (
      <div className="space-y-4" aria-busy="true">
        <span className="sr-only" role="status">
          Loading your basket…
        </span>
        {[0, 1].map((key) => (
          <div key={key} className="h-32 animate-pulse rounded-2xl bg-cream" />
        ))}
      </div>
    );
  }

  if (reconciled.length === 0) {
    return (
      <EmptyState
        icon={<ShoppingBasket className="size-6" aria-hidden="true" />}
        title="Your basket is empty"
        action={<ButtonLink href="/menu">Browse the menu</ButtonLink>}
      >
        Add a cake, a box of cookies or anything else that catches your eye.
      </EmptyState>
    );
  }

  const deliveryNote =
    !deliveryEnabled || deliveryFee.mode === "quote"
      ? "Delivery charges, if any, are confirmed on WhatsApp."
      : deliveryFee.mode === "flat"
        ? `Delivery: ${formatPrice(deliveryFee.feePaise)} (added at checkout if you choose delivery).`
        : `Delivery: ${formatPrice(deliveryFee.feePaise)}, free above ${formatPrice(deliveryFee.freeAbovePaise)}.`;

  return (
    <>
      <div className="grid gap-8 pb-28 lg:grid-cols-[1fr_22rem] lg:items-start lg:pb-0 xl:grid-cols-[1fr_24rem]">
        <section aria-labelledby="basket-items-title">
          <h2 id="basket-items-title" className="sr-only">
            Items in your basket
          </h2>
          {unavailable.length > 0 && (
            <Alert tone="warning" title="Some items can't be ordered right now" className="mb-4" live>
              Remove the highlighted {unavailable.length === 1 ? "item" : "items"} to continue to checkout.
            </Alert>
          )}
          <ul role="list" className="divide-y divide-line rounded-2xl border border-line bg-surface">
            {reconciled.map((entry) => (
              <BasketLineRow
                key={entry.line.lineId}
                entry={entry}
                categorySlug={slugByCategory.get(productsById.get(entry.line.productId)?.categoryId ?? "") ?? ""}
                imageUrl={productsById.get(entry.line.productId)?.imageUrls[0] ?? entry.line.snapshot.imageUrl}
                canEdit={productsById.has(entry.line.productId) && entry.status !== "unavailable"}
                onEdit={() => setEditing(entry)}
              />
            ))}
          </ul>
          <Link href="/menu" className="mt-5 inline-flex min-h-11 items-center gap-2 font-medium text-forest hover:underline">
            <ArrowLeft className="size-4" aria-hidden="true" />
            Continue shopping
          </Link>
        </section>

        <aside aria-labelledby="summary-title" className="rounded-2xl border border-line bg-surface p-5 shadow-soft sm:p-6 lg:sticky lg:top-24">
          <h2 id="summary-title" className="text-2xl font-semibold">
            Order summary
          </h2>
          <dl className="mt-4 space-y-2 text-sm">
            <div className="flex justify-between gap-4">
              <dt className="text-muted">
                Items ({itemCount})
              </dt>
              <dd className="font-medium">{formatPrice(subtotal)}</dd>
            </div>
            <div className="flex justify-between gap-4 border-t border-line pt-3 text-base">
              <dt className="font-semibold">Subtotal</dt>
              <dd className="font-semibold">{formatPrice(subtotal)}</dd>
            </div>
          </dl>
          <p className="mt-3 text-sm leading-relaxed text-muted">{deliveryNote}</p>
          <p className="mt-2 text-sm leading-relaxed text-muted">
            This is an estimate. The bakery confirms the final total on WhatsApp — nothing is charged on this website.
          </p>
          <div className="mt-5 hidden lg:block">
            <CheckoutButton enabled={canCheckout} />
          </div>
        </aside>
      </div>

      {/* Mobile/tablet: checkout stays reachable; the page reserves space so nothing is covered. */}
      <div className="fixed inset-x-0 bottom-0 z-30 border-t border-line bg-ivory/95 px-safe pt-3 pb-[max(env(safe-area-inset-bottom),0.75rem)] backdrop-blur lg:hidden">
        <div className="mx-auto flex max-w-3xl items-center gap-4">
          <div className="min-w-0">
            <p className="text-xs text-muted">Subtotal</p>
            <p className="text-lg font-semibold">{formatPrice(subtotal)}</p>
          </div>
          <div className="flex-1">
            <CheckoutButton enabled={canCheckout} />
          </div>
        </div>
      </div>

      <Dialog
        open={Boolean(editing && editingProduct)}
        onClose={() => setEditing(null)}
        title={editingProduct ? `Edit ${editingProduct.name}` : "Edit item"}
        description="Change the option, add-ons, quantity or message."
      >
        {editing && editingProduct && (
          <ProductConfigurator
            key={editing.line.lineId}
            product={editingProduct}
            mode="edit"
            initial={editing.line}
            onSave={(next) => {
              basketActions.replace(editing.line.lineId, next);
              setEditing(null);
            }}
          />
        )}
      </Dialog>
    </>
  );
}

function CheckoutButton({ enabled }: { enabled: boolean }) {
  return enabled ? (
    <ButtonLink href="/checkout" size="lg" className="w-full" icon={<ArrowRight className="order-last size-5" aria-hidden="true" />}>
      Proceed to checkout
    </ButtonLink>
  ) : (
    <Button size="lg" className="w-full" disabled>
      Proceed to checkout
    </Button>
  );
}

function BasketLineRow({
  entry,
  categorySlug,
  imageUrl,
  canEdit,
  onEdit,
}: {
  entry: ReconciledLine;
  categorySlug: string;
  imageUrl: string | null;
  canEdit: boolean;
  onEdit: () => void;
}) {
  const { line } = entry;
  const unitPrice = entry.status === "unavailable" ? line.snapshot.unitPricePaise : entry.priced.unitPricePaise;
  const lineTotal = unitPrice * line.quantity;

  return (
    <li className={entry.status === "unavailable" ? "bg-danger-50/50 p-4 sm:p-5" : "p-4 sm:p-5"}>
      <div className="flex gap-4">
        <ProductImage
          src={imageUrl}
          alt=""
          categoryHint={categorySlug}
          sizes="96px"
          className="size-20 shrink-0 rounded-xl sm:size-24"
          muted={entry.status === "unavailable"}
        />
        <div className="min-w-0 flex-1">
          <div className="flex flex-col gap-1 sm:flex-row sm:items-start sm:justify-between sm:gap-4">
            <div className="min-w-0">
              <h3 className="font-serif text-lg leading-snug font-semibold">
                <Link href={`/products/${line.snapshot.slug}`} className="hover:text-forest hover:underline">
                  {line.snapshot.name}
                </Link>
              </h3>
              <ul className="mt-1 space-y-0.5 text-sm text-muted">
                {line.snapshot.variantLabel && <li>{line.snapshot.variantLabel}</li>}
                {line.snapshot.addOnLabels.length > 0 && <li>With {line.snapshot.addOnLabels.join(", ")}</li>}
                {line.inscription && <li className="wrap-break-word">Message: “{line.inscription}”</li>}
              </ul>
            </div>
            <div className="shrink-0 sm:text-right">
              <p className="font-semibold">{formatPrice(lineTotal)}</p>
              {line.quantity > 1 && <p className="text-xs text-muted">{formatPrice(unitPrice)} each</p>}
            </div>
          </div>

          {entry.status === "price_changed" && (
            <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 rounded-lg bg-warning-50 px-3 py-2 text-sm text-warning" role="status">
              <span>
                Price updated from {formatPrice(entry.previousUnitPricePaise)} to {formatPrice(entry.priced.unitPricePaise)} each.
              </span>
              <button
                type="button"
                className="min-h-9 font-semibold underline underline-offset-2"
                onClick={() =>
                  basketActions.replace(line.lineId, {
                    ...line,
                    snapshot: { ...line.snapshot, unitPricePaise: entry.priced.unitPricePaise },
                  })
                }
              >
                OK
              </button>
            </div>
          )}
          {entry.status === "unavailable" && (
            <p className="mt-3 text-sm font-medium text-danger" role="status">
              {entry.reason}
            </p>
          )}

          <div className="mt-3 flex flex-wrap items-center gap-2">
            {entry.status !== "unavailable" && (
              <QuantityStepper
                size="sm"
                value={line.quantity}
                onChange={(value) => basketActions.setQuantity(line.lineId, value)}
                label={`Quantity of ${line.snapshot.name}`}
              />
            )}
            {canEdit && (
              <Button
                variant="ghost"
                size="sm"
                onClick={onEdit}
                aria-label={`Edit ${line.snapshot.name}`}
                icon={<Pencil className="size-4" aria-hidden="true" />}
              >
                Edit
              </Button>
            )}
            <Button
              variant="ghost"
              size="sm"
              onClick={() => basketActions.remove(line.lineId)}
              icon={<Trash2 className="size-4" aria-hidden="true" />}
              className="text-danger hover:bg-danger-50"
              aria-label={`Remove ${line.snapshot.name}`}
            >
              Remove
            </Button>
          </div>
        </div>
      </div>
    </li>
  );
}
