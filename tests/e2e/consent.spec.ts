import { expect, test, type Page, type Request } from "@playwright/test";

/**
 * GA4 + our own cookie banner (P60-2). Runs ONLY against the consent config's own server
 * (pnpm e2e:consent) which sets a fake NEXT_PUBLIC_GA_MEASUREMENT_ID at dev-server start —
 * the ID is inlined into the client bundle, so "analytics on" needs its own server. The
 * main suite (pnpm e2e) runs without the ID and asserts the analytics-off behavior in
 * analytics-off.spec.ts.
 *
 * Every Google endpoint is route-stubbed here, so the tests never hit Google.
 */

const GA_HOSTS = /googletagmanager\.com|google-analytics\.com/;

/** Route-stub both Google hosts (empty JS body) and count every request to them. */
async function spyGoogle(page: Page): Promise<string[]> {
  const urls: string[] = [];
  for (const pattern of ["https://www.googletagmanager.com/**", "https://www.google-analytics.com/**"]) {
    await page.route(pattern, (route) =>
      route.fulfill({ status: 200, contentType: "application/javascript", body: "// stubbed: tests never hit Google" }),
    );
  }
  page.on("request", (request: Request) => {
    if (GA_HOSTS.test(request.url())) urls.push(request.url());
  });
  return urls;
}

async function consentChoice(page: Page): Promise<string | null> {
  return page.evaluate(() => window.localStorage.getItem("ccs-consent-v1"));
}

/** All dataLayer entries flattened to plain arrays (the shim pushes Arguments objects). */
async function dataLayer(page: Page): Promise<unknown[][]> {
  return page.evaluate(() =>
    (window.dataLayer ?? []).map((entry) =>
      Array.from(entry as ArrayLike<unknown>).map((part) =>
        part && typeof part === "object" ? Object.assign({}, part) : part,
      ),
    ),
  );
}

async function seedGaCookies(page: Page): Promise<void> {
  await page.evaluate(() => {
    document.cookie = "_ga=GA1.1.111111111.2222222222; path=/";
    document.cookie = "_ga_TESTCONTAINER=GS1.1.3333333333.1.0.0; path=/";
    document.cookie = "_gid=GA1.2.999999999.1777777777; path=/";
  });
}

function gaCookieNames(cookies: { name: string }[]): string[] {
  return cookies.map((c) => c.name).filter((n) => n.startsWith("_ga") || n === "_gid" || n === "_gat");
}

test.describe("consent banner, desktop", () => {
  let gaRequests: string[];

  test.beforeEach(async ({ page }) => {
    gaRequests = await spyGoogle(page);
  });

  test("first visit: banner, inline defaults denied, no gtag.js request, no _ga cookie", async ({ page }) => {
    await page.goto("/");
    const banner = page.getByTestId("consent-banner");
    await expect(banner).toBeVisible({ timeout: 30_000 });

    // The inline shim exists in the initial HTML and defaults everything to denied.
    const shim = page.locator("#ga-consent-defaults");
    await expect(shim).toHaveCount(1);
    const shimText = (await shim.textContent()) ?? "";
    expect(shimText).toContain("'analytics_storage': 'denied'");
    expect(shimText).toContain("'ad_storage': 'denied'");
    expect(shimText).toContain("'ad_user_data': 'denied'");
    expect(shimText).toContain("'ad_personalization': 'denied'");

    expect(gaRequests).toEqual([]); // nothing sent to Google before Accept
    expect(gaCookieNames(await page.context().cookies())).toEqual([]);

    // Keyboard-operable: Tab reaches the banner's buttons (it's at the end of the page flow).
    await banner.getByRole("button", { name: "Decline" }).focus();
    await page.keyboard.press("Tab");
    await expect(banner.getByRole("button", { name: "Accept" })).toBeFocused();
    // Esc is NOT a choice: the banner stays.
    await page.keyboard.press("Escape");
    await expect(banner).toBeVisible();
  });

  test("Accept: gtag.js loads, analytics_storage granted, the choice survives a reload", async ({ page }) => {
    await page.goto("/");
    const gtagJs = page.waitForRequest((r) => r.url().includes("googletagmanager.com/gtag/js"), { timeout: 30_000 });
    await page.getByTestId("consent-accept").click();
    await gtagJs;

    const entries = await dataLayer(page);
    expect(entries).toContainEqual(["consent", "update", { analytics_storage: "granted" }]);
    const jsAndConfig = entries.filter((e) => e[0] === "js" || e[0] === "config");
    expect(jsAndConfig.length).toBeGreaterThanOrEqual(2);
    const config = entries.find((e) => e[0] === "config");
    expect(config).toContain("G-TEST123456");
    expect(JSON.stringify(config?.[2])).toContain('"allow_google_signals":false');

    expect(await consentChoice(page)).toContain('"granted"');
    await page.reload();
    await expect(page.getByTestId("consent-banner")).toHaveCount(0);
    expect(await consentChoice(page)).toContain('"granted"');
  });

  test("Decline: no GA requests, ever, across navigations; the choice survives a reload", async ({ page }) => {
    await page.goto("/");
    await expect(page.getByTestId("consent-banner")).toBeVisible({ timeout: 30_000 });
    await page.getByTestId("consent-decline").click();
    await expect(page.getByTestId("consent-banner")).toHaveCount(0);
    expect(await consentChoice(page)).toContain('"denied"');

    await page.goto("/about");
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible({ timeout: 30_000 });
    await page.goto("/faq");
    await page.reload();
    expect(await consentChoice(page)).toContain('"denied"');
    expect(gaRequests).toEqual([]);
  });

  test("footer Cookie settings re-opens the banner; switching to Decline removes _ga* cookies", async ({ page }) => {
    await page.goto("/");
    await expect(page.getByTestId("consent-banner")).toBeVisible({ timeout: 30_000 });
    const gtagJs = page.waitForRequest((r) => r.url().includes("googletagmanager.com/gtag/js"), { timeout: 30_000 });
    await page.getByTestId("consent-accept").click();
    await gtagJs;

    // Seed what GA4 would have set (the stub never does), then take back the choice.
    await seedGaCookies(page);
    expect(gaCookieNames(await page.context().cookies()).length).toBeGreaterThan(0);

    const settings = page.getByTestId("cookie-settings");
    await expect(settings).toBeVisible();
    await settings.click();
    await expect(page.getByTestId("consent-banner")).toBeVisible({ timeout: 10_000 });
    expect(await consentChoice(page)).toBeNull(); // cleared → asked again

    await page.getByTestId("consent-decline").click();
    await expect(page.getByTestId("consent-banner")).toHaveCount(0);
    expect(gaCookieNames(await page.context().cookies())).toEqual([]);
    // The consent mode state is flipped back to denied for the running page, too.
    expect(await dataLayer(page)).toContainEqual(["consent", "update", { analytics_storage: "denied" }]);
  });

  test("axe: the banner has no serious/critical violations", async ({ page }) => {
    await page.goto("/");
    await expect(page.getByTestId("consent-banner")).toBeVisible({ timeout: 30_000 });
    const { axeViolations } = await import("./axe");
    const violations = await axeViolations(page, '[data-testid="consent-banner"]');
    expect(violations).toEqual([]);
  });

  test("no GA script on /account or /pay/x, even when consent is granted", async ({ page }) => {
    // A verified session keeps /account from redirecting to /login.
    await page.request.post("/api/test/session", { data: { email: `consent-${Date.now()}@example.com` } });
    await page.goto("/");
    await expect(page.getByTestId("consent-banner")).toBeVisible({ timeout: 30_000 });
    const gtagJs = page.waitForRequest((r) => r.url().includes("googletagmanager.com/gtag/js"), { timeout: 30_000 });
    await page.getByTestId("consent-accept").click();
    await gtagJs;

    const onHome = gaRequests.length;
    expect(onHome).toBeGreaterThan(0);

    gaRequests.length = 0;
    await page.goto("/pay/x");
    expect(gaRequests).toEqual([]); // gtag.js never loads there
    await expect(page.locator("#ga-gtag")).toHaveCount(0);

    await page.goto("/account");
    await page.waitForURL("**/account**", { timeout: 30_000 });
    expect(gaRequests).toEqual([]);
    await expect(page.locator("#ga-gtag")).toHaveCount(0);
    await expect(page.getByTestId("consent-banner")).toHaveCount(0);
  });
});

