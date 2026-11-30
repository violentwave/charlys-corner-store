"use client";

/**
 * Our own cookie banner (P60-2, decision 2026-11-29): no consent vendor. Shows only when
 * GA is configured, no choice is stored, and the route isn't excluded. Fixed to the
 * bottom, so it never pushes content (no layout shift, no CLS). Appears after hydration
 * via useSyncExternalStore (the repo's hydration-safe pattern, see current-year.tsx) —
 * no SSR flash, no hydration mismatch.
 *
 * Accessibility: role="region" + label, keyboard operable, NOT a modal (no focus trap),
 * Esc is not a choice. It appears with no animation (equally instant under
 * prefers-reduced-motion) and the `glass` utility falls back to a solid panel under
 * prefers-reduced-transparency.
 *
 * At 360px on builder step 3 the fixed mobile action bar sits at the bottom edge — when
 * it's present, the banner lifts above it so the bar's primary button stays reachable.
 */
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState, useSyncExternalStore, type CSSProperties } from "react";

import { Button } from "@/components/ui/button";
import { consentCopy } from "@/content/consent";
import { CONSENT_EVENT, GA_MEASUREMENT_ID, readConsent, writeConsent } from "@/lib/analytics";

const subscribeNever = () => () => {};
const getHydrated = () => true;
const getServerHydrated = () => false;
const getServerConsent = (): null => null;

const subscribeConsent = (onChange: () => void): (() => void) => {
  window.addEventListener(CONSENT_EVENT, onChange);
  return () => window.removeEventListener(CONSENT_EVENT, onChange);
};

export function ConsentBanner() {
  const pathname = usePathname();
  const excluded =
    pathname === "/pay" || pathname.startsWith("/pay/") || pathname === "/account" || pathname.startsWith("/account/");
  // After hydration: were we mounted (client) and has a choice been made/stored?
  const hydrated = useSyncExternalStore(subscribeNever, getHydrated, getServerHydrated);
  const choice = useSyncExternalStore(subscribeConsent, readConsent, getServerConsent);
  const visible = hydrated && choice === null && !excluded;
  /** Bottom offset when the builder's fixed mobile action bar is on screen. */
  const [lift, setLift] = useState(0);

  // Sit above the builder's fixed action bar (phone step 3) instead of covering its
  // primary button. The bar mounts/unmounts with the step, so watch the DOM. The first
  // check is queued (not synchronous) — setState in an effect body cascades renders.
  useEffect(() => {
    if (!visible) return;
    const check = () => {
      const el = document.querySelector("[data-mobile-action-bar]");
      setLift(el ? el.getBoundingClientRect().height + 8 : 0);
    };
    queueMicrotask(check);
    const observer = new MutationObserver(check);
    observer.observe(document.body, { childList: true, subtree: true });
    window.addEventListener("resize", check);
    return () => {
      observer.disconnect();
      window.removeEventListener("resize", check);
    };
  }, [visible]);

  if (!GA_MEASUREMENT_ID || !visible) return null;

  const choose = (pick: "granted" | "denied") => {
    // Stores the choice and fires the consent event; the snapshot above hides the banner.
    writeConsent(pick);
  };

  const style: CSSProperties = {
    bottom: `calc(env(safe-area-inset-bottom) + var(--consent-lift, 0px))`,
    ["--consent-lift" as string]: `${lift}px`,
  };

  return (
    <div
      role="region"
      aria-label={consentCopy.regionLabel}
      data-testid="consent-banner"
      className="glass border-border fixed inset-x-2 z-50 rounded-2xl p-4 sm:inset-x-auto sm:right-4 sm:bottom-4 sm:max-w-md"
      style={style}
    >
      <p className="font-heading text-text-1 text-sm tracking-wide uppercase">{consentCopy.heading}</p>
      <p className="text-text-2 mt-2 text-sm">{consentCopy.body}</p>
      {/* Same size and visual weight both ways: no dark pattern. */}
      <div className="mt-3 grid grid-cols-2 gap-2">
        <Button variant="secondary" size="md" onClick={() => choose("denied")} data-testid="consent-decline">
          {consentCopy.decline}
        </Button>
        <Button variant="secondary" size="md" onClick={() => choose("granted")} data-testid="consent-accept">
          {consentCopy.accept}
        </Button>
      </div>
      <Link
        href="/privacy"
        transitionTypes={["nav-forward"]}
        className="text-neon-cyan focus-visible:ring-neon-cyan mt-3 inline-block text-xs underline underline-offset-4 focus-visible:ring-2 focus-visible:outline-none"
      >
        {consentCopy.privacyLabel}
      </Link>
    </div>
  );
}
