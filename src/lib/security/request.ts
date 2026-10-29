import "server-only";

import { createHash } from "node:crypto";

/** Best-effort client IP from proxy headers (App Hosting, Vercel and most CDNs set these). */
export function clientIpFrom(headers: Headers): string {
  const forwarded = headers.get("x-forwarded-for");
  if (forwarded) return forwarded.split(",")[0]!.trim();
  return headers.get("x-real-ip")?.trim() || "unknown";
}

/** One-way hash so raw IP addresses are never stored. */
export function hashIdentifier(value: string): string {
  const salt = process.env.RATE_LIMIT_SALT?.trim() || "little-oven-dev-salt";
  return createHash("sha256").update(`${salt}:${value}`).digest("hex").slice(0, 40);
}

/**
 * Rejects cross-site requests to state-changing route handlers. Server Actions
 * get an equivalent check from Next.js automatically.
 */
export function isSameOrigin(request: Request): boolean {
  const origin = request.headers.get("origin");
  if (!origin) return false;
  const host = request.headers.get("x-forwarded-host") ?? request.headers.get("host");
  try {
    return new URL(origin).host === host;
  } catch {
    return false;
  }
}
