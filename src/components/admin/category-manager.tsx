"use client";

import { ArrowDown, ArrowUp, Pencil, Plus, Tags, Trash2 } from "lucide-react";
import { useState, useTransition } from "react";
import { deleteCategory, moveCategory, saveCategory, setCategoryActive } from "@/app/admin/actions";
import { artKindFor, artTints, BakeryArt } from "@/components/ui/bakery-art";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { EmptyState } from "@/components/ui/empty-state";
import { Checkbox, describedBy, Field, Input, Textarea } from "@/components/ui/field";
import { cn } from "@/lib/cn";
import type { Category } from "@/types";
import Image from "next/image";
import { isLocalImage } from "@/components/products/product-image";
import { ConfirmDialog } from "./confirm-dialog";
import { slugify } from "./form-helpers";
import { ImageUploader } from "./image-uploader";
import { useToast } from "./toast";

type Editing = { id: string; isNew: boolean; name: string; slug: string; slugEdited: boolean; description: string; imageUrl: string; isActive: boolean; isDemo: boolean };

export function CategoryManager({ categories, productCounts, newCategoryId }: { categories: Category[]; productCounts: Record<string, number>; newCategoryId: string }) {
  const { notify } = useToast();
  const [editing, setEditing] = useState<Editing | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [toDelete, setToDelete] = useState<Category | null>(null);
  const [pending, startTransition] = useTransition();

  function openNew() {
    setErrors({});
    setEditing({ id: newCategoryId, isNew: true, name: "", slug: "", slugEdited: false, description: "", imageUrl: "", isActive: true, isDemo: false });
  }
  function openEdit(category: Category) {
    setErrors({});
    setEditing({ ...category, isNew: false, slugEdited: true });
  }

  function save() {
    if (!editing) return;
    const current = editing;
    startTransition(async () => {
      const result = await saveCategory(
        { name: current.name, slug: current.slug, description: current.description, imageUrl: current.imageUrl, isActive: current.isActive, isDemo: current.isDemo },
        current.id,
        current.isNew,
      );
      if (!result.ok) {
        setErrors(result.fieldErrors ?? {});
        notify("error", result.error);
        return;
      }
      notify("success", result.message ?? "Saved.");
      setEditing(null);
    });
  }

  function run(task: () => Promise<{ ok: boolean; error?: string; message?: string }>, success?: string) {
    startTransition(async () => {
      const result = await task();
      if (!result.ok) notify("error", result.error ?? "Something went wrong.");
      else if (success || result.message) notify("success", success ?? result.message!);
    });
  }

  return (
    <>
      <div className="mb-4 flex justify-end">
        <Button onClick={openNew} icon={<Plus className="size-4.5" aria-hidden="true" />}>
          New category
        </Button>
      </div>

      {categories.length === 0 ? (
        <EmptyState icon={<Tags className="size-6" aria-hidden="true" />} title="No categories yet" action={<Button onClick={openNew}>Create a category</Button>}>
          Categories group your products on the menu, e.g. “Birthday Cakes” or “Cookies”.
        </EmptyState>
      ) : (
        <ol className="space-y-3" aria-label="Categories in menu order">
          {categories.map((category, index) => {
            const count = productCounts[category.id] ?? 0;
            const kind = artKindFor(category.slug);
            return (
              <li key={category.id} className="flex flex-col gap-3 rounded-2xl border border-line bg-surface p-4 shadow-soft md:flex-row md:items-center">
                <div className="flex min-w-0 flex-1 items-center gap-3">
                  <span className={cn("relative flex size-14 shrink-0 items-center justify-center overflow-hidden rounded-xl", !category.imageUrl && artTints[kind])}>
                    {category.imageUrl ? (
                      <Image src={category.imageUrl} alt="" fill sizes="56px" className="object-cover" unoptimized={isLocalImage(category.imageUrl)} />
                    ) : (
                      <BakeryArt kind={kind} className="w-[80%]" />
                    )}
                  </span>
                  <div className="min-w-0">
                    <p className="font-semibold">{category.name}</p>
                    <p className="text-sm text-muted">
                      {count} {count === 1 ? "product" : "products"} · /{category.slug}
                    </p>
                    <span className="mt-1 flex flex-wrap gap-1">
                      {!category.isActive && <Badge tone="neutral">Hidden</Badge>}
                      {category.isDemo && <Badge tone="outline">Sample</Badge>}
                    </span>
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-1 border-t border-line pt-3 md:border-0 md:pt-0">
                  <label className="mr-2 inline-flex min-h-11 cursor-pointer items-center gap-2 text-sm">
                    <input
                      type="checkbox"
                      role="switch"
                      checked={category.isActive}
                      disabled={pending}
                      onChange={() => run(() => setCategoryActive(category.id, !category.isActive))}
                      aria-label={`${category.name} active`}
                      className="size-5 accent-forest"
                    />
                    <span aria-hidden="true">Active</span>
                  </label>
                  <button type="button" disabled={index === 0 || pending} onClick={() => run(() => moveCategory(category.id, "up"))} className="inline-flex size-11 items-center justify-center rounded-lg hover:bg-sage-50 disabled:opacity-30" aria-label={`Move ${category.name} up`}>
                    <ArrowUp className="size-4.5" aria-hidden="true" />
                  </button>
                  <button type="button" disabled={index === categories.length - 1 || pending} onClick={() => run(() => moveCategory(category.id, "down"))} className="inline-flex size-11 items-center justify-center rounded-lg hover:bg-sage-50 disabled:opacity-30" aria-label={`Move ${category.name} down`}>
                    <ArrowDown className="size-4.5" aria-hidden="true" />
                  </button>
                  <Button variant="secondary" size="sm" onClick={() => openEdit(category)} aria-label={`Edit ${category.name}`} icon={<Pencil className="size-4" aria-hidden="true" />}>
                    Edit
                  </Button>
                  <button type="button" onClick={() => setToDelete(category)} className="inline-flex size-11 items-center justify-center rounded-lg text-danger hover:bg-danger-50" aria-label={`Delete ${category.name}`}>
                    <Trash2 className="size-4.5" aria-hidden="true" />
                  </button>
                </div>
              </li>
            );
          })}
        </ol>
      )}

      <Dialog
        open={Boolean(editing)}
        onClose={() => setEditing(null)}
        title={editing?.isNew ? "New category" : `Edit ${editing?.name || "category"}`}
        footer={
          <>
            <Button variant="secondary" onClick={() => setEditing(null)} disabled={pending}>
              Cancel
            </Button>
            <Button onClick={save} loading={pending}>
              {editing?.isNew ? "Create category" : "Save category"}
            </Button>
          </>
        }
      >
        {editing && (
          <form
            className="space-y-5"
            noValidate
            onSubmit={(event) => {
              event.preventDefault();
              save();
            }}
          >
            <Field id="c-name" label="Name" required error={errors.name}>
              <Input
                id="c-name"
                value={editing.name}
                maxLength={80}
                onChange={(event) => {
                  const name = event.target.value;
                  setEditing({ ...editing, name, slug: editing.slugEdited ? editing.slug : slugify(name) });
                }}
                {...describedBy("c-name", { error: errors.name })}
              />
            </Field>
            <Field id="c-slug" label="URL slug" hint={`/menu?category=${editing.slug || "…"}`} required error={errors.slug}>
              <Input id="c-slug" value={editing.slug} maxLength={80} onChange={(event) => setEditing({ ...editing, slug: slugify(event.target.value, true), slugEdited: true })} {...describedBy("c-slug", { hint: true, error: errors.slug })} />
            </Field>
            <Field id="c-description" label="Description" optional error={errors.description}>
              <Textarea id="c-description" rows={2} maxLength={300} value={editing.description} onChange={(event) => setEditing({ ...editing, description: event.target.value })} />
            </Field>
            <ImageUploader
              folder="categories"
              entityId={editing.id}
              value={editing.imageUrl ? [editing.imageUrl] : []}
              onChange={(urls) => setEditing((current) => (current ? { ...current, imageUrl: urls[0] ?? "" } : current))}
              max={1}
              label="Category image (optional)"
            />
            <Checkbox id="c-active" checked={editing.isActive} onChange={(event) => setEditing({ ...editing, isActive: event.target.checked })} label="Show this category on the menu" />
            <button type="submit" className="hidden" />
          </form>
        )}
      </Dialog>

      <ConfirmDialog
        open={Boolean(toDelete)}
        onClose={() => setToDelete(null)}
        title={`Delete ${toDelete?.name ?? "category"}?`}
        confirmLabel="Delete category"
        pending={pending}
        onConfirm={() => {
          if (!toDelete) return;
          const category = toDelete;
          startTransition(async () => {
            const result = await deleteCategory(category.id);
            notify(result.ok ? "success" : "error", result.ok ? `${category.name} deleted.` : result.error);
            setToDelete(null);
          });
        }}
      >
        {(productCounts[toDelete?.id ?? ""] ?? 0) > 0
          ? "This category still has products, so it can't be deleted. Move its products to another category first, or untick “Active” to hide it."
          : "This permanently deletes the category."}
      </ConfirmDialog>
    </>
  );
}
