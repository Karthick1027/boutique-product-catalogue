// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from "vitest";

/**
 * Authorization tests run the real session checks (lib/security/session.ts)
 * with Firebase mocked, proving that admin actions and routes refuse anyone
 * without a valid admin session — before touching the database.
 */

const state = vi.hoisted(() => ({
  cookie: undefined as string | undefined,
  decoded: null as Record<string, unknown> | null,
  setCookie: vi.fn(),
  deleteCookie: vi.fn(),
}));

const firestore = vi.hoisted(() => {
  const doc = { delete: vi.fn(async () => undefined), update: vi.fn(async () => undefined), get: vi.fn(async () => ({ exists: true, get: () => "some-slug" })), set: vi.fn(), create: vi.fn() };
  const collection = vi.fn(() => ({ doc: vi.fn(() => doc) }));
  return { collection, doc };
});

const storage = vi.hoisted(() => ({ save: vi.fn(async () => undefined), getFiles: vi.fn(async () => [[]]), enabled: true }));

vi.mock("next/headers", () => ({
  cookies: async () => ({
    get: (name: string) => (name === "__session" && state.cookie ? { name, value: state.cookie } : undefined),
    set: state.setCookie,
    delete: state.deleteCookie,
  }),
  headers: async () => new Headers(),
}));

vi.mock("next/server", async (importOriginal) => ({
  ...(await importOriginal<typeof import("next/server")>()),
  connection: async () => undefined,
}));

vi.mock("next/cache", () => ({ updateTag: vi.fn(), refresh: vi.fn(), revalidatePath: vi.fn(), cacheLife: vi.fn(), cacheTag: vi.fn() }));

vi.mock("@/lib/firebase/env", () => ({
  isFirebaseConfigured: true,
  useFirebaseEmulators: false,
  firebasePublicConfig: { projectId: "test-project", storageBucket: "test-bucket" },
  emulatorHosts: {},
  get isStorageEnabled() {
    return storage.enabled;
  },
}));

vi.mock("@/lib/firebase/admin", () => ({
  adminAuth: () => ({
    verifySessionCookie: vi.fn(async () => {
      if (!state.decoded) throw new Error("invalid session");
      return state.decoded;
    }),
    verifyIdToken: vi.fn(async (token: string) => {
      if (token.startsWith("bad")) throw new Error("invalid token");
      return state.decoded;
    }),
    createSessionCookie: vi.fn(async () => "session-cookie-value"),
  }),
  adminDb: () => ({ collection: firestore.collection }),
  adminBucket: () => ({ file: () => ({ save: storage.save }), getFiles: storage.getFiles }),
  storageDownloadUrl: (path: string, token: string) => `https://firebasestorage.googleapis.com/v0/b/test-bucket/o/${encodeURIComponent(path)}?alt=media&token=${token}`,
  storagePathFromUrl: (url: string) => (url.startsWith("https://firebasestorage.googleapis.com/v0/b/test-bucket/o/") ? "catalog/x" : null),
}));

const actions = await import("@/app/admin/actions");
const sessionRoute = await import("@/app/api/admin/session/route");
const uploadRoute = await import("@/app/api/admin/upload/route");

beforeEach(() => {
  state.cookie = undefined;
  state.decoded = null;
  storage.enabled = true;
  vi.clearAllMocks();
});

