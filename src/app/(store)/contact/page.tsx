import type { Metadata } from "next";
import { ArrowRight, Clock, Mail, MapPin, MessageCircle, Phone } from "lucide-react";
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
  const hasDetails = Boolean(contact.email || contact.phone || contact.address || contact.hours);

  return (
    <Container className="py-10 sm:py-15">
      <div className="grid overflow-hidden rounded-xs border border-line md:grid-cols-[0.95fr_1.05fr]">
        <div className="flex flex-col justify-center bg-cream p-6 sm:p-10 lg:p-14">
          <MessageCircle size={29} strokeWidth={1.4} className="mb-5 text-terracotta-deep" aria-hidden="true" />
          <SectionHeading as="h1" title="Contact Us" description="Ask us about a piece, sizing, colours or availability." />
        </div>
        <div className="flex flex-col justify-center gap-5 border-t border-line bg-surface p-6 sm:p-10 md:border-t-0 md:border-l lg:p-14">
          {hasContact ? (
            <>
              {whatsappUrl && (
                <a href={whatsappUrl} target="_blank" rel="noopener noreferrer" className={buttonClasses("whatsapp", "lg", "self-start")}>
                  <MessageCircle size={20} aria-hidden="true" /> Chat on WhatsApp
                </a>
              )}
              {hasDetails && (
                <ul className="divide-y divide-line border-y border-line text-sm text-espresso">
                  {contact.email && <li className="flex items-center gap-3 py-3"><Mail size={18} className="shrink-0 text-terracotta-deep" aria-hidden="true" /><a href={"mailto:" + contact.email} className="break-all underline underline-offset-4">{contact.email}</a></li>}
                  {contact.phone && <li className="flex items-center gap-3 py-3"><Phone size={18} className="shrink-0 text-terracotta-deep" aria-hidden="true" /><a href={"tel:" + contact.phone.replace(/[^+\d]/g, "")} className="underline underline-offset-4">{contact.phone}</a></li>}
                  {contact.address && <li className="flex items-start gap-3 py-3 whitespace-pre-line"><MapPin size={18} className="shrink-0 text-terracotta-deep" aria-hidden="true" />{contact.address}</li>}
                  {contact.hours && <li className="flex items-start gap-3 py-3 whitespace-pre-line"><Clock size={18} className="shrink-0 text-terracotta-deep" aria-hidden="true" />{contact.hours}</li>}
                </ul>
              )}
              {social.length > 0 && <ul aria-label="Social media" className="flex flex-wrap gap-4 text-sm">{social.map((link) => <li key={link.url}><a className="text-forest underline underline-offset-4" href={link.url}>{link.label}</a></li>)}</ul>}
            </>
          ) : (
            <>
              <p className="text-muted">Boutique contact details will be available here soon.</p>
              <ButtonLink href="/collections" variant="secondary" className="self-start">Browse collections <ArrowRight size={16} aria-hidden="true" /></ButtonLink>
            </>
          )}
        </div>
      </div>
    </Container>
  );
}
