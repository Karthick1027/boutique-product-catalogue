import "server-only";

import { Timestamp } from "firebase-admin/firestore";

/** Converts Firestore Timestamps to ISO strings so documents are plain, serialisable objects. */
export function plainDocument(data: Record<string, unknown>): Record<string, unknown> {
  const result: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(data)) {
    result[key] = value instanceof Timestamp ? value.toDate().toISOString() : value;
  }
  return result;
}
