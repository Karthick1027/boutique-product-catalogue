import type { Metadata } from "next";
import { Mail, MapPin, MessageCircle, Phone, Clock } from "lucide-react";
import { Container, SectionHeading } from "@/components/layout/section";
import { buttonClasses, ButtonLink } from "@/components/ui/button";
import { site } from "@/config/site";
import { buildWhatsAppUrl } from "@/lib/whatsapp/message";

export const metadata: Metadata = {
  title: "Contact Us",
  description: "Get in touch with " + site.name + " with questions about pieces, fit or availability.",
  alternates: { canonical: "/contact" },
};

export default function ContactPage() {
  const { contact, social } = site;
  const whatsappUrl = buildWhatsAppUrl(contact.whatsapp, "Hello " + site.name + "! I’d like to ask about your collection.");
  const hasContact = Boolean(whatsappUrl || contact.email || contact.phone || contact.address || contact.hours || social.length);

  return (
    <Container className="py-11 sm:py-16">
      <SectionHeading as="h1" title="Contact Us" description="Ask us about a piece, sizing, colours or availability." className="mb-8" />
      <div className="max-w-2xl border border-line bg-surface p-6 sm:p-9">
        {hasContact ? (
          <div className="space-y-6">
            {whatsappUrl && <a href={whatsappUrl} target="_blank" rel="noopener noreferrer" className={buttonClasses("whatsapp", "lg")}><MessageCircle size={20} aria-hidden="true" /> Chat on WhatsApp</a>}
            {contact.email && <p className="flex items-center gap-3 break-all"><Mail size={19} className="shrink-0" aria-hidden="true" /><a href={"mailto:" + contact.email} className="underline">{contact.email}</a></p>}
            {contact.phone && <p className="flex items-center gap-3"><Phone size={19} aria-hidden="true" /><a href={"tel:" + contact.phone.replace(/[^+\d]/g, "")} className="underline">{contact.phone}</a></p>}
            {contact.address && <p className="flex items-start gap-3 whitespace-pre-line"><MapPin size={19} className="shrink-0" aria-hidden="true" />{contact.address}</p>}
            {contact.hours && <p className="flex items-start gap-3 whitespace-pre-line"><Clock size={19} className="shrink-0" aria-hidden="true" />{contact.hours}</p>}
            {social.length > 0 && <ul aria-label="Social media" className="flex flex-wrap gap-4">{social.map((link) => <li key={link.url}><a className="underline underline-offset-4" href={link.url}>{link.label}</a></li>)}</ul>}
          </div>
        ) : (
          <>
            <p className="text-muted">Boutique contact details will be available here soon.</p>
            <ButtonLink href="/collections" variant="secondary" className="mt-5">Browse collections</ButtonLink>
          </>
        )}
      </div>
    </Container>
  );
}
