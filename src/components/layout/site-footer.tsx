import Link from "next/link";
import { site } from "@/config/site";
import { Logo } from "./logo";
import { storeNav } from "./nav-items";
import { Container } from "./section";

export function SiteFooter({ whatsappUrl }: { whatsappUrl: string | null }) {
  return (
    <footer className="border-t border-line bg-cream">
      <Container className="py-10 sm:py-13">
        <div className="grid gap-8 sm:grid-cols-[1.5fr_1fr_1fr]">
          <div>
            <Logo />
            <p className="mt-2 max-w-sm text-sm leading-relaxed text-muted">{site.description}</p>
          </div>
          <nav aria-label="Footer" className="grid content-start gap-3 text-sm">
            <h2 className="mb-1 text-xl">Explore</h2>
            {storeNav.map((item) => <Link key={item.href} href={item.href} className="w-fit hover:underline">{item.label}</Link>)}
          </nav>
          <div className="grid content-start gap-3 text-sm">
            <h2 className="mb-1 text-xl">Get in touch</h2>
            {whatsappUrl && <a className="w-fit hover:underline" href={whatsappUrl} target="_blank" rel="noopener noreferrer">WhatsApp</a>}
            {site.contact.email && <a className="break-all hover:underline" href={"mailto:" + site.contact.email}>{site.contact.email}</a>}
            {site.social.map((link) => <a key={link.url} className="w-fit hover:underline" href={link.url}>{link.label}</a>)}
            <Link href="/contact" className="w-fit hover:underline">Contact details</Link>
          </div>
        </div>
        <p className="mt-9 border-t border-line pt-5 text-xs text-muted">© {site.name}</p>
      </Container>
    </footer>
  );
}
