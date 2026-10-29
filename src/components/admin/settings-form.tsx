"use client";

import { Plus, Save, Trash2 } from "lucide-react";
import { useState, useTransition } from "react";
import { saveSettings } from "@/app/admin/actions";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Checkbox, describedBy, Field, Input, Textarea } from "@/components/ui/field";
import { weekdayNames } from "@/lib/dates";
import { paiseToRupeesInput, rupeesToPaise } from "@/lib/money";
import type { BusinessSettings } from "@/types";
import { AdminCard } from "./admin-page";
import { ImageUploader } from "./image-uploader";
import { useToast } from "./toast";

type Draft = Omit<BusinessSettings, "deliveryFee" | "tax"> & {
  deliveryFee: { mode: BusinessSettings["deliveryFee"]["mode"]; fee: string; freeAbove: string };
  tax: { enabled: boolean; label: string; ratePercent: string; inclusive: boolean };
};

function toDraft(settings: BusinessSettings): Draft {
  return {
    ...settings,
    deliveryFee: {
      mode: settings.deliveryFee.mode,
      fee: paiseToRupeesInput(settings.deliveryFee.feePaise),
      freeAbove: paiseToRupeesInput(settings.deliveryFee.freeAbovePaise),
    },
    tax: { ...settings.tax, ratePercent: String(settings.tax.ratePercent) },
  };
}

