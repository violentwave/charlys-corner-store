"use client";

/**
 * GA4 behind our own cookie banner, Consent Mode v2 (P60-2, decision 2026-11-29).
 *
 * Order of operations:
 *  1. The inline `beforeInteractive` script (below) defines the dataLayer/gtag shim and
 *     sets every consent signal to DENIED before anything else runs. If a stored choice is
 *     "granted" (and inside its 12-month window) it immediately updates analytics_storage
 *     to granted, so a returning visitor is measured from the first hit.
 *  2. `gtag.js` itself mounts only after consent is granted (Decision Log: "GA4 loads only
 *     after Accept") — until then no request ever leaves for Google. The `js`/`config`
 *     commands ride the same dataLayer queue, so ordering with the consent update is safe.
 *  3. A decline (including Accept → decline via the footer link) updates consent to denied
 *     and deletes the _ga* cookies. The already-loaded script stays until the next page
 *     load, which is fine: consent is denied, so GA4 drops all hits (no cookies are set).
 *
 * SPA page views: we send no manual page_view — GA4's enhanced measurement tracks history
 * changes (Next.js client navigations) by itself. Sending our own would double-count.
 *
 * /pay/* and /account/* stay unmeasured (strict CSP pages; no tracking there). The tiny
 * inline shim still renders there on first load — the pathname isn't known until after
 * hydration, and the shim makes no network request and sets no cookie — but gtag.js and
 * the banner never do. Leave the CSP in next.config.ts unchanged: it doesn't need Google
 * hosts because GA never loads on those routes.
 *
 * The consent choice is read through useSyncExternalStore (the repo's hydration-safe
 * pattern, see current-year.tsx): the server snapshot is "unchosen", the real value
 * fills in after hydration, and CONSENT_EVENT re-renders on every change.
 */
import Script from "next/script";
import { usePathname } from "next/navigation";
import { useEffect, useSyncExternalStore } from "react";

import { CONSENT_EVENT, CONSENT_KEY, CONSENT_MAX_AGE_MS, GA_MEASUREMENT_ID, readConsent } from "@/lib/analytics";

/** The shim the inline script writes to <head> before hydration. Must match src/lib/analytics.ts. */
const consentDefaults = `
window.dataLayer = window.dataLayer || [];
function gtag(){dataLayer.push(arguments);}
window.gtag = gtag;
gtag('consent', 'default', {
  'ad_storage': 'denied',
  'ad_user_data': 'denied',
  'ad_personalization': 'denied',
  'analytics_storage': 'denied',
  'wait_for_update': 500
});
(function () {
  try {
    var raw = window.localStorage.getItem('${CONSENT_KEY}');
    if (!raw) return;
    var stored = JSON.parse(raw);
    if (!stored || stored.v !== 1 || stored.analytics !== 'granted') return;
    var age = Date.now() - Date.parse(stored.at);
    if (Number.isNaN(age) || age > ${CONSENT_MAX_AGE_MS}) return;
    gtag('consent', 'update', { 'analytics_storage': 'granted' });
  } catch (e) {
    /* broken storage = not chosen yet */
  }
})();
`;

const subscribeConsent = (onChange: () => void): (() => void) => {
  window.addEventListener(CONSENT_EVENT, onChange);
  return () => window.removeEventListener(CONSENT_EVENT, onChange);
};
const getConsent = () => readConsent();
const getServerConsent = (): null => null;

/** Removes every _ga* (and friends) cookie for the current domain, both host and dot-host. */
function deleteGaCookies(): void {
  const host = window.location.hostname;
  const names = document.cookie
    .split(";")
    .map((part) => part.split("=")[0]?.trim() ?? "")
    .filter((name) => name.startsWith("_ga") || name === "_gid" || name === "_gat");
  const expired = "expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/";
  for (const name of names) {
    for (const domain of [undefined, host, `.${host}`]) {
      document.cookie = `${name}=; ${expired}${domain ? `; domain=${domain}` : ""}`;
    }
  }
}

export function Analytics() {
  const pathname = usePathname();
  // /pay/* and /account/*: payment and member pages keep their strict CSP, we don't track there.
  const excluded =
    pathname === "/pay" || pathname.startsWith("/pay/") || pathname === "/account" || pathname.startsWith("/account/");
  const choice = useSyncExternalStore(subscribeConsent, getConsent, getServerConsent);
  const granted = choice === "granted";

  // Announce the choice to Consent Mode. Runs only when the choice changes (never on
  // plain re-renders). Order matters: the update precedes js/config in the dataLayer.
  useEffect(() => {
    if (granted && !excluded) {
      window.gtag?.("consent", "update", { analytics_storage: "granted" });
      window.gtag?.("js", new Date());
      window.gtag?.("config", GA_MEASUREMENT_ID, {
        anonymize_ip: true,
        allow_google_signals: false,
        allow_ad_personalization_signals: false,
      });
    } else if (choice === "denied") {
      // A decline (including after Accept): deny analytics and wipe the cookies GA4 may
      // have set. Idempotent on every load; the loaded script stays until the next page
      // load, which is fine because consent is denied (GA drops all hits).
      window.gtag?.("consent", "update", { analytics_storage: "denied" });
      deleteGaCookies();
    }
  }, [choice, granted, excluded]);

  if (!GA_MEASUREMENT_ID) return null;

  return (
    <>
      {/* Consent defaults, before anything else (docs: cookie consent managers use
          beforeInteractive — allowed in the App Router root layout, which is where this
          component renders; the rule still assumes the Pages Router). */}
      {/* eslint-disable-next-line @next/next/no-before-interactive-script-outside-document */}
      <Script
        id="ga-consent-defaults"
        strategy="beforeInteractive"
        dangerouslySetInnerHTML={{ __html: consentDefaults }}
      />
      {granted && !excluded ? (
        /* Loads only after Accept (Decision Log). Enhanced measurement sends the page
           views itself; the js/config commands come from the effect above. */
        <Script
          id="ga-gtag"
          strategy="afterInteractive"
          src={`https://www.googletagmanager.com/gtag/js?id=${GA_MEASUREMENT_ID}`}
        />
      ) : null}
    </>
  );
}
