import { Inbox } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { AdminLoading, AdminPageHeader } from "@/components/admin/admin-page";
import { InquiryCard } from "@/components/admin/inquiry-card";
import { inquiryStatusLabels } from "@/components/admin/status-badge";
import { Alert } from "@/components/ui/alert";
import { EmptyState } from "@/components/ui/empty-state";
import { cn } from "@/lib/cn";
import { getCustomInquiries, getOrderInquiries } from "@/lib/data/admin";
import { isInquiryStorageEnabled } from "@/lib/data/inquiries";
import { inquiryStatusSchema } from "@/lib/validation/schemas";

export const metadata: Metadata = { title: "Inquiries" };

export default function AdminInquiriesPage({ searchParams }: PageProps<"/admin/inquiries">) {
  return (
    <>
      <AdminPageHeader
        title="Inquiries"
        description="Requests customers prepared on the website. A request is only an order once you confirm it with the customer on WhatsApp."
      />
      <Suspense fallback={<AdminLoading label="Loading inquiries…" />}>
        <InquiriesContent searchParams={searchParams} />
      </Suspense>
    </>
  );
}

async function InquiriesContent({ searchParams }: Pick<PageProps<"/admin/inquiries">, "searchParams">) {
  const params = await searchParams;
  const type = params.type === "custom" ? "custom" : "order";
  const parsedStatus = inquiryStatusSchema.safeParse(params.status);
  const status = parsedStatus.success ? parsedStatus.data : null;
  const [orders, custom] = await Promise.all([
    type === "order" ? getOrderInquiries(status) : Promise.resolve([]),
    type === "custom" ? getCustomInquiries(status) : Promise.resolve([]),
  ]);
  const items = type === "order" ? orders : custom;
  const href = (next: { type?: string; status?: string | null }) => {
    const search = new URLSearchParams();
    search.set("type", next.type ?? type);
    const nextStatus = next.status === undefined ? status : next.status;
    if (nextStatus) search.set("status", nextStatus);
    return `/admin/inquiries?${search.toString()}`;
  };

  return (
    <div className="space-y-5">
      {!isInquiryStorageEnabled() && (
        <Alert tone="info" title="Inquiry storage is turned off">
          New inquiries are sent to WhatsApp only and are not saved here. Set <code>INQUIRY_STORAGE_ENABLED=true</code> to keep a record.
        </Alert>
      )}
      <nav aria-label="Inquiry type" className="inline-flex rounded-full border border-line bg-surface p-1">
        {[
          { value: "order", label: "Basket orders" },
          { value: "custom", label: "Custom cakes" },
        ].map((tab) => (
          <Link
            key={tab.value}
            href={href({ type: tab.value, status: null })}
            aria-current={type === tab.value ? "page" : undefined}
            className={cn(
              "inline-flex min-h-10 items-center rounded-full px-4 text-sm font-medium",
              type === tab.value ? "bg-forest text-ivory" : "text-espresso hover:bg-sage-50",
            )}
          >
            {tab.label}
          </Link>
        ))}
      </nav>
      <div role="group" aria-label="Filter by status" className="-mx-4 overflow-x-auto px-4 scrollbar-none sm:mx-0 sm:px-0">
        <div className="flex w-max gap-2 sm:w-auto sm:flex-wrap">
          {[{ value: null, label: "All" }, ...Object.entries(inquiryStatusLabels).map(([value, label]) => ({ value, label }))].map((filter) => (
            <Link
              key={filter.value ?? "all"}
              href={href({ status: filter.value })}
              aria-current={status === filter.value ? "true" : undefined}
              className={cn(
                "inline-flex min-h-10 items-center whitespace-nowrap rounded-full border px-3.5 text-sm",
                status === filter.value ? "border-forest bg-sage-50 font-semibold text-forest" : "border-line-strong bg-surface hover:border-forest",
              )}
            >
              {filter.label}
            </Link>
          ))}
        </div>
      </div>

      {items.length === 0 ? (
        <EmptyState icon={<Inbox className="size-6" aria-hidden="true" />} title="No inquiries here">
          {status ? "Nothing with this status." : "Inquiries appear here when customers continue to WhatsApp."}
        </EmptyState>
      ) : (
        <ul role="list" className="grid gap-4 2xl:grid-cols-2">
          {type === "order"
            ? orders.map((inquiry) => (
                <li key={inquiry.id}>
                  <InquiryCard key={inquiry.updatedAt} kind="order" inquiry={inquiry} />
                </li>
              ))
            : custom.map((inquiry) => (
                <li key={inquiry.id}>
                  <InquiryCard key={inquiry.updatedAt} kind="custom" inquiry={inquiry} />
                </li>
              ))}
        </ul>
      )}
      {items.length >= 50 && <p className="text-sm text-muted">Showing the 50 most recent. Use the status filters to narrow the list.</p>}
    </div>
  );
}
