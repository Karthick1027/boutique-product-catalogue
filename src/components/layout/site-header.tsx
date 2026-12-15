import { Search } from "lucide-react";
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
        <div className="bg-forest py-2.5 text-center text-[0.7rem] tracking-[0.16em] text-on-accent uppercase">
          <Container>
            <Link href={site.announcement.href} className="underline-offset-4 hover:underline focus-visible:outline-on-accent">
              {site.announcement.text} <span aria-hidden="true">↗</span>
            </Link>
          </Container>
        </div>
      )}
      <Container className="flex min-h-18 items-center justify-between gap-3">
        <Logo />
        <nav aria-label="Main" className="hidden items-center gap-7 lg:flex">
          {storeNav.map((item) => (
            <Link key={item.href} href={item.href} className="py-3 text-sm hover:text-forest hover:underline underline-offset-8">{item.label}</Link>
          ))}
        </nav>
        <div className="flex shrink-0 items-center">
          <Link href="/collections#catalogue" className="inline-flex size-11 items-center justify-center text-forest hover:bg-cream" aria-label="Search collections">
            <Search size={19} strokeWidth={1.6} />
          </Link>
          <MobileNav whatsappUrl={whatsappUrl} />
        </div>
      </Container>
    </header>
  );
}
