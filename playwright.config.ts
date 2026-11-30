import { defineConfig, devices } from "@playwright/test";

const baseURL = process.env.E2E_BASE_URL ?? "http://127.0.0.1:3000";

// E2E runs must never spend the owner's Gemini quota. The fixture providers are
// deterministic and local; the inspection test skips if the server was started
// without them.
process.env.VISION_PROVIDER ??= "fixture";
process.env.EMBEDDING_PROVIDER ??= "fixture";

export default defineConfig({
  testDir: "./tests/e2e",
  fullyParallel: false,
  workers: 1,
  timeout: 30_000,
  expect: { timeout: 5_000 },
  use: {
    baseURL,
    trace: "on-first-retry",
  },
  webServer: process.env.E2E_BASE_URL
    ? undefined
    : {
        command: "npm run build && npm run start -- -p 3000",
        url: baseURL,
        reuseExistingServer: !process.env.CI,
        timeout: 180_000,
        env: {
          ADMIN_EMAIL: process.env.E2E_ADMIN_EMAIL ?? "admin@parakh.test",
          VISION_PROVIDER: process.env.VISION_PROVIDER ?? "fixture",
          EMBEDDING_PROVIDER: process.env.EMBEDDING_PROVIDER ?? "fixture",
        },
      },
  projects: [
    {
      name: "chromium",
      use: { ...devices["Desktop Chrome"] },
    },
  ],
});