test.describe("consent banner, mobile-360", () => {
  test.use({ viewport: { width: 360, height: 780 } });

  test("usable at 360px; on builder step 3 it never covers the action bar's primary button", async ({
    page,
  }, testInfo) => {
    const gaRequests = await spyGoogle(page);

    // A verified session (uploads/steps behave like the other builder specs).
    await page.setExtraHTTPHeaders({ "x-forwarded-for": `203.0.113.${1 + Math.floor(Math.random() * 254)}` });
    await page.request.post("/api/test/session", { data: { email: `consentm-${Date.now()}@example.com` } });

    // Home at 360px with the banner up.
    await page.goto("/");
    const banner = page.getByTestId("consent-banner");
    await expect(banner).toBeVisible({ timeout: 30_000 });
    const homeBox = await banner.boundingBox();
    expect(homeBox, "banner fits the 360px viewport").not.toBeNull();
    expect(homeBox!.x).toBeGreaterThanOrEqual(0);
    expect(homeBox!.x + homeBox!.width).toBeLessThanOrEqual(360.5);
    await page.screenshot({ path: "test-results/consent/home-360.png", fullPage: false, animations: "disabled" });
    await testInfo.attach("home-360.png", { path: "test-results/consent/home-360.png", contentType: "image/png" });
    expect(gaRequests).toEqual([]);

    // Builder colors step (step 2), banner still up.
    await page.getByTestId("garment-picker").waitFor({ timeout: 30_000 });
    await page.getByRole("button", { name: "Step 2: Colors" }).click();
    await expect(page.getByRole("button", { name: /Black/ }).first()).toBeVisible({ timeout: 15_000 });
    await page.screenshot({
      path: "test-results/consent/builder-colors-360.png",
      fullPage: false,
      animations: "disabled",
    });
    await testInfo.attach("builder-colors-360.png", {
      path: "test-results/consent/builder-colors-360.png",
      contentType: "image/png",
    });

    // Step 3: the fixed action bar appears; the banner must sit above it, never on it.
    await page.getByRole("button", { name: "Step 3: Design" }).click();
    const actionBar = page.getByTestId("action-bar");
    await expect(actionBar).toBeVisible({ timeout: 15_000 });
    await expect
      .poll(
        async () => {
          const barBox = await actionBar.boundingBox();
          const bannerBox = await banner.boundingBox();
          if (!barBox || !bannerBox) return false;
          // Lifted above the bar (or no overlap at all): the bar's Continue stays clickable.
          return bannerBox.y + bannerBox.height <= barBox.y + 1;
        },
        { timeout: 10_000 },
      )
      .toBe(true);
    await expect(page.getByTestId("action-continue")).toBeVisible();
    await page.screenshot({
      path: "test-results/consent/builder-step3-360.png",
      fullPage: false,
      animations: "disabled",
    });
    await testInfo.attach("builder-step3-360.png", {
      path: "test-results/consent/builder-step3-360.png",
      contentType: "image/png",
    });
  });
});
