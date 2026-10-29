import type { Metadata } from "next";
import { CheckoutForm } from "@/components/forms/checkout-form";
import { Container, SectionHeading } from "@/components/layout/section";
import { getCatalog, getSettings } from "@/lib/data/catalog";

export const metadata: Metadata = {
  title: "Checkout",
  robots: { index: false, follow: false },
};

export default async function CheckoutPage() {
  const [catalog, settings] = await Promise.all([getCatalog(), getSettings()]);
  return (
    <Container className="py-10 sm:py-14">
      <SectionHeading
        as="h1"
        title="Checkout"
        description="Tell us how and when you'd like your order. You'll send it to the bakery on WhatsApp in the next step."
        className="mb-8"
      />
      <CheckoutForm products={catalog.products} settings={settings} />
    </Container>
  );
}
