import { ArrowUpRight } from "lucide-react";
import Link from "next/link";
import { site } from "@/config/site";
import { Logo } from "./logo";
import { storeNav } from "./nav-items";
import { Container } from "./section";

const footerLink = "inline-flex min-h-9 items-center gap-1 underline-offset-4 hover:underline focus-visible:outline-on-accent";

export function SiteFooter({ whatsappUrl }: { whatsappUrl: string | null }) {
  const { contact, social } = site;

  return (
    <footer className="bg-forest-900 text-on-accent">
      <Container className="pt-9 pb-6 sm:pt-14">
        <div className="grid grid-cols-2 gap-x-5 gap-y-7 md:grid-cols-[1.3fr_0.8fr_0.8fr_1fr] lg:gap-10">
          <div className="col-span-2 md:col-span-1">
            <Logo inverse />
            <p className="mt-3 max-w-xs text-sm leading-relaxed text-on-accent/85">{site.description}</p>
          </div>
          <nav aria-label="Footer">
            <h2 className="mb-2 text-xl">Explore</h2>
            <ul className="text-sm text-on-accent/90">
              {storeNav.map((item) => <li key={item.href}><Link href={item.href} className={footerLink}>{item.label}</Link></li>)}
            </ul>
          </nav>
          <nav aria-label="Product categories">
            <h2 className="mb-2 text-xl">Categories</h2>
            <ul className="text-sm text-on-accent/90">
              {site.catalog.categories.map(({ slug, name }) => <li key={slug}><Link href={"/collections?category=" + slug} className={footerLink}>{name}</Link></li>)}
            </ul>
          </nav>
          <div className="col-span-2 text-sm text-on-accent/90 md:col-span-1">
            <h2 className="mb-2 text-xl text-on-accent">Get in touch</h2>
            <ul>
              {whatsappUrl && <li><a className={footerLink} href={whatsappUrl} target="_blank" rel="noopener noreferrer">WhatsApp <ArrowUpRight size={14} aria-hidden="true" /></a></li>}
              {contact.email && <li><a className={footerLink + " [overflow-wrap:anywhere]"} href={"mailto:" + contact.email}>{contact.email}</a></li>}
              {contact.phone && <li><a className={footerLink} href={"tel:" + contact.phone.replace(/[^+\d]/g, "")}>{contact.phone}</a></li>}
              {social.map((link) => <li key={link.label}><a className={footerLink} href={link.url}>{link.label} <ArrowUpRight size={14} aria-hidden="true" /></a></li>)}
              <li><Link href="/contact" className={footerLink}>Contact details</Link></li>
            </ul>
            {contact.address && <address className="mt-3 whitespace-pre-line not-italic">{contact.address}</address>}
          </div>
        </div>
        <p className="mt-8 border-t border-on-accent/25 pt-5 pr-14 text-xs text-on-accent/80">© {new Date().getFullYear()} {site.name}</p>
      </Container>
    </footer>
  );
}
