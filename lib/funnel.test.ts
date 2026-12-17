import { describe, expect, it, vi, beforeEach, afterEach } from "vitest";
import { getFirstTouchSource, trackFunnelEvent } from "./funnel";

describe("feefact client funnel helper", () => {
  const store = new Map<string, string>();
  const origWindow = globalThis.window;
  const origDocument = globalThis.document;
  const origLocalStorage = globalThis.localStorage;
  const origFetch = globalThis.fetch;

  beforeEach(() => {
    store.clear();
    Object.defineProperty(globalThis, "localStorage", {
      value: {
        getItem: (k: string) => (store.has(k) ? store.get(k)! : null),
        setItem: (k: string, v: string) => store.set(k, v),
      },
      configurable: true,
    });
    Object.defineProperty(globalThis, "window", {
      value: { location: { pathname: "/tiktok-shop-refund-fee", search: "?utm_source=reddit&utm_campaign=launch&email=secret@example.com&token=xyz" } },
      configurable: true,
    });
    Object.defineProperty(globalThis, "document", {
      value: { referrer: "https://reddit.com/r/tiktokshop?user=alice" },
      configurable: true,
    });
  });

  afterEach(() => {
    Object.defineProperty(globalThis, "window", { value: origWindow, configurable: true });
    Object.defineProperty(globalThis, "document", { value: origDocument, configurable: true });
    Object.defineProperty(globalThis, "localStorage", { value: origLocalStorage, configurable: true });
    globalThis.fetch = origFetch;
  });

  it("captures only referrer origin and whitelisted UTM params, stripping non-UTM query params", () => {
    const first = getFirstTouchSource();
    expect(first).toEqual({
      referrer: "https://reddit.com",
      utm_source: "reddit",
      utm_medium: null,
      utm_campaign: "launch",
      utm_content: null,
      utm_term: null,
      landing_page: "/tiktok-shop-refund-fee?utm_source=reddit&utm_campaign=launch",
    });

    // Subsequent page navigation preserves original first-touch attribution
    Object.defineProperty(globalThis, "window", {
      value: { location: { pathname: "/pricing", search: "" } },
      configurable: true,
    });
    Object.defineProperty(globalThis, "document", {
      value: { referrer: "https://feefact.com/tiktok-shop-refund-fee" },
      configurable: true,
    });
    expect(getFirstTouchSource()).toEqual(first);
  });

  it("handles emoji straddling the 128-unit cutoff without throwing URIError", () => {
    const longEmoji = "a".repeat(127) + "🚀";
    Object.defineProperty(globalThis, "window", {
      value: { location: { pathname: "/", search: `?utm_campaign=${encodeURIComponent(longEmoji)}` } },
      configurable: true,
    });
    const src = getFirstTouchSource();
    expect(src.utm_campaign).toBe(longEmoji);
    expect(src.landing_page).toContain("utm_campaign=");
  });

  it("posts unified funnel event payload with keepalive", () => {
    const mockFetch = vi.fn().mockResolvedValue(new Response(null, { status: 202 }));
    globalThis.fetch = mockFetch as unknown as typeof fetch;

    trackFunnelEvent("tool_use", { tool: "calculator" });
    expect(mockFetch).toHaveBeenCalledTimes(1);
    const [url, init] = mockFetch.mock.calls[0];
    expect(url).toBe("/api/event");
    expect(init.method).toBe("POST");
    expect(init.keepalive).toBe(true);
    const body = JSON.parse(init.body as string);
    expect(body.event).toBe("tool_use");
    expect(body.page_path).toBe("/tiktok-shop-refund-fee");
    expect(body.source.utm_source).toBe("reddit");
    expect(body.meta).toEqual({ tool: "calculator" });
  });
});
