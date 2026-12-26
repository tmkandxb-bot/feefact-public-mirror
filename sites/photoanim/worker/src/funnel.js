// Standalone async funnel event handler for photoanim (outside checkout & payment flows).
// Accepts only browser-originated events: visit, tool_use, checkout_click.
// Never touches orders, checkout, webhooks, or pricing.

const ALLOWED_EVENTS = new Set(['visit', 'tool_use', 'checkout_click']);
const ALLOWED_META_KEYS = new Set(['tool', 'mode', 'plan', 'count', 'provider']);
const ALLOWED_UTM_KEYS = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term'];

// Origin allowlist + simple per-IP rate limit for /api/event (pre-merge P2 fix).
// Browsers always send Origin on same-origin POSTs (fetch/sendBeacon), so a
// missing or foreign Origin is rejected. The in-memory limiter is per-isolate
// best-effort abuse damping for analytics only; it never blocks checkout.
const EVENT_SITE_ORIGINS = new Set(['https://photoanim.net', 'https://www.photoanim.net']);
const EVENT_PREVIEW_ORIGIN_RE = /^https:\/\/(?:[a-z0-9-]+\.)?photoanim(?:-[a-z0-9-]+)?\.pages\.dev$/i;
const EVENT_RATE_LIMIT = 60; // events per IP per minute
const EVENT_RATE_WINDOW_MS = 60 * 1000;
const eventRateBuckets = new Map();

function isAllowedEventOrigin(request, env) {
  const origin = request.headers.get('Origin') || '';
  if (!origin) return false;
  const configured = String((env && env.SITE_ORIGIN) || '').replace(/\/$/, '');
  if (configured && origin === configured) return true;
  if (EVENT_SITE_ORIGINS.has(origin)) return true;
  return EVENT_PREVIEW_ORIGIN_RE.test(origin);
}

function isEventRateLimited(request, nowMs = Date.now()) {
  const ip = request.headers.get('CF-Connecting-IP') ||
    (request.headers.get('X-Forwarded-For') || '').split(',')[0].trim() || 'unknown';
  if (eventRateBuckets.size > 5000) {
    for (const [key, bucket] of eventRateBuckets) {
      if (nowMs - bucket.windowStart >= EVENT_RATE_WINDOW_MS) eventRateBuckets.delete(key);
    }
  }
  let bucket = eventRateBuckets.get(ip);
  if (!bucket || nowMs - bucket.windowStart >= EVENT_RATE_WINDOW_MS) {
    bucket = { windowStart: nowMs, count: 0 };
    eventRateBuckets.set(ip, bucket);
  }
  bucket.count += 1;
  return bucket.count > EVENT_RATE_LIMIT;
}

function sliceCodePoints(value, maxLen) {
  if (typeof value !== 'string') return null;
  const trimmed = value.trim();
  if (!trimmed) return null;
  return Array.from(trimmed).slice(0, maxLen).join('');
}

function sanitizeReferrer(raw) {
  if (typeof raw !== 'string' || !raw.trim()) return null;
  try {
    const u = new URL(raw.trim());
    if (u.protocol === 'http:' || u.protocol === 'https:') {
      return sliceCodePoints(u.origin, 256);
    }
  } catch {}
  return null;
}

function sanitizePagePath(raw) {
  if (typeof raw !== 'string' || !raw.trim()) return '/';
  const clean = raw.trim().split('?')[0].split('#')[0];
  if (!clean.startsWith('/')) return '/';
  return sliceCodePoints(clean, 512) || '/';
}

function sanitizeLandingPage(raw) {
  if (typeof raw !== 'string' || !raw.trim()) return null;
  try {
    const u = new URL(raw.trim(), 'https://placeholder.local');
    const path = u.pathname || '/';
    const kept = [];
    for (const k of ALLOWED_UTM_KEYS) {
      const v = sliceCodePoints(u.searchParams.get(k), 128);
      if (v) kept.push(`${k}=${encodeURIComponent(v)}`);
    }
    const out = kept.length ? `${path}?${kept.join('&')}` : path;
    return sliceCodePoints(out, 512);
  } catch {
    return sanitizePagePath(raw);
  }
}

