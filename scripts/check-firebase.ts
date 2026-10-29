/**
 * Read-only check of the Firebase connection configured in .env.local.
 * It never creates, changes or deletes anything.
 *
 *   npm run firebase:check            # whatever .env.local selects (demo, emulators or the real project)
 *   npm run firebase:check:emulator   # the local Emulator Suite (start it first with `npm run emulators`)
 *
 * Exits with code 1 when any check fails, printing what to fix. Add `-- --verbose`
 * to also print the raw error messages.
 */
import { loadEnvConfig } from "@next/env";
import { applicationDefault, cert, initializeApp } from "firebase-admin/app";
import { getAuth } from "firebase-admin/auth";
import { getFirestore } from "firebase-admin/firestore";
import { getStorage } from "firebase-admin/storage";

// Same files and precedence as Next.js; variables already in the shell win.
loadEnvConfig(process.cwd());

const results: { name: string; ok: boolean; detail: string }[] = [];
const record = (name: string, ok: boolean, detail: string) => {
  results.push({ name, ok, detail });
  console.log(`${ok ? "PASS" : "FAIL"}  ${name}${detail ? ` — ${detail}` : ""}`);
};

const verbose = process.argv.includes("--verbose");

function describe(error: unknown): string {
  const message = error instanceof Error ? error.message : String(error);
  if (verbose) console.error(message);
  if (/default credentials/i.test(message)) {
    return "no server credentials: set FIREBASE_SERVICE_ACCOUNT_KEY or run `gcloud auth application-default login`";
  }
  if (/has not been used|is disabled|SERVICE_DISABLED/i.test(message)) return "the API is disabled: create the service in the Firebase console";
  if (/CONFIGURATION_NOT_FOUND/i.test(message)) return "Authentication is not enabled in the Firebase console";
  if (/NOT_FOUND|does not exist|not found/i.test(message)) return "not created yet in the Firebase console";
  if (/PERMISSION_DENIED|permission/i.test(message)) return "the credentials lack permission for this project";
  if (/ECONNREFUSED|UNAVAILABLE/i.test(message)) return "nothing is listening: start the emulators with `npm run emulators`";
  return message.split("\n")[0]!.slice(0, 200);
}

