import { Clock, Mail, MapPin, MessageCircle } from "lucide-react";
import Link from "next/link";
import { formatPhoneForDisplay } from "@/lib/phone";
import { buildGeneralMessage, buildWhatsAppUrl } from "@/lib/whatsapp/message";
import type { BusinessSettings, DataSource } from "@/types";
import { Logo } from "./logo";
import { storeNav } from "./nav-items";

export function SiteFooter({ settings, source }: { settings: BusinessSettings; source: DataSource }) {
  const whatsappUrl = buildWhatsAppUrl(settings.whatsappNumber, buildGeneralMessage(settings.bakeryName));
  const socials = [
    { label: "Instagram", href: settings.socialLinks.instagram },
    { label: "Facebook", href: settings.socialLinks.facebook },
    { label: "YouTube", href: settings.socialLinks.youtube },
  ].filter((social) => social.href);
  const hasContact = whatsappUrl || settings.contactEmail || settings.pickupAddress;

  return (
    <footer className="mt-auto border-t border-line bg-forest text-ivory">
      <div className="mx-auto grid max-w-7xl gap-10 px-safe py-14 sm:grid-cols-2 lg:grid-cols-4 lg:px-8">
        <div className="space-y-3 sm:col-span-2 lg:col-span-1">
          {settings.logoUrl ? (
            <Logo name={settings.bakeryName} logoUrl={settings.logoUrl} onDark />
          ) : (
            <p className="font-serif text-2xl font-semibold">{settings.bakeryName}</p>
          )}
          {settings.tagline && <p className="max-w-xs text-ivory/75">{settings.tagline}</p>}
          {socials.length > 0 && (
            <ul className="flex flex-wrap gap-x-4 gap-y-1 pt-2">
              {socials.map((social) => (
                <li key={social.label}>
                  <a
                    href={social.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex min-h-11 items-center text-sm font-medium text-ivory underline-offset-4 hover:underline"
                  >
                    {social.label}
                  </a>
                </li>
              ))}
            </ul>
          )}
        </div>

        <nav aria-label="Footer">
          <h2 className="font-sans text-sm font-semibold uppercase tracking-[0.14em] text-sage-200">Explore</h2>
          <ul className="mt-3 space-y-0.5">
            {[...storeNav, { href: "/cart", label: "Your basket" }].map((item) => (
              <li key={item.href}>
                <Link href={item.href} className="inline-flex min-h-10 items-center text-ivory/85 hover:text-ivory hover:underline">
                  {item.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        <div>
          <h2 className="font-sans text-sm font-semibold uppercase tracking-[0.14em] text-sage-200">Contact</h2>
          {hasContact ? (
            <ul className="mt-3 space-y-3 text-ivory/85">
              {whatsappUrl && (
                <li>
                  <a href={whatsappUrl} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-10 items-center gap-2.5 hover:text-ivory hover:underline">
                    <MessageCircle className="size-4 shrink-0" aria-hidden="true" />
                    WhatsApp {formatPhoneForDisplay(settings.whatsappNumber)}
                  </a>
                </li>
              )}
              {settings.contactEmail && (
                <li>
                  <a href={`mailto:${settings.contactEmail}`} className="inline-flex min-h-10 items-center gap-2.5 break-all hover:text-ivory hover:underline">
                    <Mail className="size-4 shrink-0" aria-hidden="true" />
                    {settings.contactEmail}
                  </a>
                </li>
              )}
              {settings.pickupAddress && (
                <li className="flex gap-2.5">
                  <MapPin className="mt-1 size-4 shrink-0" aria-hidden="true" />
                  <span className="whitespace-pre-line">{settings.pickupAddress}</span>
                </li>
              )}
            </ul>
          ) : (
            <p className="mt-3 text-ivory/70">Contact details will appear here once the bakery adds them.</p>
          )}
        </div>

        <div>
          <h2 className="font-sans text-sm font-semibold uppercase tracking-[0.14em] text-sage-200">Opening hours</h2>
          {settings.businessHours.length > 0 ? (
            <dl className="mt-3 space-y-2 text-ivory/85">
              {settings.businessHours.map((row) => (
                <div key={row.label} className="flex flex-wrap justify-between gap-x-4">
                  <dt className="flex items-center gap-2">
                    <Clock className="size-4 shrink-0" aria-hidden="true" />
                    {row.label}
                  </dt>
                  <dd>{row.value}</dd>
                </div>
              ))}
            </dl>
          ) : (
            <p className="mt-3 text-ivory/70">Message the bakery on WhatsApp for current availability.</p>
          )}
        </div>
      </div>
      <div className="border-t border-ivory/15">
        <div className="mx-auto flex max-w-7xl flex-col gap-2 px-safe py-5 text-sm text-ivory/70 sm:flex-row sm:items-center sm:justify-between lg:px-8">
          <p>© {settings.bakeryName}. Orders are confirmed by the bakery on WhatsApp.</p>
          {source === "demo" && <p>Demo catalogue — sample products for preview only.</p>}
        </div>
      </div>
    </footer>
  );
}
