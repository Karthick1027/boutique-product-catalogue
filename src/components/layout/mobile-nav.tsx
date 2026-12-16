"use client";

import { ArrowUpRight, Menu, MessageCircle, Search } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { buttonClasses } from "@/components/ui/button";
import { Drawer } from "@/components/ui/drawer";
import { storeNav } from "./nav-items";

export function MobileNav({ whatsappUrl }: { whatsappUrl: string | null }) {
  const [open, setOpen] = useState(false);
  const close = () => setOpen(false);

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="inline-flex size-11 items-center justify-center rounded-full text-forest hover:bg-cream xl:hidden"
        aria-label="Open menu"
        aria-haspopup="dialog"
        aria-expanded={open}
      >
        <Menu className="size-6" aria-hidden="true" />
      </button>
      <Drawer open={open} onClose={close} title="Menu" side="left">
        <div className="space-y-6 px-5 py-5">
          <form action="/collections" role="search" onSubmit={close}>
            <label htmlFor="mobile-search" className="sr-only">
              Search collections
            </label>
            <div className="relative">
              <Search className="pointer-events-none absolute left-4 top-1/2 size-4.5 -translate-y-1/2 text-muted" aria-hidden="true" />
              <input
                id="mobile-search"
                name="q"
                type="search"
                enterKeyHint="search"
                placeholder="Search products"
                className="min-h-12 w-full rounded-full border border-line-strong bg-surface pl-11 pr-4 text-base focus-visible:border-forest"
              />
            </div>
          </form>
          <nav aria-label="Main">
            <ul className="divide-y divide-line border-y border-line">
              {storeNav.map((item) => (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    onClick={close}
                    className="flex min-h-13 items-center justify-between gap-2 text-lg font-medium text-forest hover:underline"
                  >
                    {item.label}<ArrowUpRight size={15} className="text-terracotta-deep" aria-hidden="true" />
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
          {whatsappUrl && (
            <a
              href={whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              className={buttonClasses("whatsapp", "lg", "w-full")}
              onClick={close}
            >
              <MessageCircle className="size-5" aria-hidden="true" />
              Chat on WhatsApp
            </a>
          )}
        </div>
      </Drawer>
    </>
  );
}
