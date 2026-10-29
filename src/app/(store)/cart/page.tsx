import type { Metadata } from "next";
import { BasketView } from "@/components/cart/basket-view";
import { Container, SectionHeading } from "@/components/layout/section";
import { getCatalog, getSettings } from "@/lib/data/catalog";

export const metadata: Metadata = {
  title: "Your basket",
  robots: { index: false, follow: true },
};

export default async function CartPage() {
  const [catalog, settings] = await Promise.all([getCatalog(), getSettings()]);
  return (
    <Container className="py-10 sm:py-14">
      <SectionHeading as="h1" title="Your basket" className="mb-8" />
      <BasketView
        products={catalog.products}
        categories={catalog.categories}
        deliveryFee={settings.deliveryFee}
        deliveryEnabled={settings.deliveryEnabled}
      />
    </Container>
  );
}