function sanitizeSource(raw) {
  const s = raw && typeof raw === 'object' ? raw : {};
  return {
    referrer: sanitizeReferrer(s.referrer),
    utm_source: sliceCodePoints(s.utm_source, 128),
    utm_medium: sliceCodePoints(s.utm_medium, 128),
    utm_campaign: sliceCodePoints(s.utm_campaign, 128),
    utm_content: sliceCodePoints(s.utm_content, 128),
    utm_term: sliceCodePoints(s.utm_term, 128),
    landing_page: sanitizeLandingPage(s.landing_page),
  };
}

function sanitizeMeta(raw) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
  const out = {};
  let count = 0;
  for (const [k, v] of Object.entries(raw)) {
    if (!ALLOWED_META_KEYS.has(k)) continue;
    if (count >= 5) break;
    if (typeof v === 'string') {
      const s = sliceCodePoints(v, 64);
      if (s !== null) { out[k] = s; count++; }
    } else if (typeof v === 'number' && Number.isFinite(v)) {
      out[k] = v; count++;
    } else if (typeof v === 'boolean') {
      out[k] = v; count++;
    }
  }
  return count > 0 ? JSON.stringify(out) : null;
}

function newEventId() {
  const b = new Uint8Array(12);
  crypto.getRandomValues(b);
  return 'ev_' + Array.from(b, (x) => x.toString(16).padStart(2, '0')).join('');
}

async function persistEvent(env, row) {
  if (!env || !env.DB) return;
  try {
    await env.DB.prepare(
      `INSERT INTO funnel_events (
        id, site, event, page_path, referrer,
        utm_source, utm_medium, utm_campaign, utm_content, utm_term,
        landing_page, meta_json, created_at
      ) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10, ?11, ?12, ?13)`
    ).bind(
      row.id,
      row.site,
      row.event,
      row.page_path,
      row.referrer,
      row.utm_source,
      row.utm_medium,
      row.utm_campaign,
      row.utm_content,
      row.utm_term,
      row.landing_page,
      row.meta_json,
      row.created_at
    ).run();
  } catch (err) {
    console.error('[funnel] D1 insert failed:', err && err.message || err);
  }
}

export async function handleEvent(request, env, { json, ctx } = {}) {
  const reply = (data, status) => json(data, status, request, env);
  if (!isAllowedEventOrigin(request, env)) {
    return reply({ error: 'Origin not allowed.' }, 403);
  }
  if (isEventRateLimited(request)) {
    return reply({ error: 'Too many events. Try again later.' }, 429);
  }
  let body;
  try {
    body = await request.json();
  } catch {
    return reply({ error: 'Invalid JSON.' }, 400);
  }
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return reply({ error: 'Invalid event payload.' }, 400);
  }
  const event = typeof body.event === 'string' ? body.event.trim() : '';
  if (!ALLOWED_EVENTS.has(event)) {
    return reply({ error: 'Unsupported event.' }, 400);
  }

  const src = sanitizeSource(body.source);
  const row = {
    id: newEventId(),
    site: 'photoanim',
    event,
    page_path: sanitizePagePath(body.page_path),
    referrer: src.referrer,
    utm_source: src.utm_source,
    utm_medium: src.utm_medium,
    utm_campaign: src.utm_campaign,
    utm_content: src.utm_content,
    utm_term: src.utm_term,
    landing_page: src.landing_page,
    meta_json: sanitizeMeta(body.meta),
    created_at: new Date().toISOString(),
  };

  if (ctx && typeof ctx.waitUntil === 'function') {
    ctx.waitUntil(persistEvent(env, row));
  } else {
    await persistEvent(env, row);
  }

  return reply({ ok: true, id: row.id }, 202);
}
