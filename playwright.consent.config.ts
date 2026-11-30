import { defineConfig, devices } from "@playwright/test";

/**
 * The consent suite's own config (P60-2): the GA measurement ID is inlined into the
 * client bundle at build time, so "analytics on" needs its own server. This config builds
 * with a fake ID and serves it on port 3100, running only consent.spec.ts; the main suite
 * (pnpm e2e) keeps running without the ID so it can assert the analytics-off behavior.
 * Run it AFTER the main suite (CI does): `pnpm build` here rewrites .next with the ID.
 * See `pnpm e2e:consent`.
 */

const PORT = 3100;

export default defineConfig({
  testDir: "./tests/e2e",
  testMatch: /consent\.spec\.ts/,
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
    // `next start`, not `next dev`: Next 16 allows only one dev server per project, and
    // a dev server (without the ID) is typically already running. `pnpm build` here is
    // what puts the fake ID into the client bundle.
    command: `pnpm build && pnpm start -p ${PORT}`,
    url: `http://localhost:${PORT}`,
    reuseExistingServer: !process.env.CI,
    timeout: 420_000,
    env: {
      ...process.env,
      // Fake but format-valid ID: only the shape matters, requests are route-stubbed.
      NEXT_PUBLIC_GA_MEASUREMENT_ID: "G-TEST123456",
      NEXT_PUBLIC_SITE_URL: "https://charlyscornerstoreteesandapparel.com",
    },
  },
});
