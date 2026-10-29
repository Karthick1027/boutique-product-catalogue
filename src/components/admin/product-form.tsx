"use client";

import { ArrowDown, ArrowUp, Eye, Plus, Save, Trash2 } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { saveProduct } from "@/app/admin/actions";
import { DietaryBadges } from "@/components/products/product-badges";
import { ProductCard } from "@/components/products/product-card";
import { Alert } from "@/components/ui/alert";
import { Button, buttonClasses } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { Checkbox, describedBy, Field, Input, Select, Textarea } from "@/components/ui/field";
import { paiseToRupeesInput, rupeesToPaise } from "@/lib/money";
import { dietaryLabelValues } from "@/lib/validation/schemas";
import type { Category, DietaryLabel, Product } from "@/types";
import { dietaryLabelText } from "@/components/products/product-badges";
import { AdminCard } from "./admin-page";
import { ImageUploader } from "./image-uploader";
import { slugify, newOptionId } from "./form-helpers";
import { useToast } from "./toast";

type OptionRow = { id: string; label: string; price: string; servings: string; isAvailable: boolean };

type FormState = {
  name: string;
  slug: string;
  slugEdited: boolean;
  categoryId: string;
  shortDescription: string;
  description: string;
  imageUrls: string[];
  basePrice: string;
  variants: OptionRow[];
  addOns: OptionRow[];
  availability: "available" | "unavailable";
  isPublished: boolean;
  isFeatured: boolean;
  isBestseller: boolean;
  isSeasonal: boolean;
  dietaryLabels: DietaryLabel[];
  allergens: string;
  leadTimeHours: string;
  allowsInscription: boolean;
  inscriptionMaxLength: string;
  displayOrder: string;
};

function toState(product: Product | null, firstCategoryId: string): FormState {
  const option = (row: { id: string; label: string; pricePaise: number; isAvailable: boolean; servings?: string }): OptionRow => ({
    id: row.id,
    label: row.label,
    price: paiseToRupeesInput(row.pricePaise),
    servings: row.servings ?? "",
    isAvailable: row.isAvailable,
  });
  return {
    name: product?.name ?? "",
    slug: product?.slug ?? "",
    slugEdited: Boolean(product),
    categoryId: product?.categoryId ?? firstCategoryId,
    shortDescription: product?.shortDescription ?? "",
    description: product?.description ?? "",
    imageUrls: product?.imageUrls ?? [],
    basePrice: product ? paiseToRupeesInput(product.basePricePaise) : "",
    variants: product?.variants.map(option) ?? [],
    addOns: product?.addOns.map(option) ?? [],
    availability: product?.availability ?? "available",
    isPublished: product?.isPublished ?? true,
    isFeatured: product?.isFeatured ?? false,
    isBestseller: product?.isBestseller ?? false,
    isSeasonal: product?.isSeasonal ?? false,
    dietaryLabels: product?.dietaryLabels ?? [],
    allergens: product?.allergens ?? "",
    leadTimeHours: product?.leadTimeHours != null ? String(product.leadTimeHours) : "",
    allowsInscription: product?.allowsInscription ?? false,
    inscriptionMaxLength: String(product?.inscriptionMaxLength ?? 30),
    displayOrder: String(product?.displayOrder ?? 0),
  };
}

type BuildResult = { ok: true; payload: Omit<Product, "id" | "createdAt" | "updatedAt"> } | { ok: false; errors: Record<string, string> };

