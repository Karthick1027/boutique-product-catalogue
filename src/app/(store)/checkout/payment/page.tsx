import type { Metadata } from "next";
import { PaymentReview } from "@/components/forms/payment-review";
import { Container, SectionHeading } from "@/components/layout/section";
import { activeBakery } from "@/content/bakeries";

export const metadata: Metadata = {
  title: "Payment",
  robots: { index: false, follow: false },
};

export default function PaymentPage() {
  return (
    <Container className="py-8 sm:py-12">
      <div className="mx-auto max-w-2xl space-y-6">
        <SectionHeading as="h1" title="Payment" />
        <PaymentReview paymentMethods={activeBakery.paymentMethods} />
      </div>
    </Container>
  );
}
