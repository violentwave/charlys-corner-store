import type { Metadata } from "next";

import { PageTransition } from "@/components/layout/page-transition";
import { PageHeader } from "@/components/sections/page-header";
import { Section } from "@/components/sections/section";
import { privacySections } from "@/content/privacy";
import { site } from "@/lib/site";

export const metadata: Metadata = {
  title: "Privacy",
  description: `What ${site.name} collects, how long we keep it, and how analytics works on this site.`,
  alternates: { canonical: "/privacy" },
  openGraph: {
    title: "Privacy",
    description: `What ${site.name} collects, how long we keep it, and how analytics works on this site.`,
  },
};

export default function PrivacyPage() {
  return (
    <PageTransition>
      <Section>
        <PageHeader
          eyebrow="Privacy"
          title="Privacy, the short version"
          description="Plain words, no fine print. Questions? Email us."
        />
        <div className="mt-8 flex max-w-2xl flex-col gap-8">
          {privacySections.map((section) => (
            <section key={section.title} className="flex flex-col gap-2">
              <h2 className="font-heading text-neon-cyan text-sm tracking-widest uppercase">{section.title}</h2>
              {section.paragraphs.map((paragraph) => (
                <p key={paragraph.slice(0, 32)} className="text-text-2 text-sm leading-relaxed">
                  {paragraph}
                </p>
              ))}
            </section>
          ))}
        </div>
      </Section>
    </PageTransition>
  );
}
