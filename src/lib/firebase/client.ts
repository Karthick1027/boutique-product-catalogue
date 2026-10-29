"use client";

import { getApp, getApps, initializeApp } from "firebase/app";
import { connectAuthEmulator, getAuth, inMemoryPersistence, setPersistence, type Auth } from "firebase/auth";
import { emulatorHosts, firebasePublicConfig, isFirebaseConfigured, useFirebaseEmulators } from "./env";

/**
 * Browser Firebase SDK, used only for the admin sign-in step. After signing in,
 * the ID token is exchanged for an httpOnly session cookie and the browser
 * session is discarded, so all privileged work happens on the server.
 */

let auth: Auth | null = null;

export async function getClientAuth(): Promise<Auth> {
  if (!isFirebaseConfigured) throw new Error("Firebase is not configured.");
  if (auth) return auth;
  const app = getApps().length ? getApp() : initializeApp(firebasePublicConfig);
  auth = getAuth(app);
  if (useFirebaseEmulators) {
    connectAuthEmulator(auth, `http://${emulatorHosts.auth}`, { disableWarnings: true });
  }
  await setPersistence(auth, inMemoryPersistence);
  return auth;
}
