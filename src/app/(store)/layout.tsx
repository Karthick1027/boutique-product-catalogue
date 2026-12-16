import type { ReactNode } from "react";
import { MessageCircle } from "lucide-react";
import Link from "next/link";
import { SiteFooter } from "@/components/layout/site-footer";
import { SiteHeader } from "@/components/layout/site-header";
import { site } from "@/config/site";
import { buildWhatsAppUrl } from "@/lib/whatsapp/message";

export default function StoreLayout({ children }: { children: ReactNode }) {
  const whatsappUrl = buildWhatsAppUrl(site.contact.whatsapp, "Hello " + site.name + "! I’d like to ask about your collection.");

  return (
    <>
      <a href="#main" className="sr-only z-50 bg-forest px-5 py-3 text-on-accent focus:not-sr-only focus:fixed focus:top-4 focus:left-4">
        Skip to content
      </a>
      <SiteHeader whatsappUrl={whatsappUrl} />
      <main id="main" tabIndex={-1} className="flex-1 focus:outline-none">{children}</main>
      <SiteFooter whatsappUrl={whatsappUrl} />
      {whatsappUrl ? (
        <a href={whatsappUrl} target="_blank" rel="noopener noreferrer" className="floating-enquiry" aria-label="Chat with the boutique on WhatsApp">
          <MessageCircle size={22} aria-hidden="true" />
          <span className="hidden sm:inline">WhatsApp</span>
        </a>
      ) : (
        <Link href="/contact" className="floating-enquiry" aria-label="Contact the boutique">
          <MessageCircle size={24} aria-hidden="true" />
        </Link>
      )}
    </>
  );
}
