/**
 * Seeds Firestore with the labelled sample catalogue and, on the emulator,
 * creates test sign-in accounts.
 *
 *   npm run seed:emulator               # local Emulator Suite (safe default)
 *   npx tsx scripts/seed.ts --production # a real project: sample catalogue only, never users
 *
 * Every seeded product and category has `isDemo: true` and shows a "Sample"
 * badge until the owner removes it from the dashboard.
 */
import { initializeApp, applicationDefault, cert } from "firebase-admin/app";
import { getAuth } from "firebase-admin/auth";
import { FieldValue, getFirestore } from "firebase-admin/firestore";
import { demoCategories, demoProducts } from "../src/content/demo-catalog";

const args = new Set(process.argv.slice(2));
const isEmulator = Boolean(process.env.FIRESTORE_EMULATOR_HOST);
const projectId = process.env.GCLOUD_PROJECT || process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID || (isEmulator ? "demo-little-oven" : "");

if (!isEmulator && !args.has("--production")) {
  console.error("Refusing to seed: FIRESTORE_EMULATOR_HOST is not set. Pass --production to seed a real project deliberately.");
  process.exit(1);
}
if (!isEmulator && (!projectId || projectId.startsWith("demo-"))) {
  // demo-* IDs exist only in the emulators; never fall back to one for a real project.
  console.error("Refusing to seed: set NEXT_PUBLIC_FIREBASE_PROJECT_ID to the real project (e.g. the-little-oven).");
  process.exit(1);
}

const serviceAccount = process.env.FIREBASE_SERVICE_ACCOUNT_KEY?.trim();
initializeApp({
  projectId,
  ...(isEmulator ? {} : { credential: serviceAccount ? cert(JSON.parse(serviceAccount)) : applicationDefault() }),
});
const db = getFirestore();

async function seedCatalog() {
  const existing = await db.collection("products").limit(1).get();
  if (!existing.empty && !args.has("--force")) {
    console.log("Products already exist; skipping catalogue seed (use --force to overwrite sample records).");
    return;
  }
  const batch = db.batch();
  for (const { id, ...category } of demoCategories) {
    batch.set(db.collection("categories").doc(id), { ...category, createdAt: FieldValue.serverTimestamp(), updatedAt: FieldValue.serverTimestamp() });
  }
  for (const { id, createdAt: _c, updatedAt: _u, ...product } of demoProducts) {
    batch.set(db.collection("products").doc(id), { ...product, createdAt: FieldValue.serverTimestamp(), updatedAt: FieldValue.serverTimestamp() });
  }
  await batch.commit();
  console.log(`Seeded ${demoCategories.length} sample categories and ${demoProducts.length} sample products.`);
}

/** Emulator-only accounts. Real admin accounts are created in the Firebase console. */
async function seedEmulatorUsers() {
  const auth = getAuth();
  const password = process.env.SEED_ADMIN_PASSWORD || "emulator-only-password";
  const accounts = [
    { email: "admin@example.com", claims: { admin: true } },
    { email: "staff@example.com", claims: null },
  ];
  for (const account of accounts) {
    let uid: string;
    try {
      uid = (await auth.getUserByEmail(account.email)).uid;
      await auth.updateUser(uid, { password });
    } catch {
      uid = (await auth.createUser({ email: account.email, password, emailVerified: true })).uid;
    }
    await auth.setCustomUserClaims(uid, account.claims);
  }
  console.log(`Emulator accounts ready: admin@example.com (admin) and staff@example.com (no admin access), password "${password}".`);
}

/** Emulator-only test fixture: a placeholder bakery number so checkout can be exercised. */
async function seedTestSettings() {
  await db.collection("settings").doc("public").set({ whatsappNumber: "+910000000000" }, { merge: true });
  console.log("Test settings saved (emulator only).");
}

async function main() {
  await seedCatalog();
  if (isEmulator) await seedEmulatorUsers();
  if (isEmulator && args.has("--test-settings")) await seedTestSettings();
}

main().then(
  () => process.exit(0),
  (error) => {
    console.error(error);
    process.exit(1);
  },
);
