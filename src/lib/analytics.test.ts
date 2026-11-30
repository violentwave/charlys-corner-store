/**
 * Unit tests for the consent + track glue (P60-2). jsdom (vitest environment) provides
 * window + localStorage; every test resets both.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import {
  CONSENT_EVENT,
  CONSENT_KEY,
  CONSENT_MAX_AGE_MS,
  clearConsent,
  parseMeasurementId,
  readConsent,
  track,
  writeConsent,
} from "./analytics";

const iso = (daysAgo: number) => new Date(Date.now() - daysAgo * 24 * 60 * 60 * 1000).toISOString();

function store(value: unknown): void {
  window.localStorage.setItem(CONSENT_KEY, JSON.stringify(value));
}

beforeEach(() => {
  window.localStorage.clear();
  delete window.gtag;
  clearConsent(); // resets the module's in-memory session choice between tests
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe("parseMeasurementId", () => {
  it("accepts the documented G-XXXXXXXXXX format", () => {
    expect(parseMeasurementId("G-ABC1234567")).toBe("G-ABC1234567");
  });
  it("treats unset and empty as off", () => {
    expect(parseMeasurementId(undefined)).toBeNull();
    expect(parseMeasurementId("")).toBeNull();
  });
  it("treats malformed ids as unset (wrong prefix, wrong length, lowercase)", () => {
    for (const bad of ["UA-123456-1", "G-ABC123456789", "G-abc1234567", "G-", "G-123", "garbage"]) {
      expect(parseMeasurementId(bad), bad).toBeNull();
    }
  });
});

describe("readConsent / writeConsent", () => {
  it("returns null when nothing is stored", () => {
    expect(readConsent()).toBeNull();
  });

  it("round-trips a choice", () => {
    writeConsent("granted");
    expect(readConsent()).toBe("granted");
    writeConsent("denied");
    expect(readConsent()).toBe("denied");
  });

  it("treats corrupt values as not chosen", () => {
    for (const bad of [
      "not json",
      "null",
      "42",
      '"granted"',
      "{}",
      JSON.stringify({ v: 2, analytics: "granted", at: iso(0) }),
      JSON.stringify({ v: 1, analytics: "maybe", at: iso(0) }),
    ]) {
      window.localStorage.setItem(CONSENT_KEY, bad);
      expect(readConsent(), bad).toBeNull();
    }
  });

  it("treats a choice older than 365 days as not chosen (re-ask)", () => {
    store({ v: 1, analytics: "granted", at: iso(366) });
    expect(readConsent()).toBeNull();
  });

  it("honors a choice within the 12-month window", () => {
    store({ v: 1, analytics: "denied", at: iso(CONSENT_MAX_AGE_MS / 86_400_000 - 1) });
    expect(readConsent()).toBe("denied");
  });

  it("falls back to the session choice when storage throws", () => {
    vi.spyOn(window.localStorage, "setItem").mockImplementation(() => {
      throw new Error("blocked");
    });
    writeConsent("granted");
    expect(readConsent()).toBe("granted");
  });

  it("treats a throwing read as not chosen", () => {
    vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => {
      throw new Error("blocked");
    });
    expect(readConsent()).toBeNull();
  });
});

describe("clearConsent", () => {
  it("removes the stored choice and dispatches the event", () => {
    writeConsent("denied");
    const fired = vi.fn();
    window.addEventListener(CONSENT_EVENT, fired);
    clearConsent();
    window.removeEventListener(CONSENT_EVENT, fired);
    expect(fired).toHaveBeenCalledOnce();
    expect(readConsent()).toBeNull();
    expect(window.localStorage.getItem(CONSENT_KEY)).toBeNull();
  });
});

describe("track", () => {
  it("is a no-op without consent", () => {
    window.gtag = vi.fn();
    track("builder_start");
    track("garment_selected", { garment: "tee" });
    expect(window.gtag).not.toHaveBeenCalled();
  });

  it("is a no-op when consent is denied", () => {
    writeConsent("denied");
    window.gtag = vi.fn();
    track("gate_viewed");
    expect(window.gtag).not.toHaveBeenCalled();
  });

  it("is a no-op without gtag (GA4 not loaded yet)", () => {
    writeConsent("granted");
    expect(() => track("builder_start")).not.toThrow();
  });

  it("sends allowlisted params as scalars", () => {
    writeConsent("granted");
    window.gtag = vi.fn();
    track("artwork_uploaded", { view: "front" });
    expect(window.gtag).toHaveBeenCalledWith("event", "artwork_uploaded", { view: "front" });
  });

  it("drops unknown keys and non-scalar values (nothing personal ever sent)", () => {
    writeConsent("granted");
    window.gtag = vi.fn();
    track("builder_start", {
      email: "ruff@example.com",
      name: "Charly",
      notes: "free text",
      order_id: "abc",
      garment: "hoodie",
      items: 3,
      view: ["front", "back"],
    } as never);
    expect(window.gtag).toHaveBeenCalledWith("event", "builder_start", { garment: "hoodie", items: 3 });
  });
});
