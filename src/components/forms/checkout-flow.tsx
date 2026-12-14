"use client";

import { createContext, useContext, useState, type Dispatch, type ReactNode, type SetStateAction } from "react";
import type { WhatsAppHandoff } from "@/lib/ordering/handoff";
import type { OrderInquiryInput, OrderTotals } from "@/types";

type CheckoutReview = {
  details: OrderInquiryInput;
  totals: OrderTotals;
  handoff: WhatsAppHandoff;
};

const CheckoutContext = createContext<{
  review: CheckoutReview | null;
  setReview: Dispatch<SetStateAction<CheckoutReview | null>>;
} | null>(null);

export function CheckoutFlow({ children }: { children: ReactNode }) {
  const [review, setReview] = useState<CheckoutReview | null>(null);
  return <CheckoutContext.Provider value={{ review, setReview }}>{children}</CheckoutContext.Provider>;
}

export function useCheckoutFlow() {
  const flow = useContext(CheckoutContext);
  if (!flow) throw new Error("Checkout steps require CheckoutFlow.");
  return flow;
}
