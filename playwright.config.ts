import { defineConfig, devices } from "@playwright/test";

/**
 * Storefront + responsive suites run against a production build in demo mode
 * (no Firebase). When started under the Firebase emulators
 * (`npm run test:e2e:emulators`), a second production build connected to the
 * emulators runs the admin suite.
 *
 * The WhatsApp number below is a test fixture only, never shown as real
 * business information.
 */
import { TEST_WHATSAPP_NUMBER } from "./tests/e2e/support";
const DEMO_PORT = Number(process.env.E2E_DEMO_PORT ?? 3100);
const EMULATOR_PORT = Number(process.env.E2E_EMULATOR_PORT ?? 3200);
const withEmulators = Boolean(process.env.FIRESTORE_EMULATOR_HOST);

const sharedEnv = {
  NEXT_PUBLIC_BAKERY_WHATSAPP_NUMBER: TEST_WHATSAPP_NUMBER,
  NEXT_PUBLIC_SITE_ENV: "test",
  NEXT_TELEMETRY_DISABLED: "1",
  // Tests submit many inquiries from one IP; production keeps the default limit.
  INQUIRY_RATE_LIMIT: "1000",
};

export default defineConfig({
  testDir: "tests/e2e",
  outputDir: "test-results/artifacts",
  fullyParallel: true,
  workers: process.env.CI ? 2 : 4,
  retries: process.env.CI ? 1 : 0,
  timeout: 60_000,
  expect: { timeout: 10_000 },
  reporter: [["list"], ["html", { open: "never", outputFolder: "playwright-report" }]],
  use: { trace: "retain-on-failure", screenshot: "only-on-failure" },
  projects: [
    {
      name: "storefront",
      testMatch: /storefront\/.*\.spec\.ts/,
      use: { ...devices["Desktop Chrome"], baseURL: `http://localhost:${DEMO_PORT}` },
    },
    ...(withEmulators
      ? [
          {
            name: "admin",
            testMatch: /admin\/.*\.spec\.ts/,
            use: { ...devices["Desktop Chrome"], baseURL: `http://localhost:${EMULATOR_PORT}` },
          },
        ]
      : []),
  ],
  webServer: [
    {
      command: `npx next build && npx next start -p ${DEMO_PORT}`,
      url: `http://localhost:${DEMO_PORT}`,
      timeout: 600_000,
      reuseExistingServer: !process.env.CI,
      env: {
        ...sharedEnv,
        NEXT_DIST_DIR: ".next-e2e-demo",
        NEXT_PUBLIC_SITE_URL: `http://localhost:${DEMO_PORT}`,
        NEXT_PUBLIC_FIREBASE_PROJECT_ID: "",
        NEXT_PUBLIC_FIREBASE_USE_EMULATORS: "false",
      },
    },
    ...(withEmulators
      ? [
          {
            command: `npx next build && npx next start -p ${EMULATOR_PORT}`,
            url: `http://localhost:${EMULATOR_PORT}`,
            timeout: 600_000,
            reuseExistingServer: false,
            stdout: "pipe" as const,
            env: {
              ...sharedEnv,
              NEXT_DIST_DIR: ".next-e2e-emulator",
              // No env fallback: the bakery number must come from Firestore settings.
              NEXT_PUBLIC_BAKERY_WHATSAPP_NUMBER: "",
              NEXT_PUBLIC_SITE_URL: `http://localhost:${EMULATOR_PORT}`,
              NEXT_PUBLIC_FIREBASE_PROJECT_ID: "demo-little-oven",
              NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET: "demo-little-oven.appspot.com",
              NEXT_PUBLIC_FIREBASE_USE_EMULATORS: "false",
              // Follow whatever ports the running emulators use (set by firebase emulators:exec).
              NEXT_PUBLIC_FIREBASE_AUTH_EMULATOR_HOST: process.env.FIREBASE_AUTH_EMULATOR_HOST ?? "127.0.0.1:9099",
              NEXT_PUBLIC_FIREBASE_STORAGE_EMULATOR_HOST: process.env.FIREBASE_STORAGE_EMULATOR_HOST ?? "127.0.0.1:9199",
              INQUIRY_STORAGE_ENABLED: "true",
              RATE_LIMIT_SALT: "e2e-only-salt",
            },
          },
        ]
      : []),
  ],
});
