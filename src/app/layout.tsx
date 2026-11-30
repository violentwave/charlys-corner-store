import type { Metadata, Viewport } from "next";
import "@fontsource/poppins/300.css";
import "@fontsource/poppins/400.css";
import "@fontsource/poppins/500.css";
import "@fontsource/poppins/600.css";
import "@fontsource-variable/orbitron";
import "@fontsource-variable/jetbrains-mono";
import "./globals.css";

import { Suspense } from "react";

import { Analytics } from "@/components/analytics/analytics";
import { ConsentBanner } from "@/components/analytics/consent-banner";
import { SiteFooter } from "@/components/layout/site-footer";
import { SiteHeader } from "@/components/layout/site-header";
import { Toaster } from "@/components/ui/toast";
import { jsonLdScript, localBusinessJsonLd } from "@/lib/seo";
import { site } from "@/lib/site";

export const metadata: Metadata = {
  metadataBase: new URL(site.url),
  title: {
    default: `Custom T-Shirts & Screen Printing in ${site.city}, ${site.region} | ${site.name}`,
    template: `%s | ${site.name}`,
  },
  description: `Custom tees, hats, hoodies, and promo products printed in ${site.city}, ${site.region}. Design your own mockup online. ${site.tagline}!`,
  openGraph: {
    type: "website",
    siteName: site.name,
    locale: "en_US",
    url: "/",
    title: `Custom T-Shirts & Screen Printing in ${site.city}, ${site.region}`,
    description: `Custom tees, hats, hoodies, and promo products printed in ${site.city}, ${site.region}. ${site.tagline}!`,
  },
  twitter: { card: "summary_large_image" },
};

export const viewport: Viewport = {
  themeColor: "#0a0a14",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" data-scroll-behavior="smooth" className="h-full antialiased">
      <body className="flex min-h-full flex-col">
        {/* LocalBusiness structured data (P60-1): rendered once, site-wide. */}
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdScript(localBusinessJsonLd()) }} />
        <a
          href="#main"
          className="bg-bg-2 text-neon-cyan focus:shadow-glow-cyan sr-only z-[100] rounded-md px-4 py-2 focus:not-sr-only focus:fixed focus:top-4 focus:left-4"
        >
          Skip to content
        </a>
        <Suspense fallback={null}>
          <SiteHeader />
        </Suspense>
        <main id="main" tabIndex={-1} className="flex flex-1 flex-col">
          {children}
        </main>
        <Suspense fallback={null}>
          <SiteFooter />
        </Suspense>
        {/* GA4 + consent banner (P60-2): nothing renders without NEXT_PUBLIC_GA_MEASUREMENT_ID.
            Suspense because both read the pathname (cacheComponents prerenders this layout). */}
        <Suspense fallback={null}>
          <Analytics />
        </Suspense>
        <Suspense fallback={null}>
          <ConsentBanner />
        </Suspense>
        <Toaster />
      </body>
    </html>
  );
}
