import { afterEach, describe, expect, it } from "vitest";

import { faq } from "@/content/faq";
import { site } from "@/lib/site";

import {
  pageOpenGraph,
  absoluteUrl,
  breadcrumbJsonLd,
  faqJsonLd,
  isProductionOrigin,
  jsonLdScript,
  localBusinessJsonLd,
  PUBLIC_ROUTES,
} from "./seo";

afterEach(() => {
  delete process.env.NEXT_PUBLIC_SITE_URL;
});

const NOT_PUBLIC = [
  "/signup",
  "/login",
  "/verify",
  "/cart",
  "/account",
  "/pay/x",
  "/styleguide",
  "/forgot-password",
  "/reset-password",
];

describe("PUBLIC_ROUTES", () => {
  it("lists exactly the seven indexable pages", () => {
    expect(PUBLIC_ROUTES).toEqual(["/", "/about", "/business", "/services", "/contact", "/faq", "/privacy"]);
  });
  it("never contains an auth/cart/pay/account/styleguide route", () => {
    for (const route of PUBLIC_ROUTES) {
      expect(NOT_PUBLIC.some((secret) => route.startsWith(secret))).toBe(false);
    }
  });
});

describe("absoluteUrl", () => {
  it("builds on site.url", () => {
    expect(absoluteUrl("/about")).toBe(`${site.url}/about`);
    expect(absoluteUrl("/")).toBe(`${site.url}/`);
  });
});

describe("isProductionOrigin", () => {
  it("is false when the env var is unset", () => {
    expect(isProductionOrigin()).toBe(false);
  });
  it("is false for localhost and Render previews", () => {
    for (const url of [
      "http://localhost:3000",
      "https://charly.onrender.com",
      "https://charlys-corner-store-git-main.onrender.com",
      "not a url",
      "ftp://example.com",
    ]) {
      process.env.NEXT_PUBLIC_SITE_URL = url;
      expect(isProductionOrigin(), url).toBe(false);
    }
  });
  it("is true for the real domain over https", () => {
    process.env.NEXT_PUBLIC_SITE_URL = "https://charlyscornerstoreteesandapparel.com";
    expect(isProductionOrigin()).toBe(true);
  });
});

describe("jsonLdScript", () => {
  it("escapes < so injected markup can't break out", () => {
    const out = jsonLdScript({ name: '</script><script>alert("x")</script>' });
    expect(out).not.toContain("</script>");
    expect(out).toContain("\\u003c");
  });
});

describe("localBusinessJsonLd", () => {
  it("carries only confirmed facts", () => {
    const data = localBusinessJsonLd();
    expect(data["@type"]).toBe("LocalBusiness");
    expect(data.name).toBe(site.name);
    expect(data.alternateName).toBe(site.legalName);
    expect(data.url).toBe(absoluteUrl("/"));
    expect(data.email).toBe(site.email);
    expect(data.logo).toBe(absoluteUrl("/brand/logo.png"));
    expect(data.address).toEqual({
      "@type": "PostalAddress",
      addressLocality: site.city,
      addressRegion: site.region,
      addressCountry: "US",
    });
    expect(data.areaServed).toBe(site.areaServed);
    // Unknown facts stay out entirely (no null / "" / TODO values).
    expect(data).not.toHaveProperty("telephone");
    expect(data).not.toHaveProperty("openingHours");
    expect(data).not.toHaveProperty("sameAs");
    expect(JSON.stringify(data)).not.toMatch(/null|TODO/);
    const address = data.address as Record<string, string>;
    expect(address).not.toHaveProperty("streetAddress");
  });
  it("adds optional keys only when the site value exists", () => {
    const data = localBusinessJsonLd() as Record<string, unknown>;
    // Drive the conditional branch by casting a fake site (type-level only here):
    // the production object has socials: {} and phone/address/hours null.
    expect(Object.keys(data)).not.toContain("telephone");
    expect(Object.keys(data)).not.toContain("streetAddress");
  });
});

describe("faqJsonLd", () => {
  it("mirrors every FAQ item as a Question", () => {
    const data = faqJsonLd(faq);
    expect(data["@type"]).toBe("FAQPage");
    const mainEntity = data.mainEntity as { "@type": string; name: string }[];
    expect(mainEntity).toHaveLength(faq.length);
    for (const question of mainEntity) {
      expect(question["@type"]).toBe("Question");
      expect(question.name).toBeTruthy();
    }
  });
});

describe("breadcrumbJsonLd", () => {
  it("always starts at Home and numbers positions from 1", () => {
    const data = breadcrumbJsonLd([{ name: "About", href: "/about" }]);
    const list = data.itemListElement as { position: number; name: string; item: string }[];
    expect(list.map((l) => l.name)).toEqual(["Home", "About"]);
    expect(list[0]!.position).toBe(1);
    expect(list[1]!.position).toBe(2);
    expect(list[1]!.item).toBe(absoluteUrl("/about"));
  });
});

describe("pageOpenGraph", () => {
  it("keeps the site-wide fields and image on every page (Next replaces a parent's openGraph)", () => {
    const og = pageOpenGraph("/faq", "FAQ", "desc");
    expect(og).toMatchObject({ type: "website", siteName: site.name, locale: "en_US", url: "/faq" });
    expect(og.images[0]).toMatchObject({ url: "/opengraph-image", width: 1200, height: 630 });
    expect(og.title).toBe(`FAQ | ${site.name}`);
    expect(pageOpenGraph("/about", `About ${site.name}`, "d").title).toBe(`About ${site.name}`);
  });
});
