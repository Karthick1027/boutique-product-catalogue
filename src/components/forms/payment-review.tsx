"use client";

import { CreditCard, QrCode, Wallet } from "lucide-react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { Button, ButtonLink } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import type { BakeryPaymentMethods } from "@/content/bakeries/types";
import { basketActions } from "@/lib/cart/store";
import { formatPrice } from "@/lib/money";
import { useCheckoutFlow } from "./checkout-flow";
import { WhatsAppHandoff } from "./whatsapp-handoff";

export function PaymentReview({ paymentMethods }: { paymentMethods?: BakeryPaymentMethods }) {
  const { review, setReview } = useCheckoutFlow();
  const router = useRouter();

  if (!review) {
    return (
      <EmptyState
        icon={<Wallet className="size-6" aria-hidden="true" />}
        title="Complete checkout first"
        action={<ButtonLink href="/checkout">Go to checkout</ButtonLink>}
      >
        Enter your order details at checkout to prepare your payment step.
      </EmptyState>
    );
  }

  const deliveryQuote = review.details.fulfilment === "delivery" && review.totals.deliveryFeePaise === null;
  const qrImage = paymentMethods?.upiQrImage;

  return (
    <>
      <section aria-labelledby="payment-method-title" className="rounded-2xl border border-line bg-surface p-5 shadow-soft sm:p-6">
        <h2 id="payment-method-title" className="text-2xl font-semibold">Pay after bakery confirmation</h2>
        <p className="mt-2 text-muted">Send your order on WhatsApp and wait for the bakery to confirm the final total before paying.</p>
        <dl className="mt-4 flex items-baseline justify-between gap-4 border-t border-line pt-4">
          <dt className="font-medium">Estimated total</dt>
          <dd className="shrink-0 text-xl font-semibold">{formatPrice(review.totals.totalPaise)}</dd>
        </dl>
        {deliveryQuote && <p className="mt-2 text-sm text-muted">The bakery will quote delivery separately.</p>}
      </section>
      <section aria-labelledby="payment-options-title" className="rounded-2xl border border-line bg-surface p-5 shadow-soft sm:p-6">
        <h2 id="payment-options-title" className="text-2xl font-semibold">Payment methods</h2>
        <div className="mt-4 grid items-start gap-4 sm:grid-cols-2">
          <div className="rounded-xl border border-line bg-ivory p-4">
            <QrCode className="size-6 text-forest" aria-hidden="true" />
            <h3 className="mt-2 text-lg font-semibold">Scan a UPI QR code</h3>
            {qrImage ? (
              <details className="mt-2">
                <summary className="flex min-h-11 cursor-pointer items-center font-medium text-forest underline underline-offset-4">
                  Show merchant QR
                </summary>
                <p className="mt-2 text-sm text-muted">Scan with your UPI app after confirmation. Check the recipient and enter the amount the bakery confirmed.</p>
                <a
                  href={qrImage.src}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-3 inline-flex max-w-full flex-col items-center gap-2 rounded-lg bg-white p-2 text-sm font-medium text-forest underline underline-offset-4"
                >
                  <Image
                    src={qrImage.src}
                    alt="Bakery UPI payment QR"
                    width={qrImage.width}
                    height={qrImage.height}
                    unoptimized
                    className="h-auto w-full max-w-72"
                  />
                  Open full-size QR
                </a>
              </details>
            ) : (
              <p className="mt-1 text-sm text-muted">Ask the bakery for its payment QR on WhatsApp. Scan it in your UPI app after the bakery confirms your total.</p>
            )}
          </div>
          <div className="rounded-xl border border-line bg-ivory p-4">
            <CreditCard className="size-6 text-forest" aria-hidden="true" />
            <h3 className="mt-2 text-lg font-semibold">Other payment methods</h3>
            {paymentMethods?.other?.length ? (
              <>
                <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-muted">
                  {paymentMethods.other.map((method) => <li key={method}>{method}</li>)}
                </ul>
                <p className="mt-2 text-sm text-muted">Ask the bakery how to complete payment using your preferred method.</p>
              </>
            ) : (
              <p className="mt-1 text-sm text-muted">Ask on WhatsApp whether a payment link, bank transfer, or cash on pickup is available.</p>
            )}
          </div>
        </div>
      </section>
      <WhatsAppHandoff handoff={review.handoff}>
        <div className="mt-6 flex flex-wrap gap-3 border-t border-line pt-6">
          <ButtonLink href="/checkout" variant="secondary">Edit checkout details</ButtonLink>
          <Button
            variant="ghost"
            onClick={() => {
              basketActions.clear();
              setReview(null);
              router.replace("/checkout");
            }}
          >
            I&apos;ve sent it &mdash; clear basket
          </Button>
        </div>
      </WhatsAppHandoff>
    </>
  );
}
