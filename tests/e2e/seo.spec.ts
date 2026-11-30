import { expect, test } from "@playwright/test";

/** SEO foundation (P60-1): sitemap, robots, JSON-LD, noindex metas, OG image. Desktop only. */

const desktopOnly = () => test.skip(test.info().project.name !== "desktop", "desktop only");

test("sitemap lists exactly the seven public URLs", async ({ request }) => {
  desktopOnly();
  const res = await request.get("/sitemap.xml");
  expect(res.status()).toBe(200);
  const xml = await res.text();
  const locs = xml.match(/<loc>(.*?)<\/loc>/g) ?? [];
  expect(locs).toHaveLength(7);
  for (const path of ["/", "/about", "/business", "/services", "/contact", "/faq", "/privacy"]) {
    expect(xml).toContain(`<loc>https://charlyscornerstoreteesandapparel.com${path === "/" ? "/" : path}</loc>`);
  }
  // The shop stays out until it's a real shop.
  expect(xml).not.toContain("/shop");
});

test("robots.txt allows crawling the site but blocks the app routes", async ({ request }) => {
  desktopOnly();
  const res = await request.get("/robots.txt");
  expect(res.status()).toBe(200);
  const txt = await res.text();
  expect(txt).toContain("Allow: /");
  expect(txt).toContain("Disallow: /api/");
  expect(txt).toContain("Disallow: /account");
  expect(txt).toContain("Sitemap: https://charlyscornerstoreteesandapparel.com/sitemap.xml");
});

test("the home page has exactly one LocalBusiness JSON-LD script", async ({ page }) => {
  desktopOnly();
  await page.goto("/");
  const scripts = page.locator('script[type="application/ld+json"]');
  await expect(scripts).toHaveCount(1);
  const data = JSON.parse((await scripts.textContent())!);
  expect(data["@type"]).toBe("LocalBusiness");
  expect(data.name).toBeTruthy();
  // No invented facts: phone/address street/hours only appear once the owner provides them.
  expect(data.telephone).toBeUndefined();
  expect((data.address as { streetAddress?: string }).streetAddress).toBeUndefined();
  expect(data.openingHours).toBeUndefined();
});

test("the FAQ page has a FAQPage JSON-LD matching the visible questions", async ({ page }) => {
  desktopOnly();
  await page.goto("/faq");
  const scripts = page.locator('script[type="application/ld+json"]');
  const count = await scripts.count();
  expect(count).toBeGreaterThanOrEqual(2); // FAQPage + BreadcrumbList (LocalBusiness is site-wide)
  const types: string[] = [];
  const faqData = { questions: 0 };
  for (let i = 0; i < count; i++) {
    const data = JSON.parse((await scripts.nth(i).textContent())!);
    types.push(data["@type"]);
    if (data["@type"] === "FAQPage") faqData.questions = (data.mainEntity as unknown[]).length;
  }
  expect(types).toContain("FAQPage");
  expect(types).toContain("BreadcrumbList");
  const visible = await page.locator("details summary").count();
  expect(faqData.questions).toBe(visible);
});

test("noindex routes render the robots meta", async ({ page }) => {
  desktopOnly();
  for (const path of ["/login", "/pay/x", "/shop"]) {
    await page.goto(path);
    await expect(page.locator('meta[name="robots"]').first()).toHaveAttribute("content", /noindex/);
  }
});

test("the OG image route serves a 1200x630 PNG", async ({ request }) => {
  desktopOnly();
  const res = await request.get("/opengraph-image");
  expect(res.status()).toBe(200);
  expect(res.headers()["content-type"]).toContain("image/png");
  const body = await res.body();
  // PNG magic bytes + IHDR width/height at fixed offsets.
  expect(body.subarray(0, 4)).toEqual(Buffer.from([0x89, 0x50, 0x4e, 0x47]));
  expect(body.readUInt32BE(16)).toBe(1200);
  expect(body.readUInt32BE(20)).toBe(630);
});

test("every public page keeps the full Open Graph card (site name, url, image)", async ({ page }) => {
  desktopOnly();
  for (const path of ["/", "/about", "/business", "/services", "/contact", "/faq"]) {
    await page.goto(path);
    const og = (p: string) => page.locator(`meta[property="og:${p}"]`).first();
    await expect(og("site_name"), path).toHaveAttribute("content", /Charly/);
    await expect(og("type"), path).toHaveAttribute("content", "website");
    await expect(og("url"), path).toHaveAttribute("content", new RegExp(`${path === "/" ? "/?" : path}$`));
    await expect(og("image"), path).toHaveAttribute("content", /\/opengraph-image/);
  }
});
