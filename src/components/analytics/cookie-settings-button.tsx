"use client";

/**
 * Footer "Cookie settings" (P60-2): clears the stored choice so the banner asks again.
 * A <button>, not a link (it doesn't navigate). Rendered only when GA is configured —
 * GA_MEASUREMENT_ID is inlined at build time, so server and client agree (no hydration
 * mismatch) and with no ID nothing renders at all.
 */
import { GA_MEASUREMENT_ID, clearConsent } from "@/lib/analytics";

export function CookieSettingsButton() {
  if (!GA_MEASUREMENT_ID) return null;
  return (
    <button
      type="button"
      onClick={clearConsent}
      data-testid="cookie-settings"
      className="text-text-2 hover:text-neon-cyan focus-visible:ring-neon-cyan rounded px-1 py-0.5 text-[11px] underline-offset-4 transition-colors hover:underline focus-visible:ring-2 focus-visible:outline-none"
    >
      Cookie settings
    </button>
  );
}