describe("admin server actions", () => {
  const calls = {
    saveProduct: () => actions.saveProduct({ name: "Hack" }, "abc", true),
    deleteProduct: () => actions.deleteProduct("abc"),
    updateProductFlags: () => actions.updateProductFlags("abc", { isFeatured: true }),
    saveCategory: () => actions.saveCategory({ name: "Hack" }, "abc", true),
    deleteCategory: () => actions.deleteCategory("abc"),
    moveCategory: () => actions.moveCategory("abc", "up"),
    setCategoryActive: () => actions.setCategoryActive("abc", false),
    saveSettings: () => actions.saveSettings({ bakeryName: "Hack" }),
    updateInquiry: () => actions.updateInquiry("order", "abc", { status: "confirmed", ownerNote: "" }),
    deleteInquiry: () => actions.deleteInquiry("order", "abc"),
    removeDemoContent: () => actions.removeDemoContent(),
  };

  for (const [name, call] of Object.entries(calls)) {
    it(`${name} is refused without a session and never touches Firestore`, async () => {
      const result = await call();
      expect(result).toEqual({ ok: false, error: "Your admin session has expired. Please sign in again." });
      expect(firestore.collection).not.toHaveBeenCalled();
    });
  }

  it("refuses a valid session that lacks the admin claim", async () => {
    state.cookie = "cookie";
    state.decoded = { uid: "u1", email: "staff@example.com" };
    expect(await actions.deleteProduct("abc")).toMatchObject({ ok: false });
    expect(firestore.collection).not.toHaveBeenCalled();
  });

  it("refuses a revoked or forged session cookie", async () => {
    state.cookie = "forged";
    state.decoded = null;
    expect(await actions.saveSettings({ bakeryName: "X" })).toMatchObject({ ok: false });
    expect(firestore.collection).not.toHaveBeenCalled();
  });

  it("allows an admin session", async () => {
    state.cookie = "cookie";
    state.decoded = { uid: "u1", email: "owner@example.com", admin: true };
    expect(await actions.deleteProduct("abc")).toMatchObject({ ok: true });
    expect(firestore.collection).toHaveBeenCalledWith("products");
    expect(firestore.doc.delete).toHaveBeenCalled();
  });

  it("still validates admin input", async () => {
    state.cookie = "cookie";
    state.decoded = { uid: "u1", admin: true };
    expect(await actions.deleteProduct("../../etc")).toEqual({ ok: false, error: "Invalid product." });
    expect(await actions.updateInquiry("order", "abc", { status: "paid", ownerNote: "" })).toEqual({ ok: false, error: "Invalid update." });
    const settings = await actions.saveSettings({ bakeryName: "", whatsappNumber: "12345" });
    expect(settings.ok).toBe(false);
    if (!settings.ok) expect(Object.keys(settings.fieldErrors ?? {})).toEqual(expect.arrayContaining(["bakeryName", "whatsappNumber"]));
  });
});

function sessionRequest(body: unknown, origin = "http://localhost:3000") {
  return new Request("http://localhost:3000/api/admin/session", {
    method: "POST",
    headers: { "content-type": "application/json", origin, host: "localhost:3000" },
    body: JSON.stringify(body),
  });
}

describe("session endpoint", () => {
  const nowSeconds = () => Math.floor(Date.now() / 1000);

  it("rejects cross-site requests", async () => {
    const response = await sessionRoute.POST(sessionRequest({ idToken: "x".repeat(40) }, "https://evil.example"));
    expect(response.status).toBe(403);
  });

  it("rejects accounts without the admin claim", async () => {
    state.decoded = { uid: "u1", auth_time: nowSeconds() };
    const response = await sessionRoute.POST(sessionRequest({ idToken: "x".repeat(40) }));
    expect(response.status).toBe(403);
    expect(state.setCookie).not.toHaveBeenCalled();
  });

  it("requires a recent sign-in", async () => {
    state.decoded = { uid: "u1", admin: true, auth_time: nowSeconds() - 3600 };
    const response = await sessionRoute.POST(sessionRequest({ idToken: "x".repeat(40) }));
    expect(response.status).toBe(401);
  });

  it("rejects invalid tokens and malformed bodies", async () => {
    expect((await sessionRoute.POST(sessionRequest({ idToken: "bad".padEnd(40, "x") }))).status).toBe(401);
    expect((await sessionRoute.POST(sessionRequest({ idToken: 42 }))).status).toBe(400);
  });

  it("issues an httpOnly, SameSite=Strict session cookie to admins", async () => {
    state.decoded = { uid: "u1", admin: true, auth_time: nowSeconds() };
    const response = await sessionRoute.POST(sessionRequest({ idToken: "x".repeat(40) }));
    expect(response.status).toBe(200);
    expect(state.setCookie).toHaveBeenCalledWith(
      "__session",
      "session-cookie-value",
      expect.objectContaining({ httpOnly: true, sameSite: "strict", path: "/" }),
    );
  });
});

