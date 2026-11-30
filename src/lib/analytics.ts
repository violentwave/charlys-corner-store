/**
 * GA4 + Consent Mode v2 glue (P60-2, decision 2026-11-29 in docs/02). No consent vendor:
 * our own banner (src/components/analytics/consent-banner.tsx) stores the choice here,
 * and GA4 loads only after Accept.
 *
 * Client-safe: this module may run in the browser and on the server (the components are
 * client components, but Next SSR-imports them). Everything reads `window` defensively.
 *
 * Privacy rules (docs/04 "Analytics events"): funnel events only, and only a tiny
 * allowlist of params — never email, name, notes, file names, order ids or free text.
 */
import { z } from "zod";

/** The measurement ID the owner sets in his Google account (Brief Q18). Empty = analytics off. */
const MEASUREMENT_ID_SCHEMA = z
  .string()
  .trim()
  .regex(/^G-[A-Z0-9]{10}$/, "GA4 measurement IDs look like G-XXXXXXXXXX");

/** Exported for unit tests; GA_MEASUREMENT_ID below is the resolved value. */
export function parseMeasurementId(raw: string | undefined): string | null {
  if (!raw) return null;
  const parsed = MEASUREMENT_ID_SCHEMA.safeParse(raw);
  if (!parsed.success) {
    // Warn on the server only (the value is inlined into the client bundle, where a
    // console.warn would run on every visitor's machine).
    if (typeof window === "undefined") {
      console.warn("[analytics] Ignoring NEXT_PUBLIC_GA_MEASUREMENT_ID: expected G-XXXXXXXXXX, got something else.");
    }
    return null;
  }
  return parsed.data;
}

/** Null ⇒ no banner, no scripts, no footer link: analytics is off entirely. */
export const GA_MEASUREMENT_ID = parseMeasurementId(process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID);

/** localStorage key for the stored choice: { v: 1, analytics: "granted" | "denied", at: ISO }. */
export const CONSENT_KEY = "ccs-consent-v1";
/** Fired on `window` after every consent change, so the banner, footer link and GA wiring stay in sync. */
export const CONSENT_EVENT = "ccs:consent";
/** Re-ask after 12 months (decision: the choice is remembered but not forever). */
export const CONSENT_MAX_AGE_MS = 365 * 24 * 60 * 60 * 1000;

export type ConsentChoice = "granted" | "denied";

export interface StoredConsent {
  v: 1;
  analytics: ConsentChoice;
  at: string;
}

/**
 * The stored choice, or null when it's missing, corrupt, or older than a year ("not chosen
 * yet"). Every read is wrapped: storage can throw (private mode, blocked cookies).
 */
export function readConsent(): ConsentChoice | null {
  // The in-memory choice from writeConsent covers this visit when storage is unavailable.
  if (sessionChoice) return sessionChoice;
  try {
    const raw = window.localStorage.getItem(CONSENT_KEY);
    if (!raw) return null;
    const parsed: unknown = JSON.parse(raw);
    if (typeof parsed !== "object" || parsed === null) return null;
    const { v, analytics, at } = parsed as Record<string, unknown>;
    if (v !== 1 || (analytics !== "granted" && analytics !== "denied")) return null;
    const atMs = typeof at === "string" ? Date.parse(at) : NaN;
    if (Number.isNaN(atMs) || Date.now() - atMs > CONSENT_MAX_AGE_MS) return null;
    return analytics;
  } catch {
    return null;
  }
}

/** The in-memory choice, set by writeConsent before storage (which can throw). */
let sessionChoice: ConsentChoice | null = null;

export function writeConsent(choice: ConsentChoice): void {
  sessionChoice = choice;
  try {
    const value: StoredConsent = { v: 1, analytics: choice, at: new Date().toISOString() };
    window.localStorage.setItem(CONSENT_KEY, JSON.stringify(value));
  } catch {
    // Storage can throw; the sessionChoice above still covers this visit.
  }
  window.dispatchEvent(new Event(CONSENT_EVENT));
}

/** "Cookie settings": clears the stored choice so the banner asks again (footer button). */
export function clearConsent(): void {
  sessionChoice = null;
  try {
    window.localStorage.removeItem(CONSENT_KEY);
  } catch {
    // Ignore: nothing stored anyway.
  }
  window.dispatchEvent(new Event(CONSENT_EVENT));
}

/**
 * The GA4 dataLayer/gtag shim (the inline script defines the same thing; this is the
 * typed accessor for the rest of the app).
 */
declare global {
  interface Window {
    dataLayer?: unknown[];
    gtag?: (...args: unknown[]) => void;
  }
}

/** Funnel events, exactly the list in docs/04 "Analytics events" + the cart pair (P60-2). */
export type AnalyticsEvent =
  | "builder_start"
  | "garment_selected"
  | "artwork_uploaded"
  | "gate_viewed"
  | "gate_submitted"
  | "quote_requested"
  | "mockup_downloaded"
  | "add_to_cart"
  | "cart_submitted";

/** The only param names track() accepts; garment/view/method/step are ids, items is a count. */
export type AnalyticsParamName = "garment" | "view" | "method" | "step" | "items";
const PARAM_KEYS: ReadonlySet<string> = new Set<string>(["garment", "view", "method", "step", "items"]);

export type AnalyticsParams = Partial<Record<AnalyticsParamName, string | number>>;

/**
 * Sends a funnel event to GA4. No-op unless consent is granted AND gtag exists (the script
 * loads only after Accept). Unknown keys and non-scalar values are dropped, so a stray
 * email/notes object can never reach Google (unit-tested).
 */
export function track(event: AnalyticsEvent, params: AnalyticsParams = {}): void {
  if (readConsent() !== "granted") return;
  const gtag = typeof window !== "undefined" ? window.gtag : undefined;
  if (typeof gtag !== "function") return;
  const clean: Record<string, string | number> = {};
  for (const [key, value] of Object.entries(params)) {
    if (!PARAM_KEYS.has(key)) continue; // not in the allowlist — never sent
    if (typeof value !== "string" && typeof value !== "number") continue; // scalars only
    clean[key] = value;
  }
  gtag("event", event, clean);
}
