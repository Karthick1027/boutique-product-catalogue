import { MessageCircle, Search } from "lucide-react";
import Link from "next/link";
import { buttonClasses } from "@/components/ui/button";
import { buildGeneralMessage, buildWhatsAppUrl } from "@/lib/whatsapp/message";
import type { BusinessSettings } from "@/types";
import { BasketButton } from "./basket-button";
import { Logo } from "./logo";
import { MobileNav } from "./mobile-nav";
import { storeNav } from "./nav-items";

export function SiteHeader({ settings }: { settings: BusinessSettings }) {
  const whatsappUrl = buildWhatsAppUrl(settings.whatsappNumber, buildGeneralMessage(settings.bakeryName));

  return (
    <header className="sticky top-0 z-40 border-b border-line/80 bg-ivory/92 backdrop-blur-md supports-[backdrop-filter]:bg-ivory/80">
      <div className="mx-auto flex h-16 max-w-7xl items-center gap-3 px-safe sm:h-[4.5rem] lg:gap-6 lg:px-8">
        <Logo name={settings.bakeryName} logoUrl={settings.logoUrl} className="min-w-0 shrink" />

        <nav aria-label="Main" className="hidden lg:block">
          <ul className="flex items-center gap-1">
            {storeNav.map((item) => (
              <li key={item.href}>
                <Link
                  href={item.href}
                  className="inline-flex min-h-11 items-center rounded-full px-3.5 text-[0.95rem] font-medium text-espresso/85 transition-colors hover:bg-sage-50 hover:text-forest"
                >
                  {item.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        <div className="ml-auto flex items-center gap-1 sm:gap-2">
          <form action="/menu" role="search" className="relative hidden md:block">
            <label htmlFor="header-search" className="sr-only">
              Search the menu
            </label>
            <Search className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted" aria-hidden="true" />
            <input
              id="header-search"
              name="q"
              type="search"
              enterKeyHint="search"
              placeholder="Search the menu"
              className="min-h-11 w-44 rounded-full border border-line-strong bg-surface pl-10 pr-4 text-[0.95rem] transition-[width,border-color] focus-visible:w-56 focus-visible:border-forest xl:w-56"
            />
          </form>
          <Link
            href="/menu"
            className="hidden size-11 items-center justify-center rounded-full text-espresso hover:bg-sage-50 min-[380px]:inline-flex md:hidden"
            aria-label="Search the menu"
          >
            <Search className="size-5" aria-hidden="true" />
          </Link>
          {whatsappUrl && (
            <div className="hidden xl:block">
              <a href={whatsappUrl} target="_blank" rel="noopener noreferrer" className={buttonClasses("whatsapp", "sm")}>
                <MessageCircle className="size-4" aria-hidden="true" />
                WhatsApp us
              </a>
            </div>
          )}
          <BasketButton />
          <MobileNav whatsappUrl={whatsappUrl} />
        </div>
      </div>
    </header>
  );
}
