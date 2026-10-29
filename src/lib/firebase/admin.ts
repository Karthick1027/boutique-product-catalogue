import "server-only";

import { applicationDefault, cert, getApps, initializeApp, type App } from "firebase-admin/app";
import { getAuth } from "firebase-admin/auth";
import { getFirestore, type Firestore } from "firebase-admin/firestore";
import { getStorage } from "firebase-admin/storage";
import { emulatorHosts, firebasePublicConfig, isFirebaseConfigured, useFirebaseEmulators } from "./env";

/**
 * Firebase Admin SDK — server only. It bypasses security rules, so every
 * caller must authorise the request first (see lib/security/session.ts).
 */

const APP_NAME = "little-oven-admin";

function getAdminApp(): App {
  if (!isFirebaseConfigured) {
    throw new Error("Firebase is not configured. See .env.example and docs/FIREBASE_SETUP.md.");
  }
  const existing = getApps().find((app) => app.name === APP_NAME);
  if (existing) return existing;

  const strayEmulatorHost = ["FIRESTORE_EMULATOR_HOST", "FIREBASE_AUTH_EMULATOR_HOST", "FIREBASE_STORAGE_EMULATOR_HOST"].find(
    (name) => process.env[name],
  );
  if (!useFirebaseEmulators && strayEmulatorHost) {
    // The Admin SDK would silently use that emulator instead of the real project.
    throw new Error(`${strayEmulatorHost} is set but NEXT_PUBLIC_FIREBASE_USE_EMULATORS is not "true". Unset one of them.`);
  }

  if (useFirebaseEmulators) {
    // The Admin SDK picks these up automatically.
    process.env.FIRESTORE_EMULATOR_HOST ??= emulatorHosts.firestore;
    process.env.FIREBASE_AUTH_EMULATOR_HOST ??= emulatorHosts.auth;
    process.env.FIREBASE_STORAGE_EMULATOR_HOST ??= emulatorHosts.storage;
  }

  const serviceAccountJson = process.env.FIREBASE_SERVICE_ACCOUNT_KEY?.trim();
  const credential = serviceAccountJson
    ? cert(JSON.parse(serviceAccountJson))
    : useFirebaseEmulators
      ? undefined
      : applicationDefault();

  return initializeApp(
    {
      projectId: firebasePublicConfig.projectId,
      storageBucket: firebasePublicConfig.storageBucket,
      ...(credential ? { credential } : {}),
    },
    APP_NAME,
  );
}

let firestore: Firestore | null = null;

export function adminDb(): Firestore {
  if (!firestore) {
    firestore = getFirestore(getAdminApp());
    firestore.settings({ ignoreUndefinedProperties: true });
  }
  return firestore;
}

export function adminAuth() {
  return getAuth(getAdminApp());
}

export function adminBucket() {
  return getStorage(getAdminApp()).bucket();
}

/** Public download URL for an object, matching the Firebase Storage URL format. */
export function storageDownloadUrl(path: string, token: string): string {
  const bucket = firebasePublicConfig.storageBucket;
  const origin = useFirebaseEmulators ? `http://${emulatorHosts.storage}` : "https://firebasestorage.googleapis.com";
  return `${origin}/v0/b/${bucket}/o/${encodeURIComponent(path)}?alt=media&token=${token}`;
}

/** Extracts the object path from a download URL created by this app, if it belongs to our bucket. */
export function storagePathFromUrl(url: string): string | null {
  try {
    const parsed = new URL(url);
    const prefix = `/v0/b/${firebasePublicConfig.storageBucket}/o/`;
    if (!parsed.pathname.startsWith(prefix)) return null;
    return decodeURIComponent(parsed.pathname.slice(prefix.length));
  } catch {
    return null;
  }
}
