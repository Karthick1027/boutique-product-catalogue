import { defineConfig } from "vitest/config";

/** Security-rules tests. Run with `npm run test:rules` (starts the emulators). */
export default defineConfig({
  test: {
    environment: "node",
    include: ["tests/rules/**/*.test.ts"],
    testTimeout: 20_000,
    hookTimeout: 30_000,
    fileParallelism: false,
  },
});