export function SettingsForm({ settings, saved }: { settings: BusinessSettings; saved: boolean }) {
  const { notify } = useToast();
  const [draft, setDraft] = useState<Draft>(() => toDraft(settings));
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const set = <K extends keyof Draft>(key: K, value: Draft[K]) => setDraft((current) => ({ ...current, [key]: value }));
  const err = (key: string) => errors[key];

  function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    const localErrors: Record<string, string> = {};
    const fee = rupeesToPaise(draft.deliveryFee.fee || "0");
    const freeAbove = rupeesToPaise(draft.deliveryFee.freeAbove || "0");
    if (fee === null) localErrors["deliveryFee.feePaise"] = "Enter an amount in rupees";
    if (freeAbove === null) localErrors["deliveryFee.freeAbovePaise"] = "Enter an amount in rupees";
    const rate = Number(draft.tax.ratePercent || 0);
    if (!Number.isFinite(rate)) localErrors["tax.ratePercent"] = "Enter a percentage";
    if (Object.keys(localErrors).length) {
      setErrors(localErrors);
      setFormError("Please fix the highlighted fields.");
      return;
    }
    const payload: BusinessSettings = {
      ...draft,
      deliveryFee: { mode: draft.deliveryFee.mode, feePaise: fee ?? 0, freeAbovePaise: freeAbove ?? 0 },
      tax: { ...draft.tax, ratePercent: rate },
      timeSlots: draft.timeSlots.map((slot) => slot.trim()).filter(Boolean),
      businessHours: draft.businessHours.filter((row) => row.label.trim() || row.value.trim()),
      testimonials: draft.testimonials.filter((row) => row.quote.trim() || row.author.trim()),
    };
    startTransition(async () => {
      const result = await saveSettings(payload);
      if (result.ok) {
        setErrors({});
        setFormError(null);
        notify("success", "Settings saved. The storefront is updated.");
      } else {
        setErrors(result.fieldErrors ?? {});
        setFormError(result.error);
        notify("error", result.error);
      }
    });
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-6 pb-24 lg:pb-0">
      {!saved && (
        <Alert tone="info" title="Using default settings">
          These values come from the site configuration. Save this form once to store your own settings.
        </Alert>
      )}

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
        <AdminCard title="Brand">
          <div className="space-y-5">
            <Field id="s-name" label="Bakery name" required error={err("bakeryName")}>
              <Input id="s-name" value={draft.bakeryName} maxLength={80} onChange={(event) => set("bakeryName", event.target.value)} {...describedBy("s-name", { error: err("bakeryName") })} />
            </Field>
            <Field id="s-tagline" label="Tagline" optional error={err("tagline")}>
              <Input id="s-tagline" value={draft.tagline} maxLength={120} onChange={(event) => set("tagline", event.target.value)} />
            </Field>
            <ImageUploader folder="branding" entityId="logo" value={draft.logoUrl ? [draft.logoUrl] : []} onChange={(urls) => set("logoUrl", urls[0] ?? "")} max={1} label="Logo (optional)" hint="A square image works best. Without a logo, the bakery name is shown." />
          </div>
        </AdminCard>

        <AdminCard title="Contact" description="Shown in the footer and used for WhatsApp orders.">
          <div className="space-y-5">
            <Field
              id="s-whatsapp"
              label="WhatsApp number for orders"
              hint="The number customers' orders are sent to, e.g. 98765 43210 or +91 98765 43210. Checkout stays disabled until this is saved."
              error={err("whatsappNumber")}
            >
              <Input id="s-whatsapp" type="tel" inputMode="tel" value={draft.whatsappNumber} onChange={(event) => set("whatsappNumber", event.target.value)} {...describedBy("s-whatsapp", { hint: true, error: err("whatsappNumber") })} />
            </Field>
            <Field id="s-email" label="Contact email" optional error={err("contactEmail")}>
              <Input id="s-email" type="email" inputMode="email" value={draft.contactEmail} onChange={(event) => set("contactEmail", event.target.value)} {...describedBy("s-email", { error: err("contactEmail") })} />
            </Field>
            <Field id="s-address" label="Pickup address or area" optional hint="Only add what you're comfortable showing publicly." error={err("pickupAddress")}>
              <Textarea id="s-address" rows={2} value={draft.pickupAddress} maxLength={300} onChange={(event) => set("pickupAddress", event.target.value)} {...describedBy("s-address", { hint: true })} />
            </Field>
          </div>
        </AdminCard>

        <AdminCard title="Opening hours" description="Leave empty to hide opening hours.">
          <RowEditor
            rows={draft.businessHours}
            onChange={(rows) => set("businessHours", rows)}
            empty={{ label: "", value: "" }}
            addLabel="Add hours"
            render={(row, update, index) => (
              <div className="grid flex-1 gap-2 sm:grid-cols-2">
                <Input aria-label={`Days, row ${index + 1}`} placeholder="e.g. Tue – Sun" value={row.label} onChange={(event) => update({ ...row, label: event.target.value })} />
                <Input aria-label={`Hours, row ${index + 1}`} placeholder="e.g. 10 am – 7 pm" value={row.value} onChange={(event) => update({ ...row, value: event.target.value })} />
              </div>
            )}
          />
          {Object.entries(errors).find(([key]) => key.startsWith("businessHours"))?.[1] && (
            <p className="mt-2 text-sm font-medium text-danger">Each row needs both days and hours.</p>
          )}
        </AdminCard>

        <AdminCard title="Pickup & delivery">
          <div className="space-y-4">
            <Checkbox id="s-pickup" checked={draft.pickupEnabled} onChange={(event) => set("pickupEnabled", event.target.checked)} label="Offer pickup" />
            <Field id="s-pickup-info" label="Pickup information" optional>
              <Textarea id="s-pickup-info" rows={2} value={draft.pickupInfo} maxLength={400} onChange={(event) => set("pickupInfo", event.target.value)} />
            </Field>
            <Checkbox id="s-delivery" checked={draft.deliveryEnabled} onChange={(event) => set("deliveryEnabled", event.target.checked)} label="Offer delivery" />
            <Field id="s-delivery-info" label="Delivery information" optional>
              <Textarea id="s-delivery-info" rows={2} value={draft.deliveryInfo} maxLength={400} onChange={(event) => set("deliveryInfo", event.target.value)} />
            </Field>
            <fieldset>
              <legend className="text-sm font-medium">Delivery fee</legend>
              <div className="mt-2 space-y-1">
                {(
                  [
                    ["quote", "Confirm on WhatsApp (varies by location)"],
                    ["flat", "Fixed fee"],
                    ["flat_free_above", "Fixed fee, free above an order value"],
                  ] as const
                ).map(([value, label]) => (
                  <label key={value} className="flex min-h-11 cursor-pointer items-center gap-3">
                    <input type="radio" name="delivery-mode" className="size-5 accent-forest" checked={draft.deliveryFee.mode === value} onChange={() => set("deliveryFee", { ...draft.deliveryFee, mode: value })} />
                    <span className="text-sm">{label}</span>
                  </label>
                ))}
              </div>
              {draft.deliveryFee.mode !== "quote" && (
                <div className="mt-3 grid gap-4 sm:grid-cols-2">
                  <Field id="s-fee" label="Fee (₹)" error={err("deliveryFee.feePaise")}>
                    <Input id="s-fee" inputMode="decimal" value={draft.deliveryFee.fee} onChange={(event) => set("deliveryFee", { ...draft.deliveryFee, fee: event.target.value })} {...describedBy("s-fee", { error: err("deliveryFee.feePaise") })} />
                  </Field>
                  {draft.deliveryFee.mode === "flat_free_above" && (
                    <Field id="s-free" label="Free above (₹)" error={err("deliveryFee.freeAbovePaise")}>
                      <Input id="s-free" inputMode="decimal" value={draft.deliveryFee.freeAbove} onChange={(event) => set("deliveryFee", { ...draft.deliveryFee, freeAbove: event.target.value })} {...describedBy("s-free", { error: err("deliveryFee.freeAbovePaise") })} />
                    </Field>
                  )}
                </div>
              )}
            </fieldset>
          </div>
        </AdminCard>

        <AdminCard title="Scheduling">
          <div className="space-y-5">
            <div className="grid gap-4 sm:grid-cols-2">
              <Field id="s-lead" label="Minimum notice (hours)" hint="e.g. 24 for one day." error={err("minLeadTimeHours")}>
                <Input id="s-lead" inputMode="numeric" value={String(draft.minLeadTimeHours)} onChange={(event) => set("minLeadTimeHours", Number(event.target.value.replace(/\D/g, "")) || 0)} {...describedBy("s-lead", { hint: true, error: err("minLeadTimeHours") })} />
              </Field>
              <Field id="s-advance" label="Book up to (days ahead)" error={err("maxAdvanceDays")}>
                <Input id="s-advance" inputMode="numeric" value={String(draft.maxAdvanceDays)} onChange={(event) => set("maxAdvanceDays", Number(event.target.value.replace(/\D/g, "")) || 1)} />
              </Field>
            </div>
            <fieldset>
              <legend className="text-sm font-medium">Days you take orders for</legend>
              <div className="mt-2 grid grid-cols-2 gap-x-4 sm:grid-cols-4">
                {weekdayNames.map((day, index) => (
                  <Checkbox
                    key={day}
                    id={`s-day-${index}`}
                    label={day}
                    checked={draft.orderingDays.includes(index)}
                    onChange={(event) =>
                      set("orderingDays", event.target.checked ? [...draft.orderingDays, index].sort() : draft.orderingDays.filter((value) => value !== index))
                    }
                  />
                ))}
              </div>
              {err("orderingDays") && <p className="text-sm font-medium text-danger">{err("orderingDays")}</p>}
            </fieldset>
            <div>
              <p className="text-sm font-medium">Time slots</p>
              <div className="mt-2">
                <RowEditor
                  rows={draft.timeSlots}
                  onChange={(rows) => set("timeSlots", rows)}
                  empty=""
                  addLabel="Add time slot"
                  render={(row, update, index) => <Input aria-label={`Time slot ${index + 1}`} className="flex-1" value={row} placeholder="e.g. Evening (5 – 8 pm)" onChange={(event) => update(event.target.value)} />}
                />
              </div>
              {err("timeSlots") && <p className="mt-1 text-sm font-medium text-danger">{err("timeSlots")}</p>}
            </div>
          </div>
        </AdminCard>

        <AdminCard title="Prices & tax" description="Currency is Indian Rupees (INR). Only enable tax if you're registered and know the correct rate.">
          <div className="space-y-4">
            <Checkbox id="s-tax" checked={draft.tax.enabled} onChange={(event) => set("tax", { ...draft.tax, enabled: event.target.checked })} label="Show tax information" />
            {draft.tax.enabled && (
              <>
                <div className="grid gap-4 sm:grid-cols-2">
                  <Field id="s-tax-label" label="Tax name">
                    <Input id="s-tax-label" value={draft.tax.label} maxLength={20} onChange={(event) => set("tax", { ...draft.tax, label: event.target.value })} />
                  </Field>
                  <Field id="s-tax-rate" label="Rate (%)" error={err("tax.ratePercent")}>
                    <Input id="s-tax-rate" inputMode="decimal" value={draft.tax.ratePercent} onChange={(event) => set("tax", { ...draft.tax, ratePercent: event.target.value })} {...describedBy("s-tax-rate", { error: err("tax.ratePercent") })} />
                  </Field>
                </div>
                <Checkbox id="s-tax-inclusive" checked={draft.tax.inclusive} onChange={(event) => set("tax", { ...draft.tax, inclusive: event.target.checked })} label="Menu prices already include tax" description="Untick to add estimated tax on top at checkout." />
              </>
            )}
          </div>
        </AdminCard>

        <AdminCard title="Social links" description="Leave empty to hide.">
          <div className="space-y-4">
            {(["instagram", "facebook", "youtube"] as const).map((network) => (
              <Field key={network} id={`s-${network}`} label={network === "youtube" ? "YouTube" : network[0]!.toUpperCase() + network.slice(1)} error={err(`socialLinks.${network}`)}>
                <Input id={`s-${network}`} type="url" inputMode="url" placeholder="https://" value={draft.socialLinks[network]} onChange={(event) => set("socialLinks", { ...draft.socialLinks, [network]: event.target.value })} {...describedBy(`s-${network}`, { error: err(`socialLinks.${network}`) })} />
              </Field>
            ))}
          </div>
        </AdminCard>

        <AdminCard title="Announcement banner">
          <div className="space-y-4">
            <Checkbox id="s-announce" checked={draft.announcement.enabled} onChange={(event) => set("announcement", { ...draft.announcement, enabled: event.target.checked })} label="Show an announcement at the top of the site" />
            <Field id="s-announce-text" label="Message" error={err("announcement.text")}>
              <Input id="s-announce-text" value={draft.announcement.text} maxLength={160} placeholder="e.g. Festive orders are now open" onChange={(event) => set("announcement", { ...draft.announcement, text: event.target.value })} />
            </Field>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field id="s-announce-link" label="Link" optional>
                <Input id="s-announce-link" value={draft.announcement.linkUrl} placeholder="/menu" onChange={(event) => set("announcement", { ...draft.announcement, linkUrl: event.target.value })} />
              </Field>
              <Field id="s-announce-label" label="Link text" optional>
                <Input id="s-announce-label" value={draft.announcement.linkLabel} maxLength={40} onChange={(event) => set("announcement", { ...draft.announcement, linkLabel: event.target.value })} />
              </Field>
            </div>
          </div>
        </AdminCard>

        <AdminCard title="Bakery story" description="Shown on the home page. Leave the text empty to hide the section.">
          <div className="space-y-4">
            <Field id="s-story-heading" label="Heading">
              <Input id="s-story-heading" value={draft.story.heading} maxLength={80} onChange={(event) => set("story", { ...draft.story, heading: event.target.value })} />
            </Field>
            <Field id="s-story-body" label="Story" hint="Leave a blank line between paragraphs.">
              <Textarea id="s-story-body" rows={6} value={draft.story.body} maxLength={2000} onChange={(event) => set("story", { ...draft.story, body: event.target.value })} {...describedBy("s-story-body", { hint: true })} />
            </Field>
          </div>
        </AdminCard>

        <AdminCard title="Testimonials" description="Only add genuine reviews, with the customer's permission. The section stays hidden while this list is empty.">
          <RowEditor
            rows={draft.testimonials}
            onChange={(rows) => set("testimonials", rows)}
            empty={{ quote: "", author: "" }}
            addLabel="Add testimonial"
            render={(row, update, index) => (
              <div className="grid flex-1 gap-2">
                <Textarea aria-label={`Testimonial ${index + 1} quote`} rows={2} value={row.quote} maxLength={400} placeholder="What the customer said" onChange={(event) => update({ ...row, quote: event.target.value })} />
                <Input aria-label={`Testimonial ${index + 1} name`} value={row.author} maxLength={80} placeholder="Customer name" onChange={(event) => update({ ...row, author: event.target.value })} />
              </div>
            )}
          />
        </AdminCard>
      </div>

      {formError && (
        <Alert tone="error" live>
          {formError}
        </Alert>
      )}

      <div className="fixed inset-x-0 bottom-0 z-20 border-t border-line bg-surface/95 px-safe py-3 pb-[max(env(safe-area-inset-bottom),0.75rem)] backdrop-blur lg:static lg:border-0 lg:bg-transparent lg:p-0">
        <div className="flex justify-end">
          <Button type="submit" loading={pending} icon={<Save className="size-4.5" aria-hidden="true" />}>
            Save settings
          </Button>
        </div>
      </div>
    </form>
  );
}

function RowEditor<T>({
  rows,
  onChange,
  empty,
  addLabel,
  render,
}: {
  rows: T[];
  onChange: (rows: T[]) => void;
  empty: T;
  addLabel: string;
  render: (row: T, update: (next: T) => void, index: number) => React.ReactNode;
}) {
  return (
    <div className="space-y-2">
      {rows.map((row, index) => (
        <div key={index} className="flex items-start gap-2">
          {render(row, (next) => onChange(rows.map((current, i) => (i === index ? next : current))), index)}
          <button type="button" onClick={() => onChange(rows.filter((_, i) => i !== index))} className="inline-flex size-12 shrink-0 items-center justify-center rounded-lg text-danger hover:bg-danger-50" aria-label={`Remove row ${index + 1}`}>
            <Trash2 className="size-4.5" aria-hidden="true" />
          </button>
        </div>
      ))}
      <Button type="button" variant="secondary" size="sm" onClick={() => onChange([...rows, empty])} icon={<Plus className="size-4" aria-hidden="true" />}>
        {addLabel}
      </Button>
    </div>
  );
}
