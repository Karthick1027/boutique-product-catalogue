import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { adminAuth } from "@/lib/firebase/admin";
import { isFirebaseConfigured } from "@/lib/firebase/env";
import { isSameOrigin } from "@/lib/security/request";
import { SESSION_COOKIE, SESSION_MAX_AGE_SECONDS } from "@/lib/security/session";

const RECENT_SIGN_IN_SECONDS = 5 * 60;

function json(status: number, body: Record<string, unknown>) {
  return NextResponse.json(body, { status, headers: { "Cache-Control": "no-store" } });
}

/** Exchanges a fresh Firebase ID token for an httpOnly session cookie — admins only. */
export async function POST(request: Request) {
  if (!isFirebaseConfigured) return json(503, { error: "Firebase is not configured." });
  if (!isSameOrigin(request)) return json(403, { error: "Invalid request origin." });

  let idToken: unknown;
  try {
    ({ idToken } = await request.json());
  } catch {
    return json(400, { error: "Invalid request." });
  }
  if (typeof idToken !== "string" || idToken.length < 20 || idToken.length > 8192) {
    return json(400, { error: "Invalid request." });
  }

  try {
    const decoded = await adminAuth().verifyIdToken(idToken, true);
    if (decoded.admin !== true) {
      return json(403, { error: "This account doesn't have admin access." });
    }
    if (Date.now() / 1000 - decoded.auth_time > RECENT_SIGN_IN_SECONDS) {
      return json(401, { error: "Please sign in again." });
    }
    const sessionCookie = await adminAuth().createSessionCookie(idToken, { expiresIn: SESSION_MAX_AGE_SECONDS * 1000 });
    (await cookies()).set(SESSION_COOKIE, sessionCookie, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production" || new URL(request.url).protocol === "https:",
      sameSite: "strict",
      path: "/",
      maxAge: SESSION_MAX_AGE_SECONDS,
    });
    return json(200, { ok: true });
  } catch {
    return json(401, { error: "Sign-in could not be verified. Please try again." });
  }
}

export async function DELETE(request: Request) {
  if (!isSameOrigin(request)) return json(403, { error: "Invalid request origin." });
  (await cookies()).delete(SESSION_COOKIE);
  return json(200, { ok: true });
}
