import type { MetadataRoute } from "next";

import { absoluteUrl, isProductionOrigin } from "@/lib/seo";

const DISALLOW = [
  "/api/",
  "/account",
  "/cart",
  "/pay/",
  "/login",
  "/signup",
  "/verify",
  "/forgot-password",
  "/reset-password",
  "/styleguide",
];

export default function robots(): MetadataRoute.Robots {
  // Preview deploys (no production origin configured) stay out of every index.
  if (!isProductionOrigin()) {
    return { rules: { userAgent: "*", disallow: "/" } };
  }
  return {
    rules: { userAgent: "*", allow: "/", disallow: DISALLOW },
    sitemap: absoluteUrl("/sitemap.xml"),
  };
}
