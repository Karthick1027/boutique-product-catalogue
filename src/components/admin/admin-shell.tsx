"use client";

import { ExternalLink, Inbox, LayoutDashboard, LogOut, Menu, Package, Settings, Tags } from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState, type ReactNode } from "react";
import { Drawer } from "@/components/ui/drawer";
import { cn } from "@/lib/cn";
import { ToastProvider } from "./toast";

const nav = [
  { href: "/admin", label: "Dashboard", icon: LayoutDashboard, exact: true },
  { href: "/admin/products", label: "Products", icon: Package },
  { href: "/admin/categories", label: "Categories", icon: Tags },
  { href: "/admin/inquiries", label: "Inquiries", icon: Inbox },
  { href: "/admin/settings", label: "Settings", icon: Settings },
];

function NavList({ onNavigate }: { onNavigate?: () => void }) {
  const pathname = usePathname();
  return (
    <ul className="space-y-1">
      {nav.map(({ href, label, icon: Icon, exact }) => {
        const active = exact ? pathname === href : pathname === href || pathname.startsWith(`${href}/`);
        return (
          <li key={href}>
            <Link
              href={href}
              onClick={onNavigate}
              aria-current={active ? "page" : undefined}
              className={cn(
                "flex min-h-11 items-center gap-3 rounded-xl px-3 text-[0.95rem] font-medium transition-colors",
                active ? "bg-forest text-ivory" : "text-espresso/85 hover:bg-sage-50 hover:text-forest",
              )}
            >
              <Icon className="size-5 shrink-0" aria-hidden="true" />
              {label}
            </Link>
          </li>
        );
      })}
    </ul>
  );
}

function SignOutButton({ className }: { className?: string }) {
  const router = useRouter();
  const [pending, setPending] = useState(false);
  return (
    <button
      type="button"
      disabled={pending}
      onClick={async () => {
        setPending(true);
        await fetch("/api/admin/session", { method: "DELETE" }).catch(() => undefined);
        router.replace("/admin/login");
        router.refresh();
      }}
      className={cn("flex min-h-11 w-full items-center gap-3 rounded-xl px-3 text-[0.95rem] font-medium text-espresso/85 hover:bg-sage-50", className)}
    >
      <LogOut className="size-5" aria-hidden="true" />
      {pending ? "Signing out…" : "Sign out"}
    </button>
  );
}

function SidebarFooter() {
  return (
    <div className="space-y-1 border-t border-line pt-3">
      <Link href="/" target="_blank" className="flex min-h-11 items-center gap-3 rounded-xl px-3 text-[0.95rem] font-medium text-espresso/85 hover:bg-sage-50">
        <ExternalLink className="size-5" aria-hidden="true" />
        View storefront
      </Link>
      <SignOutButton />
    </div>
  );
}

export function AdminShell({ bakeryName, children }: { bakeryName: string; children: ReactNode }) {
  const [open, setOpen] = useState(false);
  return (
    <ToastProvider>
      <div className="flex min-h-dvh bg-[#F6F2EA]">
        {/* Desktop: persistent sidebar */}
        <aside className="sticky top-0 hidden h-dvh w-64 shrink-0 flex-col border-r border-line bg-surface px-4 py-5 lg:flex">
          <Link href="/admin" className="mb-6 block rounded-lg px-3">
            <span className="block font-serif text-xl font-semibold text-forest">{bakeryName}</span>
            <span className="text-xs font-medium uppercase tracking-[0.14em] text-muted">Owner dashboard</span>
          </Link>
          <nav aria-label="Admin" className="flex-1">
            <NavList />
          </nav>
          <SidebarFooter />
        </aside>

        <div className="flex min-w-0 flex-1 flex-col">
          {/* Tablet & mobile: compact top bar with a drawer */}
          <header className="sticky top-0 z-30 flex h-14 items-center gap-2 border-b border-line bg-surface/95 px-safe backdrop-blur lg:hidden">
            <button
              type="button"
              onClick={() => setOpen(true)}
              className="-ml-2 inline-flex size-11 items-center justify-center rounded-full hover:bg-sage-50"
              aria-label="Open admin menu"
              aria-expanded={open}
            >
              <Menu className="size-5.5" aria-hidden="true" />
            </button>
            <span className="truncate font-serif text-lg font-semibold text-forest">{bakeryName}</span>
            <span className="ml-auto rounded-full bg-sage-50 px-2.5 py-1 text-xs font-medium text-forest">Admin</span>
          </header>
          <Drawer open={open} onClose={() => setOpen(false)} title="Owner dashboard" side="left">
            <nav aria-label="Admin" className="flex h-full flex-col gap-4 px-4 py-4">
              <NavList onNavigate={() => setOpen(false)} />
              <div className="mt-auto">
                <SidebarFooter />
              </div>
            </nav>
          </Drawer>

          <main id="admin-main" className="min-w-0 flex-1 px-safe py-6 sm:py-8 lg:px-10">
            {children}
          </main>
        </div>
      </div>
    </ToastProvider>
  );
}
