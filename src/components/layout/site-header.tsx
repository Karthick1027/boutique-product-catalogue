import { ArrowRight, Search } from "lucide-react";
import Link from "next/link";
import { site } from "@/config/site";
import { Logo } from "./logo";
import { MobileNav } from "./mobile-nav";
import { storeNav } from "./nav-items";
import { Container } from "./section";

export function SiteHeader({ whatsappUrl }: { whatsappUrl: string | null }) {
  return (
    <header className="sticky top-0 z-40 border-b border-line bg-surface">
      {site.announcement.text && (
        <div className="bg-forest text-center text-on-accent">
          <Container>
            <Link href={site.announcement.href} className="inline-flex min-h-9 items-center gap-2 py-1 text-[0.66rem] font-semibold tracking-[0.14em] uppercase underline-offset-4 hover:underline focus-visible:outline-on-accent">
              {site.announcement.text}<ArrowRight size={13} aria-hidden="true" />
            </Link>
          </Container>
        </div>
      )}
      <Container className="grid min-h-16 grid-cols-[1fr_auto_1fr] items-center gap-2 lg:min-h-20 lg:grid-cols-[1fr_2.4fr_1fr]">
        <div className="justify-self-start lg:hidden"><MobileNav whatsappUrl={whatsappUrl} /></div>
        <div className="justify-self-center lg:justify-self-start"><Logo /></div>
        <nav aria-label="Main" className="hidden items-center justify-center gap-4 lg:flex xl:gap-7">
          {storeNav.map((item) => (
            <Link key={item.href} href={item.href} className="inline-flex min-h-11 items-center whitespace-nowrap px-1 text-sm font-medium underline-offset-5 hover:text-forest hover:underline">
              {item.label}
            </Link>
          ))}
        </nav>
        <Link href="/collections#catalogue" className="inline-flex min-h-11 min-w-11 items-center justify-center gap-2 justify-self-end rounded-full text-sm font-medium text-forest transition-colors hover:bg-cream lg:border lg:border-line lg:px-4" aria-label="Search collections">
          <Search size={19} strokeWidth={1.5} aria-hidden="true" />
          <span className="hidden lg:inline">Search</span>
        </Link>
      </Container>
    </header>
  );
}
