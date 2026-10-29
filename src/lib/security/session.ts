import "server-only";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { cache } from "react";
import { adminAuth } from "@/lib/firebase/admin";
import { isFirebaseConfigured } from "@/lib/firebase/env";

/**
 * Admin sessions use Firebase session cookies (httpOnly, verified server-side).
 * An admin is any Firebase Auth user with the custom claim `admin: true`,
 * granted with `npm run admin:grant -- <email>`.
 *
 * Hiding admin links is never relied on for security: every admin page,
 * server action and route handler calls one of the functions below.
 */

/** "__session" is the cookie name Firebase Hosting forwards to backends. */
export const SESSION_COOKIE = "__session";
export const SESSION_MAX_AGE_SECONDS = 60 * 60 * 24 * 5; // 5 days

export type AdminUser = { uid: string; email: string };

export class NotAuthorizedError extends Error {
  constructor() {
    super("Your admin session has expired. Please sign in again.");
    this.name = "NotAuthorizedError";
  }
}

/** Verifies the session cookie (including revocation) once per request. */
export const getAdminUser = cache(async (): Promise<AdminUser | null> => {
  if (!isFirebaseConfigured) return null;
  // Session checks compare token expiry with the current time, so they must
  // run per request and never during (per-session) prerendering.
  await connection();
  const sessionCookie = (await cookies()).get(SESSION_COOKIE)?.value;
  if (!sessionCookie) return null;
  try {
    const decoded = await adminAuth().verifySessionCookie(sessionCookie, true);
    if (decoded.admin !== true) return null;
    return { uid: decoded.uid, email: decoded.email ?? "" };
  } catch {
    return null;
  }
});

/** For pages: redirects to the login screen when not signed in as an admin. */
export async function requireAdmin(): Promise<AdminUser> {
  const user = await getAdminUser();
  if (!user) redirect("/admin/login");
  return user;
}

/** For server actions and route handlers: throws instead of redirecting. */
export async function assertAdmin(): Promise<AdminUser> {
  const user = await getAdminUser();
  if (!user) throw new NotAuthorizedError();
  return user;
}
