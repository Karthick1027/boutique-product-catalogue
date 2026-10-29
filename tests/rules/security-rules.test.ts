import { readFileSync } from "node:fs";
import {
  assertFails,
  assertSucceeds,
  initializeTestEnvironment,
  type RulesTestEnvironment,
} from "@firebase/rules-unit-testing";
import { deleteDoc, doc, getDoc, setDoc, updateDoc } from "firebase/firestore";
import { getBytes, ref, uploadBytes } from "firebase/storage";
import { afterAll, beforeAll, beforeEach, describe, it } from "vitest";

/**
 * Runs against the Firestore and Storage emulators (`npm run test:rules`).
 * Verifies deny-by-default and every explicitly granted permission.
 */

let env: RulesTestEnvironment;

const product = (overrides: Record<string, unknown> = {}) => ({
  name: "Truffle Cake",
  basePricePaise: 65000,
  availability: "available",
  isPublished: true,
  ...overrides,
});

beforeAll(async () => {
  env = await initializeTestEnvironment({
    projectId: "demo-little-oven-rules",
    firestore: { rules: readFileSync("firestore.rules", "utf8"), host: "127.0.0.1", port: 8180 },
    storage: { rules: readFileSync("storage.rules", "utf8"), host: "127.0.0.1", port: 9199 },
  });
});

afterAll(async () => {
  await env?.cleanup();
});

beforeEach(async () => {
  await env.clearFirestore();
  await env.withSecurityRulesDisabled(async (context) => {
    const db = context.firestore();
    await setDoc(doc(db, "products/live"), product());
    await setDoc(doc(db, "products/draft"), product({ isPublished: false }));
    await setDoc(doc(db, "categories/active"), { name: "Cakes", isActive: true });
    await setDoc(doc(db, "categories/hidden"), { name: "Old", isActive: false });
    await setDoc(doc(db, "settings/public"), { bakeryName: "Test" });
    await setDoc(doc(db, "settings/private"), { secret: true });
    await setDoc(doc(db, "orderInquiries/one"), { customerName: "Asha", customerPhone: "+919876543210", status: "pending" });
    await setDoc(doc(db, "customCakeInquiries/one"), { customerName: "Ravi", status: "pending" });
    await setDoc(doc(db, "rateLimits/key"), { count: 1 });
  });
});

const visitor = () => env.unauthenticatedContext().firestore();
const customer = () => env.authenticatedContext("customer", { email: "customer@example.com" }).firestore();
const admin = () => env.authenticatedContext("owner", { admin: true }).firestore();

describe("Firestore: public catalogue", () => {
  it("lets visitors read published products, active categories and public settings", async () => {
    await assertSucceeds(getDoc(doc(visitor(), "products/live")));
    await assertSucceeds(getDoc(doc(visitor(), "categories/active")));
    await assertSucceeds(getDoc(doc(visitor(), "settings/public")));
  });

  it("hides drafts, inactive categories and private settings from visitors and non-admin users", async () => {
    await assertFails(getDoc(doc(visitor(), "products/draft")));
    await assertFails(getDoc(doc(customer(), "products/draft")));
    await assertFails(getDoc(doc(visitor(), "categories/hidden")));
    await assertFails(getDoc(doc(customer(), "settings/private")));
  });

  it("blocks catalogue and settings writes from visitors and signed-in non-admins", async () => {
    for (const db of [visitor(), customer()]) {
      await assertFails(setDoc(doc(db, "products/new"), product()));
      await assertFails(updateDoc(doc(db, "products/live"), { basePricePaise: 1 }));
      await assertFails(deleteDoc(doc(db, "products/live")));
      await assertFails(setDoc(doc(db, "categories/new"), { name: "X", isActive: true }));
      await assertFails(setDoc(doc(db, "settings/public"), { bakeryName: "Hacked", whatsappNumber: "+10000000000" }));
    }
  });

  it("lets admins manage the catalogue and settings", async () => {
    await assertSucceeds(getDoc(doc(admin(), "products/draft")));
    await assertSucceeds(setDoc(doc(admin(), "products/new"), product()));
    await assertSucceeds(updateDoc(doc(admin(), "products/live"), { basePricePaise: 70000 }));
    await assertSucceeds(deleteDoc(doc(admin(), "products/live")));
    await assertSucceeds(setDoc(doc(admin(), "categories/new"), { name: "Breads", isActive: true }));
    await assertSucceeds(setDoc(doc(admin(), "settings/public"), { bakeryName: "Real Name" }));
  });

  it("validates the shape of admin product writes", async () => {
    await assertFails(setDoc(doc(admin(), "products/bad-price"), product({ basePricePaise: -1 })));
    await assertFails(setDoc(doc(admin(), "products/float-price"), product({ basePricePaise: 10.5 })));
    await assertFails(setDoc(doc(admin(), "products/bad-availability"), product({ availability: "maybe" })));
    await assertFails(setDoc(doc(admin(), "products/no-name"), product({ name: "" })));
  });
});

