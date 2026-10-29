#!/usr/bin/env node
/**
 * Runs a command with the environment for the local Firebase Emulator Suite,
 * so local development never touches a real Firebase project.
 *
 *   node scripts/with-emulator-env.mjs next dev
 */
import { spawn } from "node:child_process";

const env = {
  ...process.env,
  NEXT_PUBLIC_FIREBASE_PROJECT_ID: "demo-little-oven",
  NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET: "demo-little-oven.appspot.com",
  NEXT_PUBLIC_FIREBASE_USE_EMULATORS: "false",
  GCLOUD_PROJECT: "demo-little-oven",
  FIRESTORE_EMULATOR_HOST: process.env.FIRESTORE_EMULATOR_HOST || "127.0.0.1:8180",
  FIREBASE_AUTH_EMULATOR_HOST: process.env.FIREBASE_AUTH_EMULATOR_HOST || "127.0.0.1:9099",
  FIREBASE_STORAGE_EMULATOR_HOST: process.env.FIREBASE_STORAGE_EMULATOR_HOST || "127.0.0.1:9199",
};

const [command, ...args] = process.argv.slice(2);
if (!command) {
  console.error("Usage: node scripts/with-emulator-env.mjs <command> [...args]");
  process.exit(1);
}
const child = spawn(command, args, { env, stdio: "inherit", shell: true });
child.on("exit", (code) => process.exit(code ?? 1));
