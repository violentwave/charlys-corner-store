import { defineConfig, devices } from "@playwright/test";

const PORT = Number(process.env.PORT ?? 3000);

export default defineConfig({
  testDir: "./tests/e2e",
  // The consent suite runs against its own server (which sets a fake GA id) — see
  // playwright.consent.config.ts and `pnpm e2e:consent`.
  testIgnore: /consent\.spec\.ts/,
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  reporter: process.env.CI ? "github" : "list",
  use: { baseURL: `http://localhost:${PORT}`, trace: "on-first-retry" },
  projects: [
    { name: "desktop", use: { ...devices["Desktop Chrome"] } },
    { name: "mobile-360", use: { ...devices["Pixel 5"], viewport: { width: 360, height: 780 } } },
  ],
  webServer: {
    command: process.env.CI ? `pnpm start -p ${PORT}` : `pnpm dev -p ${PORT}`,
    url: `http://localhost:${PORT}`,
    reuseExistingServer: !process.env.CI,
    timeout: 120_000,
    // The test-only /api/test/* helpers (they 404 without both flags) and the memory
    // storage driver, matching CI: e2e must never write to the real dev bucket, and
    // restore-link artwork must be same-origin (R2 CORS is a Phase 6 item).
    env: {
      ...process.env,
      ENABLE_TEST_HOOKS: "1",
      STORAGE_DRIVER: "memory",
      // Look like the production origin so robots.txt/sitemap/canonicals are assertable
      // (seo.spec). Next gives process env precedence over .env.local.
      NEXT_PUBLIC_SITE_URL: "https://charlyscornerstoreteesandapparel.com",
    },
  },
});
