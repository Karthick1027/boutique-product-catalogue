import "server-only";

import { randomInt } from "node:crypto";
import { FieldValue, Timestamp } from "firebase-admin/firestore";
import { brand } from "@/config/site";
import { adminDb } from "@/lib/firebase/admin";
import { isFirebaseConfigured } from "@/lib/firebase/env";
import type { Fulfilment, OrderTotals, PricedLine } from "@/types";

const REFERENCE_ALPHABET = "ABCDEFGHJKMNPQRSTUVWXYZ23456789"; // no 0/O, 1/I/L

export function generateReference(): string {
  let code = "";
  for (let i = 0; i < 6; i++) code += REFERENCE_ALPHABET[randomInt(REFERENCE_ALPHABET.length)];
  return `${brand.referencePrefix}-${code}`;
}

/** Inquiries are stored only when Firebase is connected and storage is not disabled. */
export function isInquiryStorageEnabled(): boolean {
  return isFirebaseConfigured && process.env.INQUIRY_STORAGE_ENABLED !== "false";
}

function retentionExpiry(): Timestamp {
  const days = Number(process.env.INQUIRY_RETENTION_DAYS) || 180;
  return Timestamp.fromMillis(Date.now() + days * 24 * 60 * 60 * 1000);
}

export type NewOrderInquiry = {
  customerName: string;
  customerPhone: string;
  fulfilment: Fulfilment;
  addressLine: string;
  postalCode: string;
  preferredDate: string;
  timeSlot: string;
  instructions: string;
  lines: PricedLine[];
  totals: OrderTotals;
};

/**
 * Stores an order inquiry with status "pending". It becomes "confirmed" only
 * when the owner confirms it in the dashboard after talking to the customer.
 */
export async function storeOrderInquiry(inquiry: NewOrderInquiry): Promise<string> {
  const reference = generateReference();
  await adminDb()
    .collection("orderInquiries")
    .add({
      ...inquiry,
      reference,
      status: "pending",
      ownerNote: "",
      createdAt: FieldValue.serverTimestamp(),
      updatedAt: FieldValue.serverTimestamp(),
      expireAt: retentionExpiry(),
    });
  return reference;
}

export type NewCustomCakeInquiry = {
  occasion: string;
  servings: string;
  flavour: string;
  design: string;
  preferredDate: string;
  budget: string;
  customerName: string;
  customerPhone: string;
};

export async function storeCustomCakeInquiry(inquiry: NewCustomCakeInquiry): Promise<string> {
  const reference = generateReference();
  await adminDb()
    .collection("customCakeInquiries")
    .add({
      ...inquiry,
      reference,
      status: "pending",
      ownerNote: "",
      createdAt: FieldValue.serverTimestamp(),
      updatedAt: FieldValue.serverTimestamp(),
      expireAt: retentionExpiry(),
    });
  return reference;
}
