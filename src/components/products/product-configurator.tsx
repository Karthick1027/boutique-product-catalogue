"use client";

import { CircleCheck, ShoppingBasket } from "lucide-react";
import Link from "next/link";
import { useId, useState } from "react";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { QuantityStepper } from "@/components/ui/quantity-stepper";
import type { NewBasketLine } from "@/lib/cart/basket";
import { basketActions } from "@/lib/cart/store";
import { cn } from "@/lib/cn";
import { formatPrice } from "@/lib/money";
import { isOrderable, priceLine, type LineSelection } from "@/lib/pricing";
import type { Product } from "@/types";

type ProductConfiguratorProps = {
  product: Product;
  /** "edit" replaces an existing basket line via onSave instead of adding. */
  mode?: "add" | "edit";
  initial?: Partial<LineSelection>;
  onSave?: (line: NewBasketLine) => void;
};

function defaultVariantId(product: Product): string | null {
  if (product.variants.length === 0) return null;
  return (product.variants.find((variant) => variant.isAvailable) ?? product.variants[0]!).id;
}

export function ProductConfigurator({ product, mode = "add", initial, onSave }: ProductConfiguratorProps) {
  const uid = useId();
  const [variantId, setVariantId] = useState<string | null>(() => {
    const wanted = initial?.variantId;
    return wanted && product.variants.some((variant) => variant.id === wanted) ? wanted : defaultVariantId(product);
  });
  const [addOnIds, setAddOnIds] = useState<string[]>(() =>
    (initial?.addOnIds ?? []).filter((id) => product.addOns.some((addOn) => addOn.id === id && addOn.isAvailable)),
  );
  const [quantity, setQuantity] = useState(initial?.quantity ?? 1);
  const [inscription, setInscription] = useState(initial?.inscription ?? "");
  const [error, setError] = useState<string | null>(null);
  const [added, setAdded] = useState<{ count: number; merged: boolean } | null>(null);

  const orderable = isOrderable(product);
  const priced = priceLine(product, { variantId, addOnIds, quantity, inscription });
  const unitPaise = priced.ok ? priced.line.unitPricePaise : null;

  function toggleAddOn(id: string) {
    setAddOnIds((current) => (current.includes(id) ? current.filter((value) => value !== id) : [...current, id]));
    setAdded(null);
  }

  function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    if (!priced.ok) {
      setError(priced.message);
      return;
    }
    setError(null);
    const line: NewBasketLine = {
      productId: product.id,
      variantId: priced.line.variantId,
      addOnIds: priced.line.addOns.map((addOn) => addOn.id),
      quantity,
      inscription: priced.line.inscription,
      snapshot: {
        name: product.name,
        slug: product.slug,
        variantLabel: priced.line.variantLabel,
        addOnLabels: priced.line.addOns.map((addOn) => addOn.label),
        unitPricePaise: priced.line.unitPricePaise,
        imageUrl: product.imageUrls[0] ?? null,
      },
    };
    if (mode === "edit") {
      onSave?.(line);
      return;
    }
    const status = basketActions.add(line);
    if (status === "full") {
      setError("Your basket is full. Please send this order first, or remove an item.");
      return;
    }
    setAdded({ count: quantity, merged: status === "merged" });
  }

  if (!orderable && mode === "add") {
    return (
      <Alert tone="warning" title="Currently unavailable">
        This item can&apos;t be ordered right now. Message the bakery to ask when it will be back.
      </Alert>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6" noValidate>
      {product.variants.length > 0 && (
        <fieldset>
          <legend className="mb-3 text-sm font-semibold text-espresso">Choose a size or option</legend>
          <div className="grid grid-cols-1 gap-2.5 min-[420px]:grid-cols-2">
            {product.variants.map((variant) => {
              const inputId = `${uid}-variant-${variant.id}`;
              return (
                <label
                  key={variant.id}
                  htmlFor={inputId}
                  className={cn(
                    "relative flex min-h-14 cursor-pointer items-center justify-between gap-3 rounded-xl border bg-surface px-4 py-3 transition-colors",
                    "has-checked:border-forest has-checked:bg-sage-50 has-checked:ring-1 has-checked:ring-forest",
                    "has-focus-visible:outline-3 has-focus-visible:outline-offset-2 has-focus-visible:outline-terracotta-deep",
                    variant.isAvailable ? "border-line-strong hover:border-forest" : "cursor-not-allowed border-line opacity-60",
                  )}
                >
                  <input
                    id={inputId}
                    type="radio"
                    name={`${uid}-variant`}
                    value={variant.id}
                    checked={variantId === variant.id}
                    disabled={!variant.isAvailable}
                    onChange={() => {
                      setVariantId(variant.id);
                      setAdded(null);
                    }}
                    className="sr-only"
                  />
                  <span className="min-w-0">
                    <span className="block font-medium text-espresso">{variant.label}</span>
                    {(variant.servings || !variant.isAvailable) && (
                      <span className="block text-sm text-muted">{variant.isAvailable ? variant.servings : "Unavailable"}</span>
                    )}
                  </span>
                  <span className="shrink-0 font-semibold text-espresso">{formatPrice(variant.pricePaise)}</span>
                </label>
              );
            })}
          </div>
        </fieldset>
      )}

      {product.addOns.length > 0 && (
        <fieldset>
          <legend className="mb-3 text-sm font-semibold text-espresso">
            Add-ons <span className="font-normal text-muted">(optional)</span>
          </legend>
          <div className="divide-y divide-line rounded-xl border border-line-strong bg-surface">
            {product.addOns.map((addOn) => {
              const inputId = `${uid}-addon-${addOn.id}`;
              return (
                <label
                  key={addOn.id}
                  htmlFor={inputId}
                  className={cn(
                    "flex min-h-13 items-center gap-3 px-4 py-2.5",
                    addOn.isAvailable ? "cursor-pointer hover:bg-sage-50/60" : "cursor-not-allowed opacity-60",
                  )}
                >
                  <input
                    id={inputId}
                    type="checkbox"
                    checked={addOnIds.includes(addOn.id)}
                    disabled={!addOn.isAvailable}
                    onChange={() => toggleAddOn(addOn.id)}
                    className="size-5 shrink-0 accent-forest"
                  />
                  <span className="flex-1 text-espresso">
                    {addOn.label}
                    {!addOn.isAvailable && <span className="text-sm text-muted"> — unavailable</span>}
                  </span>
                  <span className="text-sm font-medium text-muted">+{formatPrice(addOn.pricePaise)}</span>
                </label>
              );
            })}
          </div>
        </fieldset>
      )}

      {product.allowsInscription && (
        <div className="space-y-1.5">
          <label htmlFor={`${uid}-inscription`} className="block text-sm font-semibold text-espresso">
            Message on the cake <span className="font-normal text-muted">(optional)</span>
          </label>
          <input
            id={`${uid}-inscription`}
            type="text"
            value={inscription}
            maxLength={product.inscriptionMaxLength}
            onChange={(event) => {
              setInscription(event.target.value);
              setAdded(null);
            }}
            placeholder="e.g. Happy Birthday Asha"
            autoComplete="off"
            aria-describedby={`${uid}-inscription-count`}
            className="min-h-12 w-full rounded-xl border border-line-strong bg-surface px-4 text-base focus-visible:border-forest"
          />
          <p id={`${uid}-inscription-count`} className="text-right text-xs text-muted">
            {inscription.length}/{product.inscriptionMaxLength} characters
          </p>
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl bg-cream/70 p-4">
        <div className="flex items-center gap-3">
          <span className="text-sm font-semibold text-espresso" id={`${uid}-qty-label`}>
            Quantity
          </span>
          <QuantityStepper
            value={quantity}
            onChange={(value) => {
              setQuantity(value);
              setAdded(null);
            }}
            label="Quantity"
          />
        </div>
        <div className="text-right" aria-live="polite">
          <p className="text-xs uppercase tracking-[0.12em] text-muted">Total</p>
          <p className="font-serif text-2xl font-semibold text-espresso">{unitPaise === null ? "—" : formatPrice(unitPaise * quantity)}</p>
          {unitPaise !== null && quantity > 1 && <p className="text-xs text-muted">{formatPrice(unitPaise)} each</p>}
        </div>
      </div>

      {error && (
        <Alert tone="error" live>
          {error}
        </Alert>
      )}

      <Button type="submit" size="lg" className="w-full" icon={<ShoppingBasket className="size-5" aria-hidden="true" />}>
        {mode === "edit" ? "Save changes" : "Add to basket"}
      </Button>

      {added && (
        <div role="status" className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#c5dccb] bg-success-50 px-4 py-3 text-sm">
          <span className="flex items-center gap-2 font-medium text-success">
            <CircleCheck className="size-4.5" aria-hidden="true" />
            {added.merged ? "Basket updated" : "Added to your basket"}
          </span>
          <Link href="/cart" className="font-semibold text-forest underline underline-offset-4">
            View basket
          </Link>
        </div>
      )}
    </form>
  );
}
