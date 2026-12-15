import { defineConfig, devices } from "@playwright/test";

const port = Number(process.env.E2E_STORE_PORT ?? 3110);
const baseURL = "http://localhost:" + port;
const distDir = ".next-e2e-store";

export default defineConfig({
  testDir: "tests/e2e",
  outputDir: "test-results/artifacts",
  fullyParallel: true,
  workers: process.env.CI ? 2 : 4,
  retries: process.env.CI ? 1 : 0,
  timeout: 60_000,
  reporter: "list",
  use: {
    ...devices["Desktop Chrome"],
    baseURL,
    channel: process.env.PLAYWRIGHT_CHANNEL,
    trace: "retain-on-failure",
  },
  webServer: {
    command: "npm run build && node scripts/serve-static.mjs " + distDir,
    url: baseURL,
    timeout: 600_000,
    reuseExistingServer: false,
    env: {
      PORT: String(port),
      NEXT_DIST_DIR: distDir,
      NEXT_PUBLIC_SITE_URL: baseURL,
      NEXT_PUBLIC_SITE_ENV: "production",
      NEXT_PUBLIC_WHATSAPP_NUMBER: "+12025550123",
      NEXT_TELEMETRY_DISABLED: "1",
    },
  },
});
