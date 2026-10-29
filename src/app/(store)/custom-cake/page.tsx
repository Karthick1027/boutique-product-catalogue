import { CalendarHeart, MessagesSquare, Palette } from "lucide-react";
import type { Metadata } from "next";
import { CustomCakeForm } from "@/components/forms/custom-cake-form";
import { Container, SectionHeading } from "@/components/layout/section";
import { BakeryArt } from "@/components/ui/bakery-art";
import { getSettings } from "@/lib/data/catalog";
import { formatLeadTime } from "@/lib/dates";
import { toWhatsAppDigits } from "@/lib/phone";

export const metadata: Metadata = {
  title: "Custom cake inquiry",
  description: "Tell the bakery about your occasion, theme and size for a custom cake, then continue the conversation on WhatsApp.",
  alternates: { canonical: "/custom-cake" },
};

export default async function CustomCakePage() {
  const settings = await getSettings();
  const points = [
    { icon: Palette, title: "Share your idea", body: "Occasion, theme, colours and size — as much or as little as you know." },
    { icon: MessagesSquare, title: "Chat on WhatsApp", body: "The bakery replies to discuss the design and send reference pictures back and forth." },
    {
      icon: CalendarHeart,
      title: "Confirm the quote",
      body: `Your cake is booked once the bakery confirms the design, price and date. Please allow at least ${formatLeadTime(settings.minLeadTimeHours)}.`,
    },
  ];

  return (
    <Container className="py-10 sm:py-14">
      <div className="grid gap-10 lg:grid-cols-[1fr_1.5fr] lg:gap-14">
        <div className="space-y-8">
          <SectionHeading
            as="h1"
            eyebrow="Custom cakes"
            title="Let's design your cake together"
            description="Fill in the details below to start a conversation. Custom orders always need the bakery's confirmation before they are booked."
          />
          <ul className="space-y-5">
            {points.map(({ icon: Icon, title, body }) => (
              <li key={title} className="flex gap-4">
                <span className="flex size-11 shrink-0 items-center justify-center rounded-full bg-sage-50 text-forest">
                  <Icon className="size-5" aria-hidden="true" />
                </span>
                <span>
                  <span className="block font-semibold">{title}</span>
                  <span className="mt-0.5 block text-muted">{body}</span>
                </span>
              </li>
            ))}
          </ul>
          <div className="mx-auto hidden max-w-xs rounded-full bg-cream p-10 lg:block" aria-hidden="true">
            <BakeryArt kind="cake" />
          </div>
        </div>
        <CustomCakeForm
          orderingConfigured={Boolean(toWhatsAppDigits(settings.whatsappNumber))}
          minLeadTimeHours={settings.minLeadTimeHours}
          orderingDays={settings.orderingDays}
          maxAdvanceDays={settings.maxAdvanceDays}
        />
      </div>
    </Container>
  );
}
