"use client";

import { Check, Copy, ExternalLink, Hourglass, MessageCircle, Send } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import type { WhatsAppHandoff as Handoff } from "@/app/actions/inquiries";
import { buttonClasses } from "@/components/ui/button";
import { formatPhoneForDisplay } from "@/lib/phone";

/**
 * Final step: the message is ready, but nothing has been sent or confirmed.
 * The customer opens WhatsApp and presses Send; the bakery then confirms.
 */
export function WhatsAppHandoff({ handoff, children }: { handoff: Handoff; children?: React.ReactNode }) {
  const headingRef = useRef<HTMLHeadingElement>(null);
  const [copied, setCopied] = useState<"ok" | "failed" | null>(null);

  useEffect(() => {
    headingRef.current?.focus();
  }, []);

  async function copyMessage() {
    try {
      await navigator.clipboard.writeText(handoff.message);
      setCopied("ok");
    } catch {
      setCopied("failed");
    }
  }

  return (
    <section aria-labelledby="handoff-title" className="rounded-3xl border border-line bg-surface p-5 shadow-lift sm:p-8">
      <div className="flex size-12 items-center justify-center rounded-full bg-sage-50 text-forest">
        <MessageCircle className="size-6" aria-hidden="true" />
      </div>
      <h2 id="handoff-title" ref={headingRef} tabIndex={-1} className="mt-4 text-3xl font-semibold focus:outline-none">
        Your WhatsApp message is ready
      </h2>
      <p className="mt-2 text-muted">Your order has not been sent yet. Two quick steps:</p>

      <ol className="mt-5 space-y-3">
        <li className="flex gap-3">
          <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-forest text-sm font-semibold text-ivory">1</span>
          <span>Open WhatsApp using the button below.</span>
        </li>
        <li className="flex gap-3">
          <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-forest text-sm font-semibold text-ivory">2</span>
          <span>
            Check the message and press <strong>Send</strong> <Send className="inline size-4 align-[-2px]" aria-hidden="true" /> in WhatsApp.
          </span>
        </li>
      </ol>

      <a href={handoff.whatsappUrl} target="_blank" rel="noopener noreferrer" className={buttonClasses("whatsapp", "lg", "mt-6 w-full sm:w-auto")}>
        <MessageCircle className="size-5" aria-hidden="true" />
        Open WhatsApp
      </a>

      <div className="mt-6 flex gap-3 rounded-xl bg-warning-50 px-4 py-3 text-sm text-warning">
        <Hourglass className="mt-0.5 size-4.5 shrink-0" aria-hidden="true" />
        <p>
          <strong>Status: awaiting confirmation.</strong> Your order is confirmed only when the bakery replies on WhatsApp with availability,
          the final total and payment details.
          {handoff.reference && (
            <>
              {" "}
              Your reference is <strong className="font-mono tracking-wide">{handoff.reference}</strong>.
            </>
          )}
        </p>
      </div>

      <details className="group mt-6 rounded-xl border border-line">
        <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between px-4 font-medium [&::-webkit-details-marker]:hidden">
          WhatsApp didn&apos;t open?
          <span className="text-sm text-muted group-open:hidden">Show options</span>
        </summary>
        <div className="space-y-4 border-t border-line px-4 py-4 text-sm">
          <p>
            <a href={handoff.fallbackUrl} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-10 items-center gap-1.5 font-semibold text-forest underline underline-offset-4">
              Try the alternative WhatsApp link <ExternalLink className="size-4" aria-hidden="true" />
            </a>
          </p>
          <p className="text-muted">
            Or copy the message below and send it to <strong className="text-espresso">{formatPhoneForDisplay(handoff.bakeryNumber)}</strong> on WhatsApp.
          </p>
          <div className="flex flex-wrap items-center gap-3">
            <button type="button" onClick={copyMessage} className={buttonClasses("secondary", "sm")}>
              {copied === "ok" ? <Check className="size-4" aria-hidden="true" /> : <Copy className="size-4" aria-hidden="true" />}
              {copied === "ok" ? "Copied" : "Copy message"}
            </button>
            <span role="status" className="text-sm text-muted">
              {copied === "failed" && "Copying isn't allowed here — select the text below and copy it manually."}
            </span>
          </div>
          <label htmlFor="handoff-message" className="sr-only">
            Order message
          </label>
          <textarea
            id="handoff-message"
            readOnly
            value={handoff.message}
            rows={10}
            className="w-full rounded-xl border border-line-strong bg-ivory p-3 font-mono text-base leading-relaxed sm:text-sm"
            onFocus={(event) => event.currentTarget.select()}
          />
        </div>
      </details>

      {children}
    </section>
  );
}
