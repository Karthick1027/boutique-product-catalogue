/**
 * Grants or revokes dashboard access for an existing Firebase Auth user.
 *
 *   npm run admin:grant -- owner@example.com
 *   npm run admin:grant -- owner@example.com --revoke
 *
 * Uses Application Default Credentials (`gcloud auth application-default login`)
 * or FIREBASE_SERVICE_ACCOUNT_KEY. The user must sign in again afterwards.
 */
import { applicationDefault, cert, initializeApp } from "firebase-admin/app";
import { getAuth } from "firebase-admin/auth";

const [email, flag] = process.argv.slice(2);
if (!email || !email.includes("@")) {
  console.error("Usage: npm run admin:grant -- <email> [--revoke]");
  process.exit(1);
}

const projectId = process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID || process.env.GCLOUD_PROJECT;
if (!projectId) {
  console.error("Set NEXT_PUBLIC_FIREBASE_PROJECT_ID (e.g. in your shell) to choose the Firebase project.");
  process.exit(1);
}

const serviceAccount = process.env.FIREBASE_SERVICE_ACCOUNT_KEY?.trim();
const isEmulator = Boolean(process.env.FIREBASE_AUTH_EMULATOR_HOST);
initializeApp({
  projectId,
  ...(isEmulator ? {} : { credential: serviceAccount ? cert(JSON.parse(serviceAccount)) : applicationDefault() }),
});

async function main(address: string) {
  const auth = getAuth();
  const user = await auth.getUserByEmail(address);
  const claims = { ...(user.customClaims ?? {}) };
  if (flag === "--revoke") delete claims.admin;
  else claims.admin = true;
  await auth.setCustomUserClaims(user.uid, claims);
  // Ends existing sessions so the change takes effect immediately.
  await auth.revokeRefreshTokens(user.uid);
  console.log(`${flag === "--revoke" ? "Revoked" : "Granted"} admin access for ${address} on project ${projectId}.`);
}

main(email).then(
  () => process.exit(0),
  (error) => {
    console.error(error instanceof Error ? error.message : error);
    process.exit(1);
  },
);
