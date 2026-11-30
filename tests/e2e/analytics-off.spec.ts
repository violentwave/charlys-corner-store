import { expect, test, type Page, type Request } from "@playwright/test";

/**
 * Analytics OFF (P60-2): the main suite's server has no NEXT_PUBLIC_GA_MEASUREMENT_ID, so
 * the whole consent layer must be absent — no banner, no footer link, and zero requests
 * to Google. (The "analytics on" suite lives in consent.spec.ts + pnpm e2e:consent.)
 */

const GA_HOSTS = /googletagmanager\.com|google-analytics\.com/;

async function spyGoogle(page: Page): Promise<string[]> {
  const urls: string[] = [];
  for (const pattern of ["https://www.googletagmanager.com/**", "https://www.google-analytics.com/**"]) {
    // Stub too, so a stray request would never leave the machine even in this suite.
    await page.route(pattern, (route) =>
      route.fulfill({ status: 200, contentType: "application/javascript", body: "" }),
    );
  }
  page.on("request", (request: Request) => {
    if (GA_HOSTS.test(request.url())) urls.push(request.url());
  });
  return urls;
}

test("without a measurement id there is no banner, no footer link, no GA request", async ({ page }) => {
  const gaRequests = await spyGoogle(page);
  await page.goto("/");
  await expect(page.getByTestId("garment-picker")).toBeVisible({ timeout: 30_000 });

  await expect(page.locator("#ga-consent-defaults")).toHaveCount(0);
  await expect(page.locator("#ga-gtag")).toHaveCount(0);
  await expect(page.getByTestId("consent-banner")).toHaveCount(0);
  await expect(page.getByTestId("cookie-settings")).toHaveCount(0);

  // Walk a couple of routes: still nothing, and the choice storage is never touched.
  await page.goto("/about");
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible({ timeout: 30_000 });
  await page.goto("/faq");
  expect(await page.evaluate(() => window.localStorage.getItem("ccs-consent-v1"))).toBeNull();
  expect(gaRequests).toEqual([]);
});
