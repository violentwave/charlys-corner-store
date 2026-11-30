/**
 * TODO(content): owner/lawyer review before launch (P60-2). Written from what the code
 * actually does (docs/02 data model, src/lib/retention.ts, decision 2026-11-29) — plain
 * facts, no legal claims (nothing "GDPR/CCPA compliant", no lawyer-drafted policy).
 */
import { site } from "@/lib/site";
import { MOCKUP_FILES_RETENTION_DAYS } from "@/lib/retention";

/** One block per paragraph list; the page renders them in order. */
export const privacySections: { title: string; paragraphs: string[] }[] = [
  {
    title: "What we collect",
    paragraphs: [
      "When you use our forms or make an account, we collect what you give us: your email address, your name if you share it, the artwork you upload, and the details of your mockup or order request (garment, colors, sizes, notes).",
      "We use that information for one thing: to make your mockups, quote and produce your order, and to email you about it. We don't sell your information.",
    ],
  },
  {
    title: "Your artwork and files",
    paragraphs: [
      `Uploaded artwork is kept untouched so we can print from it. Mockup files tied to an emailed design are automatically deleted after ${MOCKUP_FILES_RETENTION_DAYS} days; files for order requests are kept so we can reprint your order.`,
    ],
  },
  {
    title: "Analytics",
    paragraphs: [
      "If (and only if) you accept the cookie banner, we use Google Analytics to see which pages and builder steps help folks most. Until you accept, and if you decline, nothing is sent to Google. We don't run ads and we turn off Google's ad features.",
      "You can change your mind anytime with the Cookie settings link in the footer.",
    ],
  },
  {
    title: "Contact",
    paragraphs: [
      `Questions or a deletion request? Email ${site.email.toLowerCase()} and we'll take care of it. ${site.tagline}!`,
    ],
  },
];
