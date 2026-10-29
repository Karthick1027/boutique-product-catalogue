import { defineConfig, devices } from "@playwright/test";

/**
 * End-to-end tests run against the real static export, served the way
 * Firebase Hosting serves it (clean URLs, 404.html): no Next.js server.
 *
 * - "storefront": The Little Oven (the default bakery), every page and viewport.
 * - "second-bakery": a separate build of the Rose & Crumb example, proving
 *   that each bakery gets its own branding, menu and WhatsApp settings.
 */
const STORE_PORT = Number(process.env.E2E_STORE_PORT ?? 3110);
const SECOND_PORT = Number(process.env.E2E_SECOND_PORT ?? 3111);

function staticSite(port: number, distDir: string, bakeryId: string) {
  return {
    command: `npm run build && node scripts/serve-static.mjs ${distDir}`,
    url: `http://localhost:${port}`,
    timeout: 600_000,
    // Always build fresh: a server left on the port could be serving old code.
    reuseExistingServer: false,
    env: {
      PORT: String(port),
      NEXT_DIST_DIR: distDir,
      NEXT_PUBLIC_BAKERY_ID: bakeryId,
      NEXT_PUBLIC_SITE_URL: `http://localhost:${port}`,
      NEXT_PUBLIC_SITE_ENV: "test",
      NEXT_TELEMETRY_DISABLED: "1",
    },
  };
}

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
      use: { ...devices["Desktop Chrome"], baseURL: `http://localhost:${STORE_PORT}` },
    },
    {
      name: "second-bakery",
      testMatch: /bakeries\/.*\.spec\.ts/,
      use: { ...devices["Desktop Chrome"], baseURL: `http://localhost:${SECOND_PORT}` },
    },
  ],
  webServer: [staticSite(STORE_PORT, ".next-e2e-store", "little-oven"), staticSite(SECOND_PORT, ".next-e2e-second", "rose-and-crumb")],
});
