"use client";

import { ImageIcon, MessageCircle } from "lucide-react";
import { useState, useTransition } from "react";
import { submitCustomCakeInquiry, type WhatsAppHandoff as Handoff } from "@/app/actions/inquiries";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Checkbox, describedBy, Field, Input, Select, Textarea } from "@/components/ui/field";
import { earliestOrderDate, formatDisplayDate, latestOrderDate, validateOrderDate } from "@/lib/dates";
import { normalizeCustomerPhone } from "@/lib/phone";
import { budgetRanges, customCakeInquiryInputSchema, occasions, toFieldErrors } from "@/lib/validation/schemas";
import { focusFirstError, honeypotProps } from "./form-utils";
import { NotConfiguredNote } from "./not-configured-note";
import { WhatsAppHandoff } from "./whatsapp-handoff";

const ID = "custom";

type CustomCakeFormProps = {
  orderingConfigured: boolean;
  minLeadTimeHours: number;
  orderingDays: number[];
  maxAdvanceDays: number;
};

export function CustomCakeForm({ orderingConfigured, minLeadTimeHours, orderingDays, maxAdvanceDays }: CustomCakeFormProps) {
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [handoff, setHandoff] = useState<Handoff | null>(null);
  const [dates, setDates] = useState<{ min: string; max: string } | null>(null);
  const [pending, startTransition] = useTransition();
  const scheduling = { leadTimeHours: minLeadTimeHours, orderingDays, maxAdvanceDays: Math.max(maxAdvanceDays, 180) };

  // Date limits depend on "now", so they are computed in the browser only.
  function ensureDates() {
    if (dates) return dates;
    const now = new Date();
    const next = { min: earliestOrderDate(now, scheduling), max: latestOrderDate(now, scheduling) };
    setDates(next);
    return next;
  }

  if (handoff) return <WhatsAppHandoff handoff={handoff} />;

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError(null);
    const form = new FormData(event.currentTarget);
    const payload = {
      occasion: String(form.get("occasion") ?? ""),
      servings: String(form.get("servings") ?? ""),
      flavour: String(form.get("flavour") ?? ""),
      design: String(form.get("design") ?? ""),
      preferredDate: String(form.get("preferredDate") ?? ""),
      budget: String(form.get("budget") ?? ""),
      customerName: String(form.get("customerName") ?? ""),
      customerPhone: String(form.get("customerPhone") ?? ""),
      consent: form.get("consent") === "on",
      website: String(form.get("website") ?? ""),
    };
    const parsed = customCakeInquiryInputSchema.safeParse(payload);
    const errors = parsed.success ? {} : toFieldErrors(parsed.error);
    if (!errors.customerPhone && payload.customerPhone && !normalizeCustomerPhone(payload.customerPhone)) {
      errors.customerPhone = "Enter a 10-digit mobile number or an international number starting with +";
    }
    if (!errors.preferredDate && payload.preferredDate) {
      const dateError = validateOrderDate(payload.preferredDate, new Date(), scheduling);
      if (dateError) errors.preferredDate = dateError;
    }
    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      setFormError("Please check the highlighted fields.");
      focusFirstError(errors, ID);
      return;
    }
    setFieldErrors({});
    startTransition(async () => {
      const result = await submitCustomCakeInquiry(payload);
      if (result.ok) {
        setHandoff(result.data);
        window.scrollTo({ top: 0, behavior: "smooth" });
      } else {
        setFormError(result.error);
        if (result.fieldErrors) {
          setFieldErrors(result.fieldErrors);
          focusFirstError(result.fieldErrors, ID);
        }
      }
    });
  }

  const err = (key: string) => fieldErrors[key];

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-8">
      {!orderingConfigured && (
        <Alert tone="warning" title="Inquiries aren't set up yet">
          The bakery hasn&apos;t added its WhatsApp number, so inquiries can&apos;t be sent from this website yet.
        </Alert>
      )}

      <fieldset className="flex flex-col gap-5 rounded-2xl border border-line bg-surface p-5 sm:p-6">
        <legend className="float-left w-full font-serif text-2xl font-semibold">About the cake</legend>
        <div className="grid gap-5 sm:grid-cols-2">
          <Field id={`${ID}-occasion`} label="Occasion" required error={err("occasion")}>
            <Select id={`${ID}-occasion`} name="occasion" defaultValue="" required {...describedBy(`${ID}-occasion`, { error: err("occasion") })}>
              <option value="" disabled>
                Choose an occasion
              </option>
              {occasions.map((occasion) => (
                <option key={occasion}>{occasion}</option>
              ))}
            </Select>
          </Field>
          <Field id={`${ID}-servings`} label="Approximate size or servings" required error={err("servings")}>
            <Input
              id={`${ID}-servings`}
              name="servings"
              placeholder="e.g. 1.5 kg, or about 20 people"
              maxLength={60}
              required
              {...describedBy(`${ID}-servings`, { error: err("servings") })}
            />
          </Field>
          <Field id={`${ID}-flavour`} label="Flavour preference" optional error={err("flavour")}>
            <Input
              id={`${ID}-flavour`}
              name="flavour"
              placeholder="e.g. chocolate truffle, vanilla & berry"
              maxLength={120}
              {...describedBy(`${ID}-flavour`, { error: err("flavour") })}
            />
          </Field>
          <Field id={`${ID}-budget`} label="Budget range" required error={err("budget")}>
            <Select id={`${ID}-budget`} name="budget" defaultValue="" required {...describedBy(`${ID}-budget`, { error: err("budget") })}>
              <option value="" disabled>
                Choose a range
              </option>
              {budgetRanges.map((budget) => (
                <option key={budget}>{budget}</option>
              ))}
            </Select>
          </Field>
        </div>
        <Field
          id={`${ID}-design`}
          label="Design or theme"
          required
          hint="Colours, characters, number of tiers, toppers, message on the cake…"
          error={err("design")}
        >
          <Textarea
            id={`${ID}-design`}
            name="design"
            rows={5}
            maxLength={1500}
            required
            {...describedBy(`${ID}-design`, { hint: true, error: err("design") })}
          />
        </Field>
        <Field
          id={`${ID}-preferredDate`}
          label="Date needed"
          required
          hint={dates ? `Earliest: ${formatDisplayDate(dates.min)}. More notice helps for detailed designs.` : "More notice helps for detailed designs."}
          error={err("preferredDate")}
        >
          <Input
            id={`${ID}-preferredDate`}
            name="preferredDate"
            type="date"
            min={dates?.min}
            max={dates?.max}
            onFocus={ensureDates}
            onPointerDown={ensureDates}
            required
            {...describedBy(`${ID}-preferredDate`, { hint: true, error: err("preferredDate") })}
          />
        </Field>
        <p className="flex items-start gap-2.5 rounded-xl bg-sage-50 px-4 py-3 text-sm text-forest">
          <ImageIcon className="mt-0.5 size-4.5 shrink-0" aria-hidden="true" />
          Have reference pictures? Share them in the WhatsApp chat after sending your inquiry.
        </p>
      </fieldset>

      <fieldset className="flex flex-col gap-5 rounded-2xl border border-line bg-surface p-5 sm:p-6">
        <legend className="float-left w-full font-serif text-2xl font-semibold">Your details</legend>
        <div className="grid gap-5 sm:grid-cols-2">
          <Field id={`${ID}-customerName`} label="Full name" required error={err("customerName")}>
            <Input
              id={`${ID}-customerName`}
              name="customerName"
              autoComplete="name"
              maxLength={80}
              required
              {...describedBy(`${ID}-customerName`, { error: err("customerName") })}
            />
          </Field>
          <Field id={`${ID}-customerPhone`} label="WhatsApp number" required hint="10-digit mobile, or include the country code." error={err("customerPhone")}>
            <Input
              id={`${ID}-customerPhone`}
              name="customerPhone"
              type="tel"
              inputMode="tel"
              autoComplete="tel"
              maxLength={24}
              required
              {...describedBy(`${ID}-customerPhone`, { hint: true, error: err("customerPhone") })}
            />
          </Field>
        </div>
        <div>
          <Checkbox
            id={`${ID}-consent`}
            name="consent"
            label="I agree to share these details with the bakery on WhatsApp to discuss my cake."
            aria-invalid={err("consent") ? true : undefined}
            aria-describedby={err("consent") ? `${ID}-consent-error` : undefined}
          />
          {err("consent") && (
            <p id={`${ID}-consent-error`} className="text-sm font-medium text-danger" role="alert">
              {err("consent")}
            </p>
          )}
        </div>
        <div className="absolute -left-[9999px] h-px w-px overflow-hidden" aria-hidden="true">
          <label htmlFor={`${ID}-website`}>Leave this field empty</label>
          <input id={`${ID}-website`} {...honeypotProps} />
        </div>
      </fieldset>

      {formError && <Alert tone="error" live>{formError}</Alert>}

      <div className="space-y-3">
        <Button
          type="submit"
          size="lg"
          className="w-full sm:w-auto"
          loading={pending}
          disabled={!orderingConfigured}
          aria-describedby={!orderingConfigured ? `${ID}-not-configured` : undefined}
          icon={<MessageCircle className="size-5" aria-hidden="true" />}
        >
          {pending ? "Preparing your message…" : "Continue to WhatsApp"}
        </Button>
        {!orderingConfigured && <NotConfiguredNote id={`${ID}-not-configured`} />}
        <p className="text-sm text-muted">Custom cakes are confirmed by the bakery after discussing the design and price with you.</p>
      </div>
    </form>
  );
}
