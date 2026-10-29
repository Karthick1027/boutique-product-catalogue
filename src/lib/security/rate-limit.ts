import "server-only";

import { Timestamp } from "firebase-admin/firestore";
import { adminDb } from "@/lib/firebase/admin";
import { isFirebaseConfigured } from "@/lib/firebase/env";
import { hashIdentifier } from "./request";

/**
 * Fixed-window rate limiter. Uses Firestore when connected so limits hold
 * across server instances; falls back to process memory otherwise. Keys are
 * hashed, so no raw IP addresses are stored. Documents expire via TTL.
 */

const memory = new Map<string, { count: number; windowStart: number }>();

export async function consumeRateLimit(scope: string, identifier: string, limit: number, windowMs: number): Promise<boolean> {
  const key = `${scope}_${hashIdentifier(identifier)}`;
  const now = Date.now();

  if (!isFirebaseConfigured) {
    const entry = memory.get(key);
    if (!entry || now - entry.windowStart >= windowMs) {
      memory.set(key, { count: 1, windowStart: now });
      return true;
    }
    entry.count += 1;
    return entry.count <= limit;
  }

  const db = adminDb();
  const ref = db.collection("rateLimits").doc(key);
  return db.runTransaction(async (transaction) => {
    const snapshot = await transaction.get(ref);
    const data = snapshot.data() as { count?: number; windowStart?: number } | undefined;
    const expireAt = Timestamp.fromMillis(now + windowMs * 2);
    if (!data?.windowStart || now - data.windowStart >= windowMs) {
      transaction.set(ref, { count: 1, windowStart: now, expireAt });
      return true;
    }
    const count = (data.count ?? 0) + 1;
    transaction.update(ref, { count, expireAt });
    return count <= limit;
  });
}
