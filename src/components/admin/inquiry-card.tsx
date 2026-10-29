"use client";

import { MessageCircle, Trash2 } from "lucide-react";
import { useState, useTransition } from "react";
import { deleteInquiry, updateInquiry } from "@/app/admin/actions";
import { Button } from "@/components/ui/button";
import { Select, Textarea } from "@/components/ui/field";
import { formatDisplayDate } from "@/lib/dates";
import { formatPrice } from "@/lib/money";
import { formatPhoneForDisplay, toWhatsAppDigits } from "@/lib/phone";
import { inquiryStatusValues } from "@/lib/validation/schemas";
import type { CustomCakeInquiry, OrderInquiry } from "@/types";
import { ConfirmDialog } from "./confirm-dialog";
import { InquiryStatusBadge, inquiryStatusLabels } from "./status-badge";
import { useToast } from "./toast";

type Props = { kind: "order"; inquiry: OrderInquiry } | { kind: "custom"; inquiry: CustomCakeInquiry };

function formatCreated(iso: string) {
  if (!iso) return "";
  return new Intl.DateTimeFormat("en-IN", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Kolkata" }).format(new Date(iso));
}

export function InquiryCard(props: Props) {
  const { kind, inquiry } = props;
  const { notify } = useToast();
  const [status, setStatus] = useState<string>(inquiry.status);
  const [note, setNote] = useState(inquiry.ownerNote);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [pending, startTransition] = useTransition();
  const dirty = status !== inquiry.status || note !== inquiry.ownerNote;
  const customerDigits = toWhatsAppDigits(inquiry.customerPhone);
  const idPrefix = `${kind}-${inquiry.id}`;

  return (
    <article className="rounded-2xl border border-line bg-surface p-4 shadow-soft sm:p-5" aria-labelledby={`${idPrefix}-title`}>
      <header className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0">
          <h3 id={`${idPrefix}-title`} className="font-sans text-lg font-semibold">
            {inquiry.customerName}
          </h3>
          <p className="text-sm text-muted">
            <span className="font-mono">{inquiry.reference}</span> · received {formatCreated(inquiry.createdAt)}
          </p>
        </div>
        <InquiryStatusBadge status={inquiry.status} />
      </header>

      <dl className="mt-4 grid gap-x-6 gap-y-2 text-sm sm:grid-cols-2">
        <div>
          <dt className="text-muted">Requested date</dt>
          <dd className="font-medium">{formatDisplayDate(inquiry.preferredDate)}</dd>
        </div>
        <div>
          <dt className="text-muted">WhatsApp</dt>
          <dd className="font-medium">{formatPhoneForDisplay(inquiry.customerPhone)}</dd>
        </div>
        {props.kind === "order" ? (
          <>
            <div>
              <dt className="text-muted">Fulfilment</dt>
              <dd className="font-medium">
                {props.inquiry.fulfilment === "delivery" ? "Delivery" : "Pickup"} · {props.inquiry.timeSlot}
              </dd>
            </div>
            {props.inquiry.fulfilment === "delivery" && (
              <div>
                <dt className="text-muted">Address</dt>
                <dd className="wrap-break-word font-medium">
                  {props.inquiry.addressLine}
                  {props.inquiry.postalCode && ` – ${props.inquiry.postalCode}`}
                </dd>
              </div>
            )}
          </>
        ) : (
          <>
            <div>
              <dt className="text-muted">Occasion</dt>
              <dd className="font-medium">{props.inquiry.occasion}</dd>
            </div>
            <div>
              <dt className="text-muted">Size · budget</dt>
              <dd className="font-medium">
                {props.inquiry.servings} · {props.inquiry.budget}
              </dd>
            </div>
            {props.inquiry.flavour && (
              <div>
                <dt className="text-muted">Flavour</dt>
                <dd className="font-medium">{props.inquiry.flavour}</dd>
              </div>
            )}
          </>
        )}
      </dl>

      {props.kind === "order" ? (
        <div className="mt-4 rounded-xl bg-ivory p-3">
          <p className="text-xs font-semibold uppercase tracking-wider text-muted">Items (prices at time of inquiry)</p>
          <ul className="mt-2 space-y-1.5 text-sm">
            {props.inquiry.lines.map((line, index) => (
              <li key={index} className="flex justify-between gap-3">
                <span className="min-w-0">
                  {line.productName}
                  {line.variantLabel && ` (${line.variantLabel})`} × {line.quantity}
                  {line.addOns.length > 0 && <span className="block text-muted">+ {line.addOns.map((addOn) => addOn.label).join(", ")}</span>}
                  {line.inscription && <span className="block wrap-break-word text-muted">“{line.inscription}”</span>}
                </span>
                <span className="shrink-0 font-medium">{formatPrice(line.lineTotalPaise)}</span>
              </li>
            ))}
          </ul>
          <p className="mt-2 flex justify-between border-t border-line pt-2 text-sm font-semibold">
            <span>Estimated total{props.inquiry.totals.deliveryFeePaise === null && props.inquiry.fulfilment === "delivery" ? " (+ delivery)" : ""}</span>
            <span>{formatPrice(props.inquiry.totals.totalPaise)}</span>
          </p>
          {props.inquiry.instructions && <p className="mt-2 whitespace-pre-line wrap-break-word text-sm text-muted">Notes: {props.inquiry.instructions}</p>}
        </div>
      ) : (
        <div className="mt-4 rounded-xl bg-ivory p-3 text-sm">
          <p className="text-xs font-semibold uppercase tracking-wider text-muted">Design / theme</p>
          <p className="mt-1 whitespace-pre-line wrap-break-word">{props.inquiry.design}</p>
        </div>
      )}

      <div className="mt-4 grid gap-3 border-t border-line pt-4 md:grid-cols-[14rem_1fr]">
        <div>
          <label htmlFor={`${idPrefix}-status`} className="text-sm font-medium">
            Status
          </label>
          <Select id={`${idPrefix}-status`} value={status} onChange={(event) => setStatus(event.target.value)}>
            {inquiryStatusValues.map((value) => (
              <option key={value} value={value}>
                {inquiryStatusLabels[value]}
              </option>
            ))}
          </Select>
        </div>
        <div>
          <label htmlFor={`${idPrefix}-note`} className="text-sm font-medium">
            Private note
          </label>
          <Textarea id={`${idPrefix}-note`} rows={2} className="min-h-12" value={note} maxLength={1000} onChange={(event) => setNote(event.target.value)} placeholder="e.g. Paid advance, collect at 5 pm" />
        </div>
      </div>
      <div className="mt-3 flex flex-wrap items-center gap-2">
        <Button
          size="sm"
          disabled={!dirty}
          loading={pending && dirty}
          onClick={() =>
            startTransition(async () => {
              const result = await updateInquiry(kind, inquiry.id, { status, ownerNote: note });
              notify(result.ok ? "success" : "error", result.ok ? "Inquiry updated." : result.error);
            })
          }
        >
          Save
        </Button>
        {customerDigits && (
          <a
            href={`https://wa.me/${customerDigits}?text=${encodeURIComponent(`Hello ${inquiry.customerName}, thank you for your inquiry (${inquiry.reference}).`)}`}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-10 items-center gap-1.5 rounded-full px-3 text-sm font-medium text-terracotta-deep hover:bg-terracotta-50"
          >
            <MessageCircle className="size-4" aria-hidden="true" />
            Message customer
          </a>
        )}
        <button
          type="button"
          onClick={() => setConfirmDelete(true)}
          className="ml-auto inline-flex min-h-10 items-center gap-1.5 rounded-full px-3 text-sm font-medium text-danger hover:bg-danger-50"
        >
          <Trash2 className="size-4" aria-hidden="true" />
          Delete
        </button>
      </div>

      <ConfirmDialog
        open={confirmDelete}
        onClose={() => setConfirmDelete(false)}
        title="Delete this inquiry?"
        confirmLabel="Delete inquiry"
        pending={pending}
        onConfirm={() =>
          startTransition(async () => {
            const result = await deleteInquiry(kind, inquiry.id);
            notify(result.ok ? "success" : "error", result.ok ? "Inquiry deleted." : result.error);
            setConfirmDelete(false);
          })
        }
      >
        This permanently removes {inquiry.customerName}&apos;s details and request ({inquiry.reference}).
      </ConfirmDialog>
    </article>
  );
}
