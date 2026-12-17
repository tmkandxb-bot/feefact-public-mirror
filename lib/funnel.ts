export type FunnelClientEvent = "visit" | "tool_use" | "checkout_click";

export interface AttributionSource {
  referrer: string | null;
  utm_source: string | null;
  utm_medium: string | null;
  utm_campaign: string | null;
  utm_content: string | null;
  utm_term: string | null;
  landing_page: string | null;
}

const STORAGE_KEY = "feefact.firstTouchSource";

function parseParam(search: string, key: string): string | null {
  if (!search) return null;
  const q = search.startsWith("?") ? search.slice(1) : search;
  for (const part of q.split("&")) {
    const eq = part.indexOf("=");
    const k = eq >= 0 ? part.slice(0, eq) : part;
    if (k === key) {
      try {
        const val = decodeURIComponent((eq >= 0 ? part.slice(eq + 1) : "").replace(/\+/g, " ")).trim();
        return val || null;
      } catch {
        return null;
      }
    }
  }
  return null;
}

const UTM_KEYS = ["utm_source", "utm_medium", "utm_campaign", "utm_content", "utm_term"] as const;

function referrerOrigin(raw: string): string | null {
  if (!raw) return null;
  try {
    const u = new URL(raw);
    if (u.protocol === "http:" || u.protocol === "https:") return u.origin.slice(0, 256);
  } catch {}
  return null;
}

function cleanLandingPage(pathname: string, search: string): string {
  const kept: string[] = [];
  for (const k of UTM_KEYS) {
    const v = parseParam(search, k);
    if (v) {
      try { kept.push(`${k}=${encodeURIComponent(Array.from(v).slice(0, 128).join(""))}`); } catch {}
    }
  }
  const p = (pathname || "/").split("?")[0].split("#")[0];
  return (kept.length ? `${p}?${kept.join("&")}` : p).slice(0, 512);
}

export function getFirstTouchSource(): AttributionSource {
  let existing: AttributionSource | null = null;
  try {
    if (typeof localStorage !== "undefined") {
      existing = JSON.parse(localStorage.getItem(STORAGE_KEY) || "null") as AttributionSource | null;
    }
  } catch {
    existing = null;
  }

  const loc = typeof window !== "undefined" && window.location ? window.location : null;
  const search = loc && typeof loc.search === "string" ? loc.search : "";
  const pathname = loc && typeof loc.pathname === "string" ? loc.pathname : "/";
  const current: AttributionSource = {
    referrer: typeof document !== "undefined" ? referrerOrigin(document.referrer || "") : null,
    utm_source: parseParam(search, "utm_source"),
    utm_medium: parseParam(search, "utm_medium"),
    utm_campaign: parseParam(search, "utm_campaign"),
    utm_content: parseParam(search, "utm_content"),
    utm_term: parseParam(search, "utm_term"),
    landing_page: cleanLandingPage(pathname, search),
  };

  if (!existing || typeof existing !== "object") {
    existing = current;
    try {
      if (typeof localStorage !== "undefined") localStorage.setItem(STORAGE_KEY, JSON.stringify(existing));
    } catch {}
  } else if (!existing.utm_source && current.utm_source) {
    existing.utm_source = current.utm_source;
    existing.utm_medium = existing.utm_medium || current.utm_medium;
    existing.utm_campaign = existing.utm_campaign || current.utm_campaign;
    existing.utm_content = existing.utm_content || current.utm_content;
    existing.utm_term = existing.utm_term || current.utm_term;
    try {
      if (typeof localStorage !== "undefined") localStorage.setItem(STORAGE_KEY, JSON.stringify(existing));
    } catch {}
  }
  return existing;
}

export function trackFunnelEvent(
  event: FunnelClientEvent,
  meta?: Record<string, unknown>,
  endpoint = process.env.NEXT_PUBLIC_EVENTS_ENDPOINT || "/api/event"
): void {
  if (typeof window === "undefined" || typeof fetch !== "function") return;
  try {
    const payload: Record<string, unknown> = {
      event,
      page_path: window.location ? window.location.pathname.slice(0, 512) : "/",
      source: getFirstTouchSource(),
    };
    if (meta && typeof meta === "object") payload.meta = meta;
    void fetch(endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
      keepalive: true,
    }).catch(() => {});
  } catch {}
}