describe("Firestore: customer data", () => {
  it("never lets visitors or other users read inquiries", async () => {
    for (const db of [visitor(), customer()]) {
      await assertFails(getDoc(doc(db, "orderInquiries/one")));
      await assertFails(getDoc(doc(db, "customCakeInquiries/one")));
    }
  });

  it("blocks direct inquiry creation (only the validated server flow may create them)", async () => {
    await assertFails(setDoc(doc(visitor(), "orderInquiries/spam"), { customerName: "Bot" }));
    await assertFails(setDoc(doc(customer(), "customCakeInquiries/spam"), { customerName: "Bot" }));
  });

  it("lets admins review, update and delete inquiries", async () => {
    await assertSucceeds(getDoc(doc(admin(), "orderInquiries/one")));
    await assertSucceeds(updateDoc(doc(admin(), "orderInquiries/one"), { status: "confirmed" }));
    await assertSucceeds(deleteDoc(doc(admin(), "customCakeInquiries/one")));
  });

  it("keeps rate-limit bookkeeping server-only, even for admins", async () => {
    await assertFails(getDoc(doc(visitor(), "rateLimits/key")));
    await assertFails(getDoc(doc(admin(), "rateLimits/key")));
  });

  it("denies unknown collections by default", async () => {
    await assertFails(getDoc(doc(admin(), "anything/else")));
    await assertFails(setDoc(doc(visitor(), "anything/else"), { a: 1 }));
  });
});

describe("Storage rules", () => {
  const png = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 0]);
  const imagePath = "catalog/products/p1/photo.png";

  beforeEach(async () => {
    await env.clearStorage();
    await env.withSecurityRulesDisabled(async (context) => {
      await uploadBytes(ref(context.storage(), imagePath), png, { contentType: "image/png" });
      await uploadBytes(ref(context.storage(), "private/notes.txt"), new TextEncoder().encode("secret"), { contentType: "text/plain" });
    });
  });

  it("serves catalogue images publicly", async () => {
    await assertSucceeds(getBytes(ref(env.unauthenticatedContext().storage(), imagePath)));
  });

  it("denies everything outside the catalogue folders", async () => {
    await assertFails(getBytes(ref(env.unauthenticatedContext().storage(), "private/notes.txt")));
    await assertFails(uploadBytes(ref(env.authenticatedContext("owner", { admin: true }).storage(), "private/x.png"), png, { contentType: "image/png" }));
  });

  it("blocks uploads from visitors and non-admin users", async () => {
    await assertFails(uploadBytes(ref(env.unauthenticatedContext().storage(), "catalog/products/p1/new.png"), png, { contentType: "image/png" }));
    await assertFails(uploadBytes(ref(env.authenticatedContext("customer").storage(), "catalog/products/p1/new.png"), png, { contentType: "image/png" }));
  });

  it("lets admins upload images within type and size limits only", async () => {
    const storage = env.authenticatedContext("owner", { admin: true }).storage();
    await assertSucceeds(uploadBytes(ref(storage, "catalog/products/p1/new.png"), png, { contentType: "image/png" }));
    await assertSucceeds(uploadBytes(ref(storage, "catalog/branding/logo/logo.webp"), png, { contentType: "image/webp" }));
    await assertFails(uploadBytes(ref(storage, "catalog/products/p1/page.html"), png, { contentType: "text/html" }));
    await assertFails(uploadBytes(ref(storage, "catalog/products/p1/vector.svg"), png, { contentType: "image/svg+xml" }));
    await assertFails(uploadBytes(ref(storage, "catalog/other/p1/x.png"), png, { contentType: "image/png" }));
    const tooLarge = new Uint8Array(5 * 1024 * 1024 + 1);
    await assertFails(uploadBytes(ref(storage, "catalog/products/p1/huge.png"), tooLarge, { contentType: "image/png" }));
  });
});
