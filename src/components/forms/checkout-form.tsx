"use client";

import { Bike, MessageCircle, ShoppingBasket, Store } from "lucide-react";
import Link from "next/link";
import { useMemo, useState, useTransition } from "react";
import { submitOrderInquiry, type WhatsAppHandoff as Handoff } from "@/app/actions/inquiries";
import { useReconciledBasket } from "@/components/cart/basket-view";
import { Alert } from "@/components/ui/alert";
import { Button, ButtonLink } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { Checkbox, describedBy, Field, Input, Select, Textarea } from "@/components/ui/field";
import { basketActions } from "@/lib/cart/store";
import { cn } from "@/lib/cn";
import { earliestOrderDate, formatDisplayDate, formatLeadTime, latestOrderDate, validateOrderDate, weekdayNames } from "@/lib/dates";
import { formatPrice } from "@/lib/money";
import { requiredLeadTimeHours } from "@/lib/ordering/prepare";
import { normalizeCustomerPhone, toWhatsAppDigits } from "@/lib/phone";
import { computeTotals } from "@/lib/pricing";
import { orderInquiryInputSchema, toFieldErrors } from "@/lib/validation/schemas";
import type { BusinessSettings, Fulfilment, Product } from "@/types";
import { focusFirstError, honeypotProps } from "./form-utils";
import { NotConfiguredNote } from "./not-configured-note";
import { WhatsAppHandoff } from "./whatsapp-handoff";

const ID = "checkout";

type CheckoutFormProps = { products: Product[]; settings: BusinessSettings };