async function main() {
  const projectId = process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID?.trim() ?? "";
  const apiKey = process.env.NEXT_PUBLIC_FIREBASE_API_KEY?.trim() ?? "";
  const useEmulators = process.env.NEXT_PUBLIC_FIREBASE_USE_EMULATORS === "true";
  const bucket = process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET?.trim() || (projectId ? `${projectId}.firebasestorage.app` : "");

  if (!projectId) {
    console.log("Mode: demo (NEXT_PUBLIC_FIREBASE_PROJECT_ID is empty). The storefront uses the bundled sample catalogue; nothing to check.");
    return;
  }
  console.log(`Mode: ${useEmulators ? "local emulators" : "real Firebase project"}`);
  console.log(`Project: ${projectId}`);
  console.log(`Storage bucket: ${bucket}\n`);

  if (useEmulators) {
    process.env.FIRESTORE_EMULATOR_HOST ||= "127.0.0.1:8180";
    process.env.FIREBASE_AUTH_EMULATOR_HOST ||= process.env.NEXT_PUBLIC_FIREBASE_AUTH_EMULATOR_HOST || "127.0.0.1:9099";
    process.env.FIREBASE_STORAGE_EMULATOR_HOST ||= process.env.NEXT_PUBLIC_FIREBASE_STORAGE_EMULATOR_HOST || "127.0.0.1:9199";
    if (!projectId.startsWith("demo-")) {
      record("Emulator project ID", false, `use a "demo-" project ID (e.g. demo-little-oven) so the emulators can never reach real resources`);
    }
  } else {
    const stray = ["FIRESTORE_EMULATOR_HOST", "FIREBASE_AUTH_EMULATOR_HOST", "FIREBASE_STORAGE_EMULATOR_HOST"].find((name) => process.env[name]);
    if (stray) {
      record("Emulator variables", false, `${stray} is set in your shell; the server would refuse to start. Unset it.`);
      return;
    }

    // Web config: the API key must belong to this project. Read-only endpoint used by the Firebase JS SDK.
    if (!apiKey || !process.env.NEXT_PUBLIC_FIREBASE_APP_ID?.trim()) {
      record("Web app config", false, "NEXT_PUBLIC_FIREBASE_API_KEY and NEXT_PUBLIC_FIREBASE_APP_ID must be set");
    } else {
      try {
        const response = await fetch(`https://www.googleapis.com/identitytoolkit/v3/relyingparty/getProjectConfig?key=${encodeURIComponent(apiKey)}`);
        const body = (await response.json()) as { projectId?: string; authorizedDomains?: string[]; error?: { message?: string } };
        if (!response.ok) {
          record("Web app config / Authentication", false, describe(new Error(body.error?.message ?? `HTTP ${response.status}`)));
        } else if (body.projectId !== projectId) {
          record("Web app config", false, `the API key belongs to "${body.projectId}", not "${projectId}"`);
        } else {
          record("Web app config / Authentication", true, `authorized domains: ${(body.authorizedDomains ?? []).join(", ") || "none"}`);
        }
      } catch (error) {
        record("Web app config / Authentication", false, describe(error));
      }
    }
  }

  const serviceAccountJson = process.env.FIREBASE_SERVICE_ACCOUNT_KEY?.trim();
  let credential;
  if (!useEmulators) {
    if (serviceAccountJson) {
      try {
        const parsed = JSON.parse(serviceAccountJson) as { project_id?: string };
        if (parsed.project_id !== projectId) {
          record("Service account key", false, `the key is for "${parsed.project_id}", not "${projectId}"`);
          return;
        }
        credential = cert(parsed as Parameters<typeof cert>[0]);
        record("Service account key", true, "valid JSON for this project (contents not printed)");
      } catch {
        record("Service account key", false, "FIREBASE_SERVICE_ACCOUNT_KEY is not valid JSON; paste the whole key file on one line");
        return;
      }
    } else {
      credential = applicationDefault();
      // Fail clearly here: without credentials the SDK clients reject outside our try/catch.
      try {
        await credential.getAccessToken();
        record("Server credentials", true, "Application Default Credentials");
      } catch (error) {
        record("Server credentials", false, describe(error));
        return;
      }
    }
  }

  const app = initializeApp({ projectId, storageBucket: bucket, ...(credential ? { credential } : {}) }, "connection-check");

  try {
    const collections = await getFirestore(app).listCollections();
    record("Firestore", true, `${collections.length} top-level collection(s)`);
  } catch (error) {
    record("Firestore", false, describe(error));
  }

  try {
    const { users } = await getAuth(app).listUsers(1);
    record("Authentication (Admin)", true, users.length ? "at least one user exists" : "no users yet");
  } catch (error) {
    record("Authentication (Admin)", false, describe(error));
  }

  const storageFlag = process.env.NEXT_PUBLIC_FIREBASE_STORAGE_ENABLED;
  if (useEmulators ? storageFlag === "false" : storageFlag !== "true") {
    console.log("SKIP  Storage bucket — photo uploads are off (NEXT_PUBLIC_FIREBASE_STORAGE_ENABLED is not \"true\")");
    return;
  }
  try {
    // Listing works on both real buckets and the emulator (which lacks bucket metadata).
    const [files] = await getStorage(app).bucket().getFiles({ maxResults: 1 });
    record("Storage bucket", true, files.length ? "contains files" : "empty");
  } catch (error) {
    record("Storage bucket", false, describe(error));
  }
}

main().then(
  () => {
    const failed = results.filter((result) => !result.ok).length;
    console.log(failed ? `\n${failed} check(s) failed.` : results.length ? "\nAll checks passed." : "");
    process.exit(failed ? 1 : 0);
  },
  (error) => {
    console.error(describe(error));
    process.exit(1);
  },
);