/** Converts form strings (rupees, hours) into the validated product shape. */
function buildPayload(state: FormState, isDemo: boolean): BuildResult {
  const errors: Record<string, string> = {};
  const money = (value: string, key: string) => {
    const paise = rupeesToPaise(value);
    if (paise === null) errors[key] = "Enter a price in rupees, e.g. 650 or 650.50";
    return paise ?? 0;
  };
  const integer = (value: string, key: string, fallback: number) => {
    if (value.trim() === "") return fallback;
    const number = Number(value);
    if (!Number.isInteger(number) || number < 0) errors[key] = "Enter a whole number";
    return number;
  };
  const variants = state.variants.map((row, index) => ({
    id: row.id,
    label: row.label,
    pricePaise: money(row.price, `variants.${index}.pricePaise`),
    servings: row.servings,
    isAvailable: row.isAvailable,
  }));
  const addOns = state.addOns.map((row, index) => ({
    id: row.id,
    label: row.label,
    pricePaise: money(row.price, `addOns.${index}.pricePaise`),
    isAvailable: row.isAvailable,
  }));
  // With options, the base price mirrors the lowest option so list views stay consistent.
  const basePricePaise = variants.length
    ? Math.min(...variants.map((variant) => variant.pricePaise))
    : money(state.basePrice, "basePricePaise");
  const leadTime = state.leadTimeHours.trim() === "" ? null : integer(state.leadTimeHours, "leadTimeHours", 0);

  if (Object.keys(errors).length) return { ok: false, errors };
  return {
    ok: true,
    payload: {
      name: state.name,
      slug: state.slug,
      categoryId: state.categoryId,
      shortDescription: state.shortDescription,
      description: state.description,
      imageUrls: state.imageUrls,
      basePricePaise,
      variants,
      addOns,
      availability: state.availability,
      isPublished: state.isPublished,
      isFeatured: state.isFeatured,
      isBestseller: state.isBestseller,
      isSeasonal: state.isSeasonal,
      dietaryLabels: state.dietaryLabels,
      allergens: state.allergens,
      leadTimeHours: leadTime,
      allowsInscription: state.allowsInscription,
      inscriptionMaxLength: integer(state.inscriptionMaxLength, "inscriptionMaxLength", 30),
      displayOrder: integer(state.displayOrder, "displayOrder", 0),
      isDemo,
    },
  };
}

type ProductFormProps = {
  product: Product | null;
  productId: string;
  categories: Category[];
};