export function CheckoutForm({ products, settings }: CheckoutFormProps) {
  const { priced, unavailable, hydrated, productsById } = useReconciledBasket(products);
  const [fulfilment, setFulfilment] = useState<Fulfilment>(settings.pickupEnabled || !settings.deliveryEnabled ? "pickup" : "delivery");
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [handoff, setHandoff] = useState<Handoff | null>(null);
  const [pending, startTransition] = useTransition();

  const orderingConfigured = Boolean(toWhatsAppDigits(settings.whatsappNumber));
  const totals = computeTotals(priced, settings, fulfilment);
  const leadTimeHours = requiredLeadTimeHours(
    priced.flatMap((line) => {
      const product = productsById.get(line.productId);
      return product ? [product] : [];
    }),
    settings,
  );
  const scheduling = useMemo(
    () => ({ leadTimeHours, orderingDays: settings.orderingDays, maxAdvanceDays: settings.maxAdvanceDays }),
    [leadTimeHours, settings.orderingDays, settings.maxAdvanceDays],
  );

  if (!hydrated) {
    return (
      <div className="h-96 animate-pulse rounded-3xl bg-cream" aria-busy="true">
        <span className="sr-only" role="status">
          Loading checkout…
        </span>
      </div>
    );
  }

  if (handoff) {
    return (
      <div className="mx-auto max-w-2xl">
        <WhatsAppHandoff handoff={handoff}>
          <div className="mt-6 flex flex-col gap-3 border-t border-line pt-6 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-sm text-muted">Sent the message? You can clear your basket now.</p>
            <Button
              variant="secondary"
              onClick={() => {
                basketActions.clear();
                setHandoff(null);
              }}
            >
              I&apos;ve sent it — clear basket
            </Button>
          </div>
        </WhatsAppHandoff>
      </div>
    );
  }

  if (priced.length === 0 && unavailable.length === 0) {
    return (
      <EmptyState
        icon={<ShoppingBasket className="size-6" aria-hidden="true" />}
        title="Your basket is empty"
        action={<ButtonLink href="/menu">Browse the menu</ButtonLink>}
      >
        Add something delicious before checking out.
      </EmptyState>
    );
  }

  // Dates are computed only in the browser, after hydration.
  const now = new Date();
  const minDate = earliestOrderDate(now, scheduling);
  const maxDate = latestOrderDate(now, scheduling);
  const closedDays = [0, 1, 2, 3, 4, 5, 6].filter((day) => !settings.orderingDays.includes(day));

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError(null);
    const form = new FormData(event.currentTarget);
    const payload = {
      items: priced.map((line) => ({
        productId: line.productId,
        variantId: line.variantId,
        addOnIds: line.addOns.map((addOn) => addOn.id),
        quantity: line.quantity,
        inscription: line.inscription,
      })),
      customerName: String(form.get("customerName") ?? ""),
      customerPhone: String(form.get("customerPhone") ?? ""),
      fulfilment,
      addressLine: String(form.get("addressLine") ?? ""),
      postalCode: String(form.get("postalCode") ?? ""),
      preferredDate: String(form.get("preferredDate") ?? ""),
      timeSlot: String(form.get("timeSlot") ?? ""),
      instructions: String(form.get("instructions") ?? ""),
      consent: form.get("consent") === "on",
      website: String(form.get("website") ?? ""),
    };

    const parsed = orderInquiryInputSchema.safeParse(payload);
    const errors = parsed.success ? {} : toFieldErrors(parsed.error);
    if (!errors.customerPhone && payload.customerPhone && !normalizeCustomerPhone(payload.customerPhone)) {
      errors.customerPhone = "Enter a 10-digit mobile number or an international number starting with +";
    }
    if (!errors.preferredDate && payload.preferredDate) {
      const dateError = validateOrderDate(payload.preferredDate, new Date(), scheduling);
      if (dateError) errors.preferredDate = dateError;
    }
    delete errors.items;
    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      setFormError("Please check the highlighted fields.");
      focusFirstError(errors, ID);
      return;
    }
    setFieldErrors({});

    startTransition(async () => {
      const result = await submitOrderInquiry(payload);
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
    <div className="grid gap-8 lg:grid-cols-[1fr_24rem] lg:items-start xl:grid-cols-[1fr_26rem]">
      <form onSubmit={handleSubmit} noValidate className="space-y-8" aria-describedby={formError ? `${ID}-form-error` : undefined}>
        {!orderingConfigured && (
          <Alert tone="warning" title="Ordering isn't set up yet">
            The bakery hasn&apos;t added its WhatsApp number, so orders can&apos;t be sent from this website yet. Please check back soon.
          </Alert>
        )}
        {unavailable.length > 0 && (
          <Alert tone="warning" title="Some basket items are unavailable">
            They won&apos;t be included.{" "}
            <Link href="/cart" className="font-semibold underline">
              Review your basket
            </Link>
            .
          </Alert>
        )}

        <fieldset className="flex flex-col gap-5 rounded-2xl border border-line bg-surface p-5 sm:p-6">
          <legend className="float-left w-full font-serif text-2xl font-semibold">Your details</legend>
          <div className="grid gap-5 sm:grid-cols-2">
            <Field id={`${ID}-customerName`} label="Full name" required error={err("customerName")}>
              <Input
                id={`${ID}-customerName`}
                name="customerName"
                autoComplete="name"
                required
                maxLength={80}
                {...describedBy(`${ID}-customerName`, { error: err("customerName") })}
              />
            </Field>
            <Field
              id={`${ID}-customerPhone`}
              label="WhatsApp number"
              required
              hint="10-digit mobile, or include the country code."
              error={err("customerPhone")}
            >
              <Input
                id={`${ID}-customerPhone`}
                name="customerPhone"
                type="tel"
                inputMode="tel"
                autoComplete="tel"
                required
                maxLength={24}
                placeholder="98765 43210"
                {...describedBy(`${ID}-customerPhone`, { hint: true, error: err("customerPhone") })}
              />
            </Field>
          </div>
        </fieldset>

        <fieldset className="flex flex-col gap-5 rounded-2xl border border-line bg-surface p-5 sm:p-6">
          <legend className="float-left w-full font-serif text-2xl font-semibold">Pickup or delivery</legend>
          <div className="grid gap-3 sm:grid-cols-2" role="radiogroup" aria-label="Pickup or delivery">
            <FulfilmentOption
              value="pickup"
              icon={<Store className="size-5" aria-hidden="true" />}
              title="Pickup"
              detail={settings.pickupEnabled ? "Collect from the bakery" : "Not available right now"}
              checked={fulfilment === "pickup"}
              disabled={!settings.pickupEnabled}
              onSelect={setFulfilment}
            />
            <FulfilmentOption
              value="delivery"
              icon={<Bike className="size-5" aria-hidden="true" />}
              title="Delivery"
              detail={settings.deliveryEnabled ? "Delivered to your address" : "Not available right now"}
              checked={fulfilment === "delivery"}
              disabled={!settings.deliveryEnabled}
              onSelect={setFulfilment}
            />
          </div>
          {err("fulfilment") && <p className="text-sm font-medium text-danger">{err("fulfilment")}</p>}
          <p className="text-sm text-muted">{fulfilment === "pickup" ? settings.pickupInfo : settings.deliveryInfo}</p>

          {fulfilment === "delivery" && (
            <div className="grid gap-5 sm:grid-cols-[1fr_10rem]">
              <Field id={`${ID}-addressLine`} label="Delivery address" required error={err("addressLine")}>
                <Textarea
                  id={`${ID}-addressLine`}
                  name="addressLine"
                  autoComplete="street-address"
                  rows={3}
                  maxLength={400}
                  required
                  placeholder="House / flat, street, area, city"
                  {...describedBy(`${ID}-addressLine`, { error: err("addressLine") })}
                />
              </Field>
              <Field id={`${ID}-postalCode`} label="PIN code" optional error={err("postalCode")}>
                <Input
                  id={`${ID}-postalCode`}
                  name="postalCode"
                  autoComplete="postal-code"
                  inputMode="numeric"
                  maxLength={12}
                  {...describedBy(`${ID}-postalCode`, { error: err("postalCode") })}
                />
              </Field>
            </div>
          )}

          <div className="grid gap-5 sm:grid-cols-2">
            <Field
              id={`${ID}-preferredDate`}
              label="Preferred date"
              required
              hint={
                <>
                  Earliest: {formatDisplayDate(minDate)} ({formatLeadTime(leadTimeHours)} notice)
                  {closedDays.length > 0 && <>. No orders on {closedDays.map((day) => weekdayNames[day]).join(", ")}</>}.
                </>
              }
              error={err("preferredDate")}
            >
              <Input
                id={`${ID}-preferredDate`}
                name="preferredDate"
                type="date"
                min={minDate}
                max={maxDate}
                required
                {...describedBy(`${ID}-preferredDate`, { hint: true, error: err("preferredDate") })}
              />
            </Field>
            <Field id={`${ID}-timeSlot`} label="Preferred time" required error={err("timeSlot")}>
              <Select
                id={`${ID}-timeSlot`}
                name="timeSlot"
                required
                defaultValue=""
                {...describedBy(`${ID}-timeSlot`, { error: err("timeSlot") })}
              >
                <option value="" disabled>
                  Choose a time slot
                </option>
                {settings.timeSlots.map((slot) => (
                  <option key={slot} value={slot}>
                    {slot}
                  </option>
                ))}
              </Select>
            </Field>
          </div>
        </fieldset>

        <fieldset className="flex flex-col gap-5 rounded-2xl border border-line bg-surface p-5 sm:p-6">
          <legend className="float-left w-full font-serif text-2xl font-semibold">Anything else?</legend>
          <Field
            id={`${ID}-instructions`}
            label="Special instructions"
            optional
            hint="Allergies, design notes or a message for the cake if you didn't add one already."
            error={err("instructions")}
          >
            <Textarea
              id={`${ID}-instructions`}
              name="instructions"
              rows={4}
              maxLength={1000}
              {...describedBy(`${ID}-instructions`, { hint: true, error: err("instructions") })}
            />
          </Field>
          <div>
            <Checkbox
              id={`${ID}-consent`}
              name="consent"
              required
              label="I agree to share these details with the bakery on WhatsApp to arrange my order."
              description="Your details are used only for this order inquiry."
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

        {formError && (
          <Alert tone="error" live className="scroll-mt-24">
            <span id={`${ID}-form-error`}>{formError}</span>
          </Alert>
        )}

        <div className="space-y-3">
          <Button
            type="submit"
            size="lg"
            className="w-full sm:w-auto"
            loading={pending}
            disabled={!orderingConfigured || priced.length === 0}
            aria-describedby={!orderingConfigured ? `${ID}-not-configured` : undefined}
            icon={<MessageCircle className="size-5" aria-hidden="true" />}
          >
            {pending ? "Preparing your message…" : "Continue to WhatsApp"}
          </Button>
          {!orderingConfigured && <NotConfiguredNote id={`${ID}-not-configured`} />}
          <p className="text-sm text-muted">
            Next, we&apos;ll show your order message. You&apos;ll open WhatsApp and press Send — the bakery then confirms your order.
          </p>
        </div>
      </form>

      <aside aria-labelledby="checkout-summary-title" className="rounded-2xl border border-line bg-surface p-5 shadow-soft sm:p-6 lg:sticky lg:top-24">
        <h2 id="checkout-summary-title" className="text-2xl font-semibold">
          Order summary
        </h2>
        <ul role="list" className="mt-4 divide-y divide-line">
          {priced.map((line, index) => (
            <li key={`${line.productId}-${index}`} className="flex justify-between gap-4 py-3 text-sm">
              <div className="min-w-0">
                <p className="font-medium text-espresso">
                  {line.productName} <span className="text-muted">× {line.quantity}</span>
                </p>
                {line.variantLabel && <p className="text-muted">{line.variantLabel}</p>}
                {line.addOns.length > 0 && <p className="text-muted">With {line.addOns.map((addOn) => addOn.label).join(", ")}</p>}
                {line.inscription && <p className="wrap-break-word text-muted">“{line.inscription}”</p>}
              </div>
              <p className="shrink-0 font-medium">{formatPrice(line.lineTotalPaise)}</p>
            </li>
          ))}
        </ul>
        <dl className="mt-2 space-y-2 border-t border-line pt-4 text-sm">
          <div className="flex justify-between">
            <dt className="text-muted">Subtotal</dt>
            <dd className="font-medium">{formatPrice(totals.subtotalPaise)}</dd>
          </div>
          {settings.tax.enabled && settings.tax.ratePercent > 0 && !settings.tax.inclusive && (
            <div className="flex justify-between">
              <dt className="text-muted">
                {settings.tax.label} ({settings.tax.ratePercent}%)
              </dt>
              <dd className="font-medium">{formatPrice(totals.taxPaise)}</dd>
            </div>
          )}
          {fulfilment === "delivery" && (
            <div className="flex justify-between">
              <dt className="text-muted">Delivery</dt>
              <dd className="font-medium">
                {totals.deliveryFeePaise === null ? "Confirmed on WhatsApp" : totals.deliveryFeePaise === 0 ? "Free" : formatPrice(totals.deliveryFeePaise)}
              </dd>
            </div>
          )}
          <div className="flex justify-between border-t border-line pt-3 text-base">
            <dt className="font-semibold">Estimated total</dt>
            <dd className="font-semibold">{formatPrice(totals.totalPaise)}</dd>
          </div>
        </dl>
        {settings.tax.enabled && settings.tax.inclusive && settings.tax.ratePercent > 0 && (
          <p className="mt-2 text-xs text-muted">
            Prices include {settings.tax.ratePercent}% {settings.tax.label}.
          </p>
        )}
        <p className="mt-3 text-xs leading-relaxed text-muted">
          The bakery confirms the final total and payment details on WhatsApp. Nothing is charged on this website.
        </p>
        <Link href="/cart" className="mt-3 inline-flex min-h-10 items-center text-sm font-medium text-forest hover:underline">
          Edit basket
        </Link>
      </aside>
    </div>
  );
}

