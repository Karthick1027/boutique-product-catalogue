import { CalendarDays, CircleSlash, Inbox, Package, Plus, Tags } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { AdminCard, AdminLoading, AdminPageHeader } from "@/components/admin/admin-page";
import { DemoContentPanel } from "@/components/admin/demo-content-panel";
import { InquiryStatusBadge } from "@/components/admin/status-badge";
import { ButtonLink } from "@/components/ui/button";
import { getDashboard } from "@/lib/data/admin";
import { formatDisplayDate } from "@/lib/dates";
import { formatPrice } from "@/lib/money";

export const metadata: Metadata = { title: "Dashboard" };

export default function AdminDashboardPage() {
  return (
    <>
      <AdminPageHeader
        title="Dashboard"
        description="An overview of your menu and the order inquiries customers have sent."
        actions={
          <ButtonLink href="/admin/products/new" icon={<Plus className="size-4.5" aria-hidden="true" />}>
            Add product
          </ButtonLink>
        }
      />
      <Suspense fallback={<AdminLoading label="Loading dashboard…" />}>
        <DashboardContent />
      </Suspense>
    </>
  );
}

async function DashboardContent() {
  const data = await getDashboard();
  const stats = [
    { label: "Active products", value: data.activeProducts, icon: Package, href: "/admin/products?status=available" },
    { label: "Unavailable", value: data.unavailableProducts, icon: CircleSlash, href: "/admin/products?status=unavailable" },
    { label: "Categories", value: `${data.activeCategories}/${data.totalCategories}`, icon: Tags, href: "/admin/categories", hint: "active / total" },
    { label: "Pending inquiries", value: data.pendingOrders + data.pendingCustom, icon: Inbox, href: "/admin/inquiries?status=pending" },
  ];

  return (
    <div className="space-y-6">
      {data.demoItems > 0 && <DemoContentPanel count={data.demoItems} />}

      <ul role="list" className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
        {stats.map(({ label, value, icon: Icon, href, hint }) => (
          <li key={label}>
            <Link href={href} className="block h-full rounded-2xl border border-line bg-surface p-4 shadow-soft transition-shadow hover:shadow-lift sm:p-5">
              <span className="flex items-center justify-between gap-2 text-sm font-medium text-muted">
                {label}
                <Icon className="size-4.5 shrink-0 text-sage-deep" aria-hidden="true" />
              </span>
              <span className="mt-2 block font-serif text-3xl font-semibold text-espresso">{value}</span>
              {hint && <span className="text-xs text-muted">{hint}</span>}
            </Link>
          </li>
        ))}
      </ul>
      {data.draftProducts > 0 && (
        <p className="text-sm text-muted">
          {data.draftProducts} draft {data.draftProducts === 1 ? "product is" : "products are"} hidden from the storefront.
        </p>
      )}

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-[1.4fr_1fr]">
        <AdminCard
          title="Recent order inquiries"
          description="Inquiries are requests, not confirmed orders. Confirm them after agreeing details with the customer on WhatsApp."
        >
          {data.recentOrders.length === 0 ? (
            <p className="text-sm text-muted">No order inquiries yet. They appear here when customers continue to WhatsApp from checkout.</p>
          ) : (
            <ul role="list" className="divide-y divide-line">
              {data.recentOrders.map((inquiry) => (
                <li key={inquiry.id} className="flex flex-col gap-2 py-3 sm:flex-row sm:items-center sm:justify-between">
                  <div className="min-w-0">
                    <p className="font-medium">
                      {inquiry.customerName} <span className="font-mono text-xs text-muted">{inquiry.reference}</span>
                    </p>
                    <p className="truncate text-sm text-muted">
                      {inquiry.lines.map((line) => `${line.productName} × ${line.quantity}`).join(", ")}
                    </p>
                    <p className="text-sm text-muted">
                      For {formatDisplayDate(inquiry.preferredDate)} · est. {formatPrice(inquiry.totals.totalPaise)}
                    </p>
                  </div>
                  <InquiryStatusBadge status={inquiry.status} />
                </li>
              ))}
            </ul>
          )}
          <Link href="/admin/inquiries" className="mt-3 inline-flex min-h-10 items-center text-sm font-semibold text-forest hover:underline">
            All inquiries →
          </Link>
        </AdminCard>

        <AdminCard title="Upcoming requested dates" description="Pending and confirmed requests from today onwards.">
          {data.upcoming.length === 0 ? (
            <p className="text-sm text-muted">Nothing scheduled yet.</p>
          ) : (
            <ul role="list" className="space-y-3">
              {data.upcoming.map((request) => (
                <li key={`${request.kind}-${request.id}`} className="flex gap-3">
                  <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-sage-50 text-forest">
                    <CalendarDays className="size-5" aria-hidden="true" />
                  </span>
                  <div className="min-w-0">
                    <p className="text-sm font-semibold">{formatDisplayDate(request.preferredDate)}</p>
                    <p className="truncate text-sm text-muted">
                      {request.customerName} · {request.summary}
                    </p>
                    <InquiryStatusBadge status={request.status} />
                  </div>
                </li>
              ))}
            </ul>
          )}
        </AdminCard>
      </div>
    </div>
  );
}