export function ProductForm({ product, productId, categories }: ProductFormProps) {
  const router = useRouter();
  const { notify } = useToast();
  const isNew = product === null;
  const [state, setState] = useState<FormState>(() => toState(product, categories[0]?.id ?? ""));
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [pending, startTransition] = useTransition();

  const set = <K extends keyof FormState>(key: K, value: FormState[K]) => setState((current) => ({ ...current, [key]: value }));
  const err = (key: string) => errors[key];

  const preview = buildPayload(state, product?.isDemo ?? false);
  const previewProduct: Product | null = preview.ok
    ? { ...preview.payload, id: productId, name: preview.payload.name || "Product name", slug: state.slug || "preview", createdAt: "", updatedAt: "" }
    : null;
  const previewCategory = categories.find((category) => category.id === state.categoryId);

  function updateRow(kind: "variants" | "addOns", index: number, patch: Partial<OptionRow>) {
    setState((current) => ({ ...current, [kind]: current[kind].map((row, i) => (i === index ? { ...row, ...patch } : row)) }));
  }
  function moveRow(kind: "variants" | "addOns", index: number, delta: number) {
    setState((current) => {
      const rows = [...current[kind]];
      const [row] = rows.splice(index, 1);
      rows.splice(index + delta, 0, row!);
      return { ...current, [kind]: rows };
    });
  }

  function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    setFormError(null);
    const built = buildPayload(state, product?.isDemo ?? false);
    if (!built.ok) {
      setErrors(built.errors);
      setFormError("Please fix the highlighted fields.");
      return;
    }
    startTransition(async () => {
      const result = await saveProduct(built.payload, productId, isNew);
      if (!result.ok) {
        setErrors(result.fieldErrors ?? {});
        setFormError(result.error);
        notify("error", result.error);
        return;
      }
      setErrors({});
      notify("success", result.message ?? "Saved.");
      if (isNew) router.replace(`/admin/products/edit?id=${result.data.id}`);
      else router.refresh();
    });
  }

  if (categories.length === 0) {
    return (
      <Alert tone="warning" title="Create a category first">
        Every product belongs to a category.{" "}
        <Link href="/admin/categories" className="font-semibold underline">
          Add a category
        </Link>{" "}
        and then come back to add products.
      </Alert>
    );
  }

  const rowError = (kind: string, index: number) =>
    Object.entries(errors).find(([key]) => key.startsWith(`${kind}.${index}.`))?.[1] ?? null;

  return (
    <form onSubmit={handleSubmit} noValidate className="grid gap-6 pb-24 xl:grid-cols-[1fr_20rem] xl:pb-0">
      <div className="min-w-0 space-y-6">
        <AdminCard title="Basics">
          <div className="grid gap-5 md:grid-cols-2">
            <Field id="p-name" label="Product name" required error={err("name")}>
              <Input
                id="p-name"
                value={state.name}
                maxLength={120}
                onChange={(event) => {
                  const name = event.target.value;
                  setState((current) => ({ ...current, name, slug: current.slugEdited ? current.slug : slugify(name) }));
                }}
                {...describedBy("p-name", { error: err("name") })}
              />
            </Field>
            <Field id="p-category" label="Category" required error={err("categoryId")}>
              <Select id="p-category" value={state.categoryId} onChange={(event) => set("categoryId", event.target.value)} {...describedBy("p-category", { error: err("categoryId") })}>
                {categories.map((category) => (
                  <option key={category.id} value={category.id}>
                    {category.name}
                    {category.isActive ? "" : " (hidden)"}
                  </option>
                ))}
              </Select>
            </Field>
            <Field id="p-slug" label="URL slug" hint={`/products/${state.slug || "…"}`} required error={err("slug")} className="md:col-span-2">
              <Input
                id="p-slug"
                value={state.slug}
                maxLength={80}
                onChange={(event) => setState((current) => ({ ...current, slug: slugify(event.target.value, true), slugEdited: true }))}
                {...describedBy("p-slug", { hint: true, error: err("slug") })}
              />
            </Field>
            <Field id="p-short" label="Short description" hint="Shown on product cards (up to 200 characters)." error={err("shortDescription")} className="md:col-span-2">
              <Input
                id="p-short"
                value={state.shortDescription}
                maxLength={200}
                onChange={(event) => set("shortDescription", event.target.value)}
                {...describedBy("p-short", { hint: true, error: err("shortDescription") })}
              />
            </Field>
            <Field id="p-description" label="Full description" optional error={err("description")} className="md:col-span-2">
              <Textarea id="p-description" rows={5} value={state.description} maxLength={4000} onChange={(event) => set("description", event.target.value)} />
            </Field>
          </div>
        </AdminCard>

        <AdminCard title="Photos">
          <ImageUploader
            folder="products"
            entityId={productId}
            value={state.imageUrls}
            onChange={(urls) => set("imageUrls", urls)}
            label="Product photos"
            hint="The first photo is used on product cards. Square photos look best."
          />
        </AdminCard>

        <AdminCard title="Pricing & options" description="Add sizes or pack options if prices differ. Without options, the base price is used.">
          {state.variants.length === 0 && (
            <Field id="p-base-price" label="Price (₹)" required error={err("basePricePaise")} className="max-w-xs">
              <Input
                id="p-base-price"
                inputMode="decimal"
                value={state.basePrice}
                placeholder="e.g. 650"
                onChange={(event) => set("basePrice", event.target.value)}
                {...describedBy("p-base-price", { error: err("basePricePaise") })}
              />
            </Field>
          )}
          <OptionEditor
            kind="variants"
            title="Sizes / options"
            rows={state.variants}
            showServings
            rowError={rowError}
            onAdd={() => set("variants", [...state.variants, { id: newOptionId("opt"), label: "", price: state.basePrice, servings: "", isAvailable: true }])}
            onChange={updateRow}
            onMove={moveRow}
            onRemove={(index) => set("variants", state.variants.filter((_, i) => i !== index))}
          />
        </AdminCard>

        <AdminCard title="Add-ons" description="Optional extras such as candles, toppers or gift packaging. Their price is added per item.">
          <OptionEditor
            kind="addOns"
            title="Add-ons"
            rows={state.addOns}
            rowError={rowError}
            onAdd={() => set("addOns", [...state.addOns, { id: newOptionId("addon"), label: "", price: "", servings: "", isAvailable: true }])}
            onChange={updateRow}
            onMove={moveRow}
            onRemove={(index) => set("addOns", state.addOns.filter((_, i) => i !== index))}
          />
        </AdminCard>

        <AdminCard title="Ordering details">
          <div className="grid gap-5 md:grid-cols-2">
            <Field
              id="p-lead"
              label="Notice needed (hours)"
              hint="Leave empty to use the default from Settings."
              error={err("leadTimeHours")}
            >
              <Input id="p-lead" inputMode="numeric" value={state.leadTimeHours} onChange={(event) => set("leadTimeHours", event.target.value)} {...describedBy("p-lead", { hint: true, error: err("leadTimeHours") })} />
            </Field>
            <Field id="p-order" label="Display order" hint="Lower numbers appear first." error={err("displayOrder")}>
              <Input id="p-order" inputMode="numeric" value={state.displayOrder} onChange={(event) => set("displayOrder", event.target.value)} {...describedBy("p-order", { hint: true, error: err("displayOrder") })} />
            </Field>
            <div className="md:col-span-2">
              <Checkbox
                id="p-inscription"
                checked={state.allowsInscription}
                onChange={(event) => set("allowsInscription", event.target.checked)}
                label="Customers can add a message on the cake"
              />
              {state.allowsInscription && (
                <Field id="p-inscription-max" label="Maximum message length" error={err("inscriptionMaxLength")} className="mt-2 max-w-xs">
                  <Input id="p-inscription-max" inputMode="numeric" value={state.inscriptionMaxLength} onChange={(event) => set("inscriptionMaxLength", event.target.value)} />
                </Field>
              )}
            </div>
          </div>
        </AdminCard>

        <AdminCard title="Dietary & allergen information" description="Only tick labels you have verified for this recipe. Customers rely on this information.">
          <fieldset>
            <legend className="sr-only">Dietary labels</legend>
            <div className="grid gap-1 sm:grid-cols-2">
              {dietaryLabelValues.map((label) => (
                <Checkbox
                  key={label}
                  id={`p-diet-${label}`}
                  checked={state.dietaryLabels.includes(label)}
                  onChange={(event) =>
                    set(
                      "dietaryLabels",
                      event.target.checked ? [...state.dietaryLabels, label] : state.dietaryLabels.filter((value) => value !== label),
                    )
                  }
                  label={dietaryLabelText[label]}
                />
              ))}
            </div>
          </fieldset>
          <Field id="p-allergens" label="Allergen statement" optional hint="e.g. Contains wheat (gluten), milk, eggs and nuts." className="mt-4">
            <Textarea id="p-allergens" rows={3} value={state.allergens} maxLength={600} onChange={(event) => set("allergens", event.target.value)} />
          </Field>
        </AdminCard>
      </div>

      <div className="space-y-6 xl:sticky xl:top-6 xl:self-start">
        <AdminCard title="Visibility">
          <div className="space-y-1">
            <Field id="p-availability" label="Availability">
              <Select id="p-availability" value={state.availability} onChange={(event) => set("availability", event.target.value as FormState["availability"])}>
                <option value="available">Available to order</option>
                <option value="unavailable">Unavailable (shown, can&apos;t be ordered)</option>
              </Select>
            </Field>
            <Checkbox id="p-published" checked={state.isPublished} onChange={(event) => set("isPublished", event.target.checked)} label="Published" description="Untick to keep as a hidden draft." />
            <Checkbox id="p-featured" checked={state.isFeatured} onChange={(event) => set("isFeatured", event.target.checked)} label="Featured on the home page" />
            <Checkbox id="p-bestseller" checked={state.isBestseller} onChange={(event) => set("isBestseller", event.target.checked)} label="Bestseller badge" />
            <Checkbox id="p-seasonal" checked={state.isSeasonal} onChange={(event) => set("isSeasonal", event.target.checked)} label="Seasonal badge" />
          </div>
        </AdminCard>

        <div className="hidden xl:block">
          <p className="mb-2 text-sm font-semibold text-muted">Storefront preview</p>
          {previewProduct ? (
            <div className="pointer-events-none" aria-hidden="true">
              <ProductCard product={previewProduct} categoryName={previewCategory?.name ?? ""} categorySlug={previewCategory?.slug ?? ""} preview />
            </div>
          ) : (
            <p className="text-sm text-muted">Fix the price fields to see the preview.</p>
          )}
          {previewProduct && previewProduct.dietaryLabels.length > 0 && (
            <div className="mt-2 flex flex-wrap gap-1" aria-hidden="true">
              <DietaryBadges labels={previewProduct.dietaryLabels} />
            </div>
          )}
        </div>
      </div>

      {formError && (
        <div className="xl:col-span-2">
          <Alert tone="error" live>
            {formError}
          </Alert>
        </div>
      )}

      {/* Save bar: sticky on small screens so it's always reachable. */}
      <div className="fixed inset-x-0 bottom-0 z-20 border-t border-line bg-surface/95 px-safe py-3 pb-[max(env(safe-area-inset-bottom),0.75rem)] backdrop-blur lg:left-64 xl:static xl:col-span-2 xl:border-0 xl:bg-transparent xl:p-0">
        <div className="flex flex-wrap items-center justify-end gap-2">
          <Button type="button" variant="ghost" className="xl:hidden" onClick={() => setPreviewOpen(true)} icon={<Eye className="size-4.5" aria-hidden="true" />}>
            Preview
          </Button>
          <Link href="/admin/products" className={buttonClasses("secondary")}>
            Cancel
          </Link>
          <Button type="submit" loading={pending} icon={<Save className="size-4.5" aria-hidden="true" />}>
            {isNew ? "Create product" : "Save changes"}
          </Button>
        </div>
      </div>

      <Dialog open={previewOpen} onClose={() => setPreviewOpen(false)} title="Storefront preview" size="sm">
        {previewProduct ? (
          <div className="pointer-events-none mx-auto max-w-xs" aria-hidden="true">
            <ProductCard product={previewProduct} categoryName={previewCategory?.name ?? ""} categorySlug={previewCategory?.slug ?? ""} preview />
          </div>
        ) : (
          <p className="text-muted">Fix the price fields to see the preview.</p>
        )}
      </Dialog>
    </form>
  );
}

