/**
 * Shared SEO helpers (P60-1). Facts only — everything comes from `src/lib/site.ts`
 * and `src/content/faq.ts`; unknowns stay out of the markup until the owner answers
 * Brief §6 (docs/00 §6).
 */
import { site } from "@/lib/site";
import type { FaqItem } from "@/content/faq";

/** The indexable pages (one list for the sitemap, tests and canonicals). */
export const PUBLIC_ROUTES = ["/", "/about", "/business", "/services", "/contact", "/faq", "/privacy"] as const;

/** Absolute URL on the configured origin (site.url). */
export function absoluteUrl(path: string): string {
  const base = site.url.replace(/\/$/, "");
  return path === "/" ? `${base}/` : `${base}${path.startsWith("/") ? path : `/${path}`}`;
}

/**
 * True only for the real production origin. Preview deploys (unset NEXT_PUBLIC_SITE_URL,
 * localhost, Render preview URLs) must never be indexed.
 */
export function isProductionOrigin(): boolean {
  const raw = process.env.NEXT_PUBLIC_SITE_URL;
  if (!raw) return false;
  let url: URL;
  try {
    url = new URL(raw);
  } catch {
    return false;
  }
  if (url.protocol !== "https:") return false;
  const host = url.hostname;
  if (host === "localhost" || host === "127.0.0.1" || host === "0.0.0.0") return false;
  if (host.endsWith(".onrender.com")) return false;
  return true;
}

/** XSS-safe string for `dangerouslySetInnerHTML` (Next.js JSON-LD guide). */
export function jsonLdScript(data: unknown): string {
  return JSON.stringify(data).replace(/</g, "\\u003c");
}

type JsonLd = Record<string, unknown>;

/** The shop, as schema.org sees it. Only confirmed facts; optional keys only when set. */
export function localBusinessJsonLd(): JsonLd {
  const data: JsonLd = {
    "@context": "https://schema.org",
    "@type": "LocalBusiness",
    name: site.name,
    alternateName: site.legalName,
    url: absoluteUrl("/"),
    email: site.email,
    logo: absoluteUrl("/brand/logo.png"),
    image: absoluteUrl("/brand/logo.png"),
    description: `Custom tees, hats, hoodies, and promo products in ${site.city}, ${site.region}.`,
    address: {
      "@type": "PostalAddress",
      addressLocality: site.city,
      addressRegion: site.region,
      addressCountry: "US",
    },
    areaServed: site.areaServed,
  };
  if (site.phone) data.telephone = site.phone;
  if (site.address) data.address = { ...(data.address as JsonLd), streetAddress: site.address };
  if (site.hours) data.openingHours = site.hours;
  const sameAs = Object.values(site.socials).filter((url): url is string => Boolean(url));
  if (sameAs.length > 0) data.sameAs = sameAs;
  return data;
}

/** FAQPage from the FAQ content (plain text; each item is one Question). */
export function faqJsonLd(items: readonly FaqItem[]): JsonLd {
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: items.map((item) => ({
      "@type": "Question",
      name: item.question,
      acceptedAnswer: { "@type": "Answer", text: item.answer },
    })),
  };
}

/** BreadcrumbList: Home → … → page. */
export function breadcrumbJsonLd(trail: readonly { name: string; href: string }[]): JsonLd {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [{ name: "Home", href: "/" }, ...trail].map((item, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: item.name,
      item: absoluteUrl(item.href),
    })),
  };
}

/** The site-wide share card (src/app/opengraph-image.tsx); size and alt kept in step with it. */
export const OG_IMAGE = {
  url: "/opengraph-image",
  width: 1200,
  height: 630,
  type: "image/png",
  alt: `${site.name} — custom tees, hats, hoodies and promo products in ${site.city}, ${site.region}`,
} as const;

/**
 * Full Open Graph block for a page. Next replaces (doesn't merge) a parent's `openGraph`
 * when a page sets its own, so every page goes through this to keep site_name, type,
 * locale, url and the share image. Titles get the shop name unless they already have it.
 */
export function pageOpenGraph(path: string, title: string, description: string) {
  return {
    type: "website" as const,
    siteName: site.name,
    locale: "en_US",
    url: path,
    title: title.includes(site.name) ? title : `${title} | ${site.name}`,
    description,
    images: [OG_IMAGE],
  };
}