function uploadRequest(file: File, folder = "products") {
  const body = new FormData();
  body.set("file", file);
  body.set("folder", folder);
  body.set("entityId", "product123");
  return new Request("http://localhost:3000/api/admin/upload", { method: "POST", headers: { origin: "http://localhost:3000", host: "localhost:3000" }, body });
}

const png = () => new File([new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, ...Array(32).fill(0)])], "cake.png", { type: "image/png" });

describe("image upload endpoint", () => {
  it("rejects uploads without an admin session", async () => {
    const response = await uploadRoute.POST(uploadRequest(png()));
    expect(response.status).toBe(401);
    expect(storage.save).not.toHaveBeenCalled();
  });

  it("rejects files that aren't real images, even when named like one", async () => {
    state.cookie = "cookie";
    state.decoded = { uid: "u1", admin: true };
    const svg = new File(["<svg xmlns='http://www.w3.org/2000/svg'><script>alert(1)</script></svg>"], "cake.png", { type: "image/png" });
    expect((await uploadRoute.POST(uploadRequest(svg))).status).toBe(415);
    expect((await uploadRoute.POST(uploadRequest(png(), "../secrets"))).status).toBe(400);
    expect(storage.save).not.toHaveBeenCalled();
  });

  it("rejects files over 5 MB", async () => {
    state.cookie = "cookie";
    state.decoded = { uid: "u1", admin: true };
    const big = new File([new Uint8Array(5 * 1024 * 1024 + 1)], "big.jpg", { type: "image/jpeg" });
    expect((await uploadRoute.POST(uploadRequest(big))).status).toBe(413);
  });

  it("stores a valid image for an admin", async () => {
    state.cookie = "cookie";
    state.decoded = { uid: "u1", admin: true };
    const response = await uploadRoute.POST(uploadRequest(png()));
    expect(response.status).toBe(200);
    const { url } = (await response.json()) as { url: string };
    expect(url).toMatch(/^https:\/\/firebasestorage\.googleapis\.com\/v0\/b\/test-bucket\/o\/catalog%2Fproducts%2Fproduct123%2F.+\.png\?alt=media&token=/);
    expect(storage.save).toHaveBeenCalledWith(expect.any(Buffer), expect.objectContaining({ contentType: "image/png" }));
  });

  it("is turned off with a clear message when Firebase Storage isn't set up", async () => {
    storage.enabled = false;
    state.cookie = "cookie";
    state.decoded = { uid: "u1", admin: true };
    const response = await uploadRoute.POST(uploadRequest(png()));
    expect(response.status).toBe(503);
    expect(((await response.json()) as { error: string }).error).toMatch(/Photo uploads are turned off/);
    expect(storage.save).not.toHaveBeenCalled();
  });
});

describe("image sources", () => {
  const saveLogo = (logoUrl: string) => actions.saveSettings({ bakeryName: "Bakery", logoUrl });

  it("accepts images bundled with the site, even without Firebase Storage", async () => {
    storage.enabled = false;
    state.cookie = "cookie";
    state.decoded = { uid: "u1", admin: true };
    expect(await saveLogo("/images/hero-cake.png")).toMatchObject({ ok: true });
    expect(storage.getFiles).not.toHaveBeenCalled();
  });

  it("accepts this project's uploads and rejects any other URL or path", async () => {
    state.cookie = "cookie";
    state.decoded = { uid: "u1", admin: true };
    expect(await saveLogo("https://firebasestorage.googleapis.com/v0/b/test-bucket/o/catalog%2Fbranding%2Flogo%2Fa.png?alt=media")).toMatchObject({ ok: true });
    for (const url of ["https://evil.example/logo.png", "/images/not-in-library.png", "/admin/logo.png"]) {
      expect(await saveLogo(url)).toMatchObject({ ok: false, error: expect.stringMatching(/site images/) });
    }
  });
});