function OptionEditor({
  kind,
  title,
  rows,
  showServings,
  rowError,
  onAdd,
  onChange,
  onMove,
  onRemove,
}: {
  kind: "variants" | "addOns";
  title: string;
  rows: OptionRow[];
  showServings?: boolean;
  rowError: (kind: string, index: number) => string | null;
  onAdd: () => void;
  onChange: (kind: "variants" | "addOns", index: number, patch: Partial<OptionRow>) => void;
  onMove: (kind: "variants" | "addOns", index: number, delta: number) => void;
  onRemove: (index: number) => void;
}) {
  const singular = kind === "variants" ? "option" : "add-on";
  return (
    <div className="mt-4 space-y-3">
      {rows.length > 0 && (
        <ul role="list" className="space-y-3" aria-label={title}>
          {rows.map((row, index) => {
            const error = rowError(kind, index);
            const prefix = `${kind}-${row.id}`;
            return (
              <li key={row.id} className="rounded-xl border border-line bg-ivory/60 p-3">
                <div className={`grid gap-3 ${showServings ? "sm:grid-cols-[1.4fr_1fr_1.2fr]" : "sm:grid-cols-[1.6fr_1fr]"}`}>
                  <div>
                    <label htmlFor={`${prefix}-label`} className="text-xs font-medium text-muted">
                      Name
                    </label>
                    <Input id={`${prefix}-label`} value={row.label} maxLength={60} placeholder={kind === "variants" ? "e.g. 1 kg" : "e.g. Candles"} onChange={(event) => onChange(kind, index, { label: event.target.value })} />
                  </div>
                  <div>
                    <label htmlFor={`${prefix}-price`} className="text-xs font-medium text-muted">
                      {kind === "variants" ? "Price (₹)" : "Extra (₹)"}
                    </label>
                    <Input id={`${prefix}-price`} inputMode="decimal" value={row.price} onChange={(event) => onChange(kind, index, { price: event.target.value })} />
                  </div>
                  {showServings && (
                    <div>
                      <label htmlFor={`${prefix}-servings`} className="text-xs font-medium text-muted">
                        Servings note
                      </label>
                      <Input id={`${prefix}-servings`} value={row.servings} maxLength={60} placeholder="e.g. Serves 8–10" onChange={(event) => onChange(kind, index, { servings: event.target.value })} />
                    </div>
                  )}
                </div>
                <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
                  <Checkbox id={`${prefix}-available`} checked={row.isAvailable} onChange={(event) => onChange(kind, index, { isAvailable: event.target.checked })} label="Available" />
                  <div className="flex">
                    <button type="button" onClick={() => onMove(kind, index, -1)} disabled={index === 0} className="inline-flex size-11 items-center justify-center rounded-lg hover:bg-sage-50 disabled:opacity-30" aria-label={`Move ${row.label || singular} up`}>
                      <ArrowUp className="size-4" aria-hidden="true" />
                    </button>
                    <button type="button" onClick={() => onMove(kind, index, 1)} disabled={index === rows.length - 1} className="inline-flex size-11 items-center justify-center rounded-lg hover:bg-sage-50 disabled:opacity-30" aria-label={`Move ${row.label || singular} down`}>
                      <ArrowDown className="size-4" aria-hidden="true" />
                    </button>
                    <button type="button" onClick={() => onRemove(index)} className="inline-flex size-11 items-center justify-center rounded-lg text-danger hover:bg-danger-50" aria-label={`Remove ${row.label || singular}`}>
                      <Trash2 className="size-4" aria-hidden="true" />
                    </button>
                  </div>
                </div>
                {error && (
                  <p className="text-sm font-medium text-danger" role="alert">
                    {error}
                  </p>
                )}
              </li>
            );
          })}
        </ul>
      )}
      <Button type="button" variant="secondary" size="sm" onClick={onAdd} icon={<Plus className="size-4" aria-hidden="true" />}>
        Add {singular}
      </Button>
    </div>
  );
}
