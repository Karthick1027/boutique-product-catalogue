import { ArrowUpRight, Search } from "lucide-react";
import Link from "next/link";
import { site } from "@/config/site";
import { Logo } from "./logo";
import { MobileNav } from "./mobile-nav";
import { storeNav } from "./nav-items";
import { Container } from "./section";

export function SiteHeader({ whatsappUrl }: { whatsappUrl: string | null }) {
  return (
    <header className="border-b border-line bg-surface">
      {site.announcement.text && (
        <div className="bg-forest py-2 text-center text-xs text-on-accent">
          <Container>
            <Link href={site.announcement.href} className="inline-flex items-center gap-1 underline-offset-4 hover:underline focus-visible:outline-on-accent">
              {site.announcement.text}<ArrowUpRight size={13} aria-hidden="true" />
            </Link>
          </Container>
        </div>
      )}
      <Container className="grid min-h-[4.5rem] grid-cols-[1fr_auto_1fr] items-center gap-3 xl:min-h-22">
        <div className="justify-self-start xl:hidden">
          <MobileNav whatsappUrl={whatsappUrl} />
        </div>
        <div className="justify-self-center xl:justify-self-start">
          <Logo />
        </div>
        <nav aria-label="Main" className="hidden items-center gap-4 xl:flex 2xl:gap-6">
          {storeNav.map((item) => (
            <Link key={item.href} href={item.href} className="inline-flex min-h-11 items-center text-sm text-espresso underline-offset-5 hover:text-forest hover:underline">
              {item.label}
            </Link>
          ))}
        </nav>
        <Link href="/collections#catalogue" className="inline-flex min-h-11 min-w-11 items-center justify-center gap-2 justify-self-end rounded-full text-sm text-forest transition-colors hover:bg-cream xl:border xl:border-line xl:px-4" aria-label="Search collections">
          <Search size={18} strokeWidth={1.6} aria-hidden="true" />
          <span className="hidden xl:inline">Search</span>
        </Link>
      </Container>
    </header>
  );
}