function FulfilmentOption({
  value,
  icon,
  title,
  detail,
  checked,
  disabled,
  onSelect,
}: {
  value: Fulfilment;
  icon: React.ReactNode;
  title: string;
  detail: string;
  checked: boolean;
  disabled: boolean;
  onSelect: (value: Fulfilment) => void;
}) {
  const id = `${ID}-fulfilment-${value}`;
  return (
    <label
      htmlFor={id}
      className={cn(
        "flex min-h-16 items-center gap-3 rounded-xl border px-4 py-3 transition-colors",
        "has-focus-visible:outline-3 has-focus-visible:outline-offset-2 has-focus-visible:outline-terracotta-deep",
        checked ? "border-forest bg-sage-50 ring-1 ring-forest" : "border-line-strong",
        disabled ? "cursor-not-allowed opacity-55" : "cursor-pointer hover:border-forest",
      )}
    >
      <input
        id={id}
        type="radio"
        name="fulfilment"
        value={value}
        checked={checked}
        disabled={disabled}
        onChange={() => onSelect(value)}
        className="sr-only"
      />
      <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-surface text-forest">{icon}</span>
      <span>
        <span className="block font-semibold">{title}</span>
        <span className="block text-sm text-muted">{detail}</span>
      </span>
    </label>
  );
}
