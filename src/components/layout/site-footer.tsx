import { ArrowUpRight } from "lucide-react";
import Link from "next/link";
import { site } from "@/config/site";
import { Logo } from "./logo";
import { storeNav } from "./nav-items";
import { Container } from "./section";

const footerLink = "w-fit underline-offset-4 hover:underline focus-visible:outline-on-accent";

export function SiteFooter({ whatsappUrl }: { whatsappUrl: string | null }) {
  return (
    <footer className="bg-forest text-on-accent">
      <Container className="pt-10 pb-6 sm:pt-14">
        <div className="grid grid-cols-2 gap-x-4 gap-y-8 md:grid-cols-[1.3fr_1.3fr_0.8fr] md:gap-8">
          <div className="col-span-2 md:col-span-1">
            <Logo inverse />
            <p className="mt-3 max-w-xs text-sm leading-relaxed text-on-accent/80">{site.description}</p>
          </div>
          <nav aria-label="Footer">
            <h2 className="mb-3 text-2xl">Explore</h2>
            <ul className="grid gap-x-4 gap-y-3 text-sm text-on-accent/90 sm:grid-cols-2">
              {storeNav.map((item) => <li key={item.href}><Link href={item.href} className={footerLink}>{item.label}</Link></li>)}
            </ul>
          </nav>
          <div className="grid content-start gap-3 text-sm text-on-accent/90">
            <h2 className="text-2xl text-on-accent">Get in touch</h2>
            {whatsappUrl && <a className={footerLink + " inline-flex items-center gap-1"} href={whatsappUrl} target="_blank" rel="noopener noreferrer">WhatsApp <ArrowUpRight size={14} aria-hidden="true" /></a>}
            {site.contact.email && <a className={footerLink + " break-all"} href={"mailto:" + site.contact.email}>{site.contact.email}</a>}
            {site.social.map((link) => <a key={link.url} className={footerLink} href={link.url}>{link.label}</a>)}
            <Link href="/contact" className={footerLink}>Contact details</Link>
          </div>
        </div>
        <p className="mt-8 border-t border-on-accent/25 pt-5 text-xs text-on-accent/75">© {site.name}</p>
      </Container>
    </footer>
  );
}
