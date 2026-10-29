/**
 * Public Firebase configuration. These identifiers are not secrets: they are
 * embedded in browser JavaScript by design. Security comes from Firebase
 * Authentication, the Firestore/Storage rules and server-side checks.
 *
 * NEXT_PUBLIC_* variables are inlined at build time, so they must be read with
 * literal `process.env.NAME` expressions.
 */

export const useFirebaseEmulators = process.env.NEXT_PUBLIC_FIREBASE_USE_EMULATORS === "true";

const projectId = process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID?.trim() ?? "";

export const firebasePublicConfig = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY?.trim() || (useFirebaseEmulators ? "demo-api-key" : ""),
  authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN?.trim() || (projectId ? `${projectId}.firebaseapp.com` : ""),
  projectId,
  storageBucket:
    process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET?.trim() || (projectId ? `${projectId}.firebasestorage.app` : ""),
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID?.trim() ?? "",
};

/**
 * True when a Firebase project is connected (real or emulated). When false, the
 * storefront serves the bundled demo catalogue and the admin area explains how
 * to connect Firebase instead of pretending a backend exists.
 */
export const isFirebaseConfigured = Boolean(projectId) && (useFirebaseEmulators || Boolean(firebasePublicConfig.apiKey));

/**
 * Cloud Storage for Firebase is optional: new buckets need the paid Blaze plan.
 * Without it, photo uploads are turned off and admins choose from the images
 * bundled in public/images (src/content/image-library.ts). The emulators provide
 * Storage unless NEXT_PUBLIC_FIREBASE_STORAGE_ENABLED is "false".
 */
export const isStorageEnabled =
  isFirebaseConfigured &&
  (useFirebaseEmulators
    ? process.env.NEXT_PUBLIC_FIREBASE_STORAGE_ENABLED !== "false"
    : process.env.NEXT_PUBLIC_FIREBASE_STORAGE_ENABLED === "true");

/** Defaults match firebase.json; overridable when emulators run on other ports. */
export const emulatorHosts = {
  auth: process.env.NEXT_PUBLIC_FIREBASE_AUTH_EMULATOR_HOST?.trim() || "127.0.0.1:9099",
  firestore: process.env.FIRESTORE_EMULATOR_HOST?.trim() || "127.0.0.1:8180",
  storage: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_EMULATOR_HOST?.trim() || "127.0.0.1:9199",
};
