// FeeFact self-hosted funnel events Worker.
// Exposes POST /api/event -> D1 funnel_events following the unified 3-site spec in AGENTS.md.
// Does NOT modify FeeFact checkout or payment logic.

const FUNNEL_SITE = 'feefact';
const FUNNEL_CLIENT_EVENTS = new Set(['visit', 'tool_use', 'checkout_click']);
const FUNNEL_UTM_KEYS = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term'];
const FUNNEL_META_KEYS = new Set(['tool', 'mode', 'plan', 'count', 'provider']);

function cleanStr(val, maxLen) {
  if (typeof val !== 'string') return null;
  const trimmed = val.trim();
  return trimmed ? trimmed.slice(0, maxLen) : null;
}

function cleanReferrerOrigin(val) {
  if (typeof val !== 'string') return null;
  try {
    const u = new URL(val.trim());
    if (u.protocol === 'http:' || u.protocol === 'https:') return u.origin.slice(0, 256);
  } catch {}
  return null;
}

function cleanLandingPage(val) {
  if (typeof val !== 'string') return null;
  const trimmed = val.trim();
  if (!trimmed) return null;
  try {
    const u = new URL(trimmed, 'https://example.invalid');
    const kept = new URLSearchParams();
    for (const k of FUNNEL_UTM_KEYS) {
      const v = cleanStr(u.searchParams.get(k), 128);
      if (v) kept.set(k, v);
    }
    const qs = kept.toString();
    return (qs ? `${u.pathname}?${qs}` : u.pathname).slice(0, 512);
  } catch {
    return null;
  }
}

function cleanPagePath(val) {
  if (typeof val !== 'string') return null;
  const trimmed = val.trim();
  if (!trimmed) return null;
  try {
    return new URL(trimmed, 'https://example.invalid').pathname.slice(0, 512);
  } catch {
    return null;
  }
}

function sanitizeFunnelMeta(meta) {
  if (!meta || typeof meta !== 'object' || Array.isArray(meta)) return null;
  const out = {};
  let count = 0;
  for (const [k, v] of Object.entries(meta)) {
    if (!FUNNEL_META_KEYS.has(k) || count >= 5) continue;
    if (typeof v === 'string') {
      const s = v.trim().slice(0, 64);
      if (s) { out[k] = s; count++; }
    } else if (typeof v === 'number' && Number.isFinite(v)) {
      out[k] = v; count++;
    } else if (typeof v === 'boolean') {
      out[k] = v; count++;
    }
  }
  return count > 0 ? JSON.stringify(out) : null;
}

export function sanitizeAttributionSource(raw) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
  const src = {
    referrer: cleanReferrerOrigin(raw.referrer),
    utm_source: cleanStr(raw.utm_source, 128),
    utm_medium: cleanStr(raw.utm_medium, 128),
    utm_campaign: cleanStr(raw.utm_campaign, 128),
    utm_content: cleanStr(raw.utm_content, 128),
    utm_term: cleanStr(raw.utm_term, 128),
    landing_page: cleanLandingPage(raw.landing_page),
  };
  return Object.values(src).some(v => v !== null) ? src : null;
}

function newEventId() {
  const bytes = new Uint8Array(12);
  crypto.getRandomValues(bytes);
  return 'ev_' + Array.from(bytes, b => b.toString(16).padStart(2, '0')).join('');
}

function corsHeaders(request, env) {
  const origin = request.headers.get('Origin') || '';
  const allowed = env && env.SITE_ORIGIN ? env.SITE_ORIGIN : 'https://feefact.com';
  const headers = {
    'Access-Control-Allow-Methods': 'POST, GET, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type',
    'Vary': 'Origin',
  };
  if (origin === allowed) headers['Access-Control-Allow-Origin'] = origin;
  return headers;
}

function json(body, status = 200, request = null, env = null) {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
      ...(request ? corsHeaders(request, env) : {}),
    },
  });
}

export async function recordFunnelEvent(env, {
  site = FUNNEL_SITE,
  event,
  source = null,
  pagePath = null,
  orderId = null,
  amountCents = null,
  currency = null,
  meta = null,
  nowIso = new Date().toISOString(),
}) {
  if (!env || !env.DB) return null;
  const id = newEventId();
  const src = sanitizeAttributionSource(source) || {};
  const metaJson = sanitizeFunnelMeta(meta);
  await env.DB.prepare(
    `INSERT INTO funnel_events (
       id, site, event, referrer, utm_source, utm_medium, utm_campaign,
       utm_content, utm_term, landing_page, page_path, order_id,
       amount_cents, currency, meta_json, created_at
     ) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10, ?11, ?12, ?13, ?14, ?15, ?16)`
  ).bind(
    id, site, event,
    src.referrer || null, src.utm_source || null, src.utm_medium || null,
    src.utm_campaign || null, src.utm_content || null, src.utm_term || null,
    src.landing_page || null, cleanPagePath(pagePath),
    cleanStr(orderId, 128),
    Number.isFinite(amountCents) ? Math.trunc(amountCents) : null,
    cleanStr(currency, 16), metaJson, nowIso
  ).run();
  return id;
}

export async function recordPaidFunnelEvent(env, { orderId, source = null, amountCents = null, currency = 'USD', meta = null, nowIso = new Date().toISOString() }) {
  return recordFunnelEvent(env, {
    site: FUNNEL_SITE,
    event: 'paid',
    source,
    orderId,
    amountCents,
    currency,
    meta,
    nowIso,
  });
}

export async function handleEvent(request, env, deps = {}) {
  if (!env || !env.DB) return json({ error: 'Events store is not configured.' }, 503, request, env);
  let input;
  try { input = await request.json(); } catch { return json({ error: 'Invalid JSON.' }, 400, request, env); }
  const event = String((input && input.event) || '').trim();
  if (!FUNNEL_CLIENT_EVENTS.has(event)) {
    return json({ error: 'Invalid event. Allowed: visit, tool_use, checkout_click.' }, 400, request, env);
  }
  const nowIso = new Date(deps.now ? deps.now() : Date.now()).toISOString();
  const id = await recordFunnelEvent(env, {
    site: FUNNEL_SITE,
    event,
    source: input && input.source,
    pagePath: input && input.page_path,
    meta: input && input.meta,
    nowIso,
  });
  return json({ ok: true, id }, 202, request, env);
}

export default {
  async fetch(request, env) {
    if (request.method === 'OPTIONS') {
      return new Response(null, { status: 204, headers: corsHeaders(request, env) });
    }
    const { pathname } = new URL(request.url);
    if (pathname === '/api/health') {
      return request.method === 'GET' ? json({ ok: true, site: FUNNEL_SITE }, 200, request, env) : json({ error: 'Method not allowed.' }, 405, request, env);
    }
    if (pathname === '/api/event') {
      return request.method === 'POST' ? handleEvent(request, env) : json({ error: 'Method not allowed.' }, 405, request, env);
    }
    return json({ error: 'Not found.' }, 404, request, env);
  },
};
