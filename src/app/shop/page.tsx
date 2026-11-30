import type { Metadata } from "next";

import { ComingSoon } from "@/components/neon/coming-soon";
import { PageTransition } from "@/components/layout/page-transition";

export const metadata: Metadata = { title: "Shop", robots: { index: false, follow: false } };

export default function ShopPage() {
  return (
    <PageTransition>
      <ComingSoon
        title="Shop"
        phase="Phase 5"
        description="Order tees, hats, polos, banners, business cards, and more online."
      />
    </PageTransition>
  );
}
