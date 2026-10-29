"use client";

import { Menu, MessageCircle, Search } from "lucide-react";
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
        className="inline-flex size-11 items-center justify-center rounded-full text-espresso hover:bg-sage-50 lg:hidden"
        aria-label="Open menu"
        aria-haspopup="dialog"
        aria-expanded={open}
      >
        <Menu className="size-6" aria-hidden="true" />
      </button>
      <Drawer open={open} onClose={close} title="Menu">
        <div className="space-y-6 px-5 py-5">
          <form action="/menu" role="search" onSubmit={close}>
            <label htmlFor="mobile-search" className="sr-only">
              Search the menu
            </label>
            <div className="relative">
              <Search className="pointer-events-none absolute left-4 top-1/2 size-4.5 -translate-y-1/2 text-muted" aria-hidden="true" />
              <input
                id="mobile-search"
                name="q"
                type="search"
                enterKeyHint="search"
                placeholder="Search cakes, cookies…"
                className="min-h-12 w-full rounded-full border border-line-strong bg-surface pl-11 pr-4 text-base focus-visible:border-forest"
              />
            </div>
          </form>
          <nav aria-label="Main">
            <ul className="divide-y divide-line border-y border-line">
              {[{ href: "/", label: "Home" }, ...storeNav, { href: "/cart", label: "Basket" }].map((item) => (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    onClick={close}
                    className="flex min-h-13 items-center font-serif text-xl text-espresso hover:text-forest"
                  >
                    {item.label}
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
