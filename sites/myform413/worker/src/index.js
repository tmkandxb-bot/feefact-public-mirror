// MyForm413 payment Worker: /api/checkout, /api/waffo-webhook, /api/order-status.
// Filling the form stays free and local; only the export (PDF download) is paid.
import { createCheckoutSession, verifyWebhookSignature } from './waffo.js';
import { CURRENCY, PRICES, tierFor, productIdFor, webhookProductId, toCents } from './pricing.js';

const enc = new TextEncoder();
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const TOKEN_RE = /^[A-Za-z0-9_-]{32,128}$/;
const ORDER_RE = /^mf413_[a-f0-9]{32}$/;
const APPLICANT_HASH_RE = /^[a-f0-9]{64}$/;
const CHECKOUT_HOLD_MS = 60_000;
const PENDING_AT = `mode = 'test' AND status = 'pending' AND email = ?1 AND currency = ?2
  AND amount_cents = ?3 AND product_id = ?4 AND ?5 BETWEEN created_at_ms AND expires_at_ms`;

function json(body, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' },
  });
}

async function sha256Hex(s) {
  const d = new Uint8Array(await crypto.subtle.digest('SHA-256', enc.encode(s)));
  return Array.from(d, b => b.toString(16).padStart(2, '0')).join('');
}

function newOrderId() {
  const b = crypto.getRandomValues(new Uint8Array(16));
  return 'mf413_' + Array.from(b, x => x.toString(16).padStart(2, '0')).join('');
}

function isTestConfigured(env) {
  return env.DB && env.WAFFO_ENVIRONMENT === 'test';
}

function configured(env) {
  return isTestConfigured(env) && env.WAFFO_STORE_SLUG && env.WAFFO_STORE_ID &&
    env.WAFFO_PRODUCT_ID_STANDARD && env.WAFFO_PRODUCT_ID_FIRST && env.SITE_ORIGIN;
}

async function hasPaidBefore(env, email) {
  const row = await env.DB.prepare(
    `SELECT 1 AS x FROM orders o LEFT JOIN webhook_events w ON w.waffo_order_id = o.waffo_order_id
      WHERE o.status IN ('paid', 'refunded') AND o.mode = 'test'
        AND (o.email = ?1 OR w.buyer_email_hash = ?2) LIMIT 1`
  ).bind(email, await sha256Hex(email)).first();
  return !!row;
}

const FUNNEL_SITE = 'myform413';
const FUNNEL_CLIENT_EVENTS = new Set(['visit', 'tool_use', 'checkout_click']);
const FUNNEL_UTM_KEYS = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term'];
const FUNNEL_META_KEYS = new Set(['tool', 'mode', 'plan', 'count', 'provider']);

function cleanFunnelStr(val, maxLen) {
  if (typeof val !== 'string') return null;
  const trimmed = val.trim();
  if (!trimmed) return null;
  return trimmed.slice(0, maxLen);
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
      const v = cleanFunnelStr(u.searchParams.get(k), 128);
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
    utm_source: cleanFunnelStr(raw.utm_source, 128),
    utm_medium: cleanFunnelStr(raw.utm_medium, 128),
    utm_campaign: cleanFunnelStr(raw.utm_campaign, 128),
    utm_content: cleanFunnelStr(raw.utm_content, 128),
    utm_term: cleanFunnelStr(raw.utm_term, 128),
    landing_page: cleanLandingPage(raw.landing_page),
  };
  return Object.values(src).some(v => v !== null) ? src : null;
}

function serializeAttributionSource(raw) {
  const src = sanitizeAttributionSource(raw);
  return src ? JSON.stringify(src) : null;
}

function parseAttributionSource(raw) {
  if (!raw || typeof raw !== 'string') return null;
  try { return sanitizeAttributionSource(JSON.parse(raw)); } catch { return null; }
}

function newEventId() {
  const bytes = new Uint8Array(12);
  crypto.getRandomValues(bytes);
  return 'ev_' + Array.from(bytes, b => b.toString(16).padStart(2, '0')).join('');
}

async function recordFunnelEvent(env, {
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
  if (!env.DB) return null;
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
    cleanFunnelStr(orderId, 128),
    Number.isFinite(amountCents) ? Math.trunc(amountCents) : null,
    cleanFunnelStr(currency, 16), metaJson, nowIso
  ).run();
  return id;
}

export async function handleEvent(request, env, deps = {}) {
  if (!env.DB) return json({ error: 'Events store is not configured.' }, 503);
  let input;
  try { input = await request.json(); } catch { return json({ error: 'Invalid JSON.' }, 400); }
  const event = String((input && input.event) || '').trim();
  if (!FUNNEL_CLIENT_EVENTS.has(event)) {
    return json({ error: 'Invalid event. Allowed: visit, tool_use, checkout_click.' }, 400);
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
  return json({ ok: true, id }, 202);
}

export async function handleCheckout(request, env, deps = {}) {
  if (!configured(env)) return json({ error: 'Checkout is not configured.' }, 503);
  let input;
  try { input = await request.json(); } catch { return json({ error: 'Invalid JSON.' }, 400); }
  const email = String((input && input.email) || '').trim().toLowerCase();
  const token = String((input && input.token) || '');
  const applicantHash = input && input.applicantHash;
  if (!EMAIL_RE.test(email) || email.length > 254) return json({ error: 'Enter a valid email address.' }, 400);
  if (!TOKEN_RE.test(token)) return json({ error: 'Invalid export token.' }, 400);
  if (typeof applicantHash !== 'string' || !APPLICANT_HASH_RE.test(applicantHash)) {
    return json({ error: 'Enter the applicant’s full name before checkout.' }, 400);
  }

  // The price tier is decided here, never by the browser.
  const tier = tierFor(await hasPaidBefore(env, email));
  const price = PRICES[tier];
  const orderId = newOrderId();
  const productId = productIdFor(env, tier);
  const clock = deps.now || Date.now;
  const tokenHash = await sha256Hex(token);
  const createdAt = clock();
  const holdUntil = createdAt + CHECKOUT_HOLD_MS;
  const sourceJson = serializeAttributionSource(input && input.source);
  const held = await env.DB.prepare(
    `INSERT INTO orders (id, applicant_hash, email, token_hash, tier, product_id, amount_cents, currency,
       mode, status, created_at_ms, expires_at_ms, source)
     SELECT ?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, 'test', 'creating', ?9, ?10, ?11
     WHERE NOT EXISTS (SELECT 1 FROM orders WHERE email = ?3 AND mode = 'test'
       AND status IN ('creating', 'pending') AND expires_at_ms >= ?9)`
  ).bind(orderId, applicantHash, email, tokenHash, tier, productId,
    price.cents, CURRENCY, createdAt, holdUntil, sourceJson).run();
  if (!held.meta.changes) return json({ error: 'There is already a checkout open for this email. Finish it or wait until it expires before starting another.' }, 409);

  let session;
  let expiresAt;
  try {
    session = await createCheckoutSession(env, {
      productId,
      currency: CURRENCY,
      buyerEmail: email,
      successUrl: `${env.SITE_ORIGIN.replace(/\/$/, '')}/?paid=${orderId}#start`,
      allowPromotionCodes: false,
    }, deps.fetch);
    expiresAt = Date.parse(session.expiresAt);
    if (!Number.isFinite(expiresAt) || expiresAt <= clock()) throw new Error('Waffo returned an invalid checkout expiry.');
  } catch (e) {
    await env.DB.prepare("DELETE FROM orders WHERE id = ?1 AND status = 'creating'").bind(orderId).run();
    console.error(e.message);
    return json({ error: 'Could not start checkout. Please try again.' }, 502);
  }

  const finalized = await env.DB.prepare(
    `UPDATE orders SET status = 'pending', waffo_session_id = ?2, expires_at_ms = ?3
     WHERE id = ?1 AND status = 'creating' AND expires_at_ms >= ?4`
  ).bind(orderId, session.sessionId, expiresAt, clock()).run();
  if (!finalized.meta.changes) return json({ error: 'Checkout took too long. Please try again.' }, 502);

  return json({ orderId, tier, amount: price.amount, currency: CURRENCY, checkoutUrl: session.checkoutUrl, expiresAt });
}

function documentedSessionId() {
  // Store Slug order.completed has no documented session ID linking it to create-session.
  return null;
}

async function matchOrder(db, sessionId, productId, email, currency, amount, paidAt) {
  if (sessionId) {
    const order = await db.prepare(
      "SELECT id, currency, amount_cents, product_id FROM orders WHERE waffo_session_id = ?1 AND mode = 'test'"
    ).bind(sessionId).first();
    if (!order) return { status: 'unmatched' };
    if (amount !== order.amount_cents || currency !== order.currency || productId !== order.product_id) {
      return { status: 'amount_or_product_mismatch' };
    }
    return { orderId: order.id, status: 'unmatched' };
  }
  if (!EMAIL_RE.test(email) || !productId || amount === null || currency !== CURRENCY || !Number.isFinite(paidAt)) {
    return { status: 'unmatched' };
  }
  const criteria = [email, currency, amount, productId, paidAt];
  const { count, order_id } = await db.prepare(
    `SELECT COUNT(*) AS count, MIN(id) AS order_id FROM orders WHERE ${PENDING_AT}`
  ).bind(...criteria).first();
  if (count !== 1) return { status: count > 1 ? 'ambiguous' : 'unmatched' };
  return { orderId: order_id, status: 'unmatched', criteria };
}

async function recordRefund(db, eventId, orderId) {
  const [inserted] = await db.batch([
    db.prepare(
      `INSERT INTO webhook_refunds (event_id, waffo_order_id) VALUES (?1, ?2) ON CONFLICT DO NOTHING`
    ).bind(eventId, orderId),
    db.prepare(
      `UPDATE orders SET status = 'refunded'
       WHERE mode = 'test' AND status = 'paid' AND waffo_order_id = ?2
         AND EXISTS (SELECT 1 FROM webhook_refunds WHERE event_id = ?1 AND waffo_order_id = ?2)`
    ).bind(eventId, orderId),
  ]);
  return json({ received: true, duplicate: inserted.meta.changes === 0 });
}

export async function handleWebhook(request, env, deps = {}) {
  if (!isTestConfigured(env) || !env.WAFFO_STORE_ID) return json({ error: 'Webhook is not configured for Test Mode.' }, 503);
  // Verify against the raw body, before any parsing.
  const raw = await request.text();
  const ok = await verifyWebhookSignature(
    raw, request.headers.get('X-Waffo-Signature'), env.WAFFO_WEBHOOK_PUBLIC_KEY, deps.now ? deps.now() : Date.now()
  );
  if (!ok) return json({ error: 'Invalid signature.' }, 401);

  let event;
  try { event = JSON.parse(raw); } catch { return json({ error: 'Invalid JSON.' }, 400); }
  if (!event || event.mode !== 'test') return json({ received: true, ignored: 'mode' });
  if (event.storeId !== env.WAFFO_STORE_ID) return json({ received: true, ignored: 'store' });
  const data = event.data || {};
  const isRefund = event.eventType === 'refund.succeeded' && data.refundStatus === 'succeeded';
  const isPayment = event.eventType === 'order.completed' && data.paymentStatus === 'succeeded';
  if (!isRefund && !isPayment) {
    return json({ received: true, ignored: 'type or status' });
  }
  if (typeof event.eventId !== 'string' || !event.eventId || typeof data.orderId !== 'string' || !data.orderId) {
    return json({ error: 'Missing Waffo event or order ID.' }, 400);
  }
  if (isRefund) return recordRefund(env.DB, event.eventId, data.orderId);

  const now = new Date().toISOString();
  const paidCents = toCents(data.listPrice && data.listPrice.subtotal);
  const currency = typeof data.currency === 'string' ? data.currency : null;
  const buyerEmail = typeof data.buyerEmail === 'string' ? data.buyerEmail.trim().toLowerCase() : '';
  const sessionId = (deps.documentedSessionId || documentedSessionId)(event);
  const paidAt = Date.parse(data.paymentTimestamp ?? event.timestamp);
  const match = await matchOrder(env.DB, sessionId, webhookProductId(env, data.productName), buyerEmail, currency, paidCents, paidAt);
  const insert = env.DB.prepare(
    `INSERT INTO webhook_events
       (event_id, mode, waffo_order_id, buyer_email_hash, currency, amount_cents, payment_status, event_at, received_at, processing_status)
     VALUES (?1, 'test', ?2, ?3, ?4, ?5, ?6, ?7, ?8,
       CASE WHEN EXISTS (SELECT 1 FROM orders WHERE id = ?9 AND waffo_order_id = ?2)
            THEN 'matched' ELSE ?10 END)
     ON CONFLICT DO NOTHING`
  ).bind(event.eventId, data.orderId, buyerEmail ? await sha256Hex(buyerEmail) : null, currency, paidCents,
    data.paymentStatus, typeof event.timestamp === 'string' ? event.timestamp : null, now,
    match.orderId || null, match.status);
  let inserted;
  let orderUpdated;
  if (match.orderId) {
    const eligibility = match.criteria
      ? `AND (SELECT COUNT(*) FROM orders WHERE ${PENDING_AT}) = 1` : '';
    [orderUpdated, inserted] = await env.DB.batch([env.DB.prepare(
      `UPDATE orders SET waffo_order_id = ?6, paid_at = ?7,
         status = CASE WHEN EXISTS (SELECT 1 FROM webhook_refunds WHERE waffo_order_id = ?6)
                       THEN 'refunded' ELSE 'paid' END
       WHERE id = ?8 AND status = 'pending'
       ${eligibility}
       AND NOT EXISTS (SELECT 1 FROM webhook_events WHERE event_id = ?9 OR waffo_order_id = ?6)
       AND NOT EXISTS (SELECT 1 FROM orders WHERE waffo_order_id = ?6)`
    ).bind(...(match.criteria || [null, null, null, null, null]), data.orderId, now, match.orderId, event.eventId), insert]);
    if (orderUpdated && orderUpdated.meta && orderUpdated.meta.changes > 0) {
      try {
        const paidRow = await env.DB.prepare(
          "SELECT status, tier, source FROM orders WHERE id = ?1 AND status = 'paid'"
        ).bind(match.orderId).first();
        if (paidRow) {
          await recordFunnelEvent(env, {
            site: FUNNEL_SITE,
            event: 'paid',
            source: parseAttributionSource(paidRow.source),
            orderId: match.orderId,
            amountCents: paidCents,
            currency,
            meta: { tier: paidRow.tier, waffo_order_id: data.orderId },
            nowIso: now,
          });
        }
      } catch {}
    }
  } else {
    inserted = await insert.run();
  }
  return json({ received: true, duplicate: inserted.meta.changes === 0 });
}

export async function handleOrderStatus(request, env) {
  if (!isTestConfigured(env)) return json({ error: 'Not configured.' }, 503);
  const url = new URL(request.url);
  const id = url.searchParams.get('order') || '';
  const token = (request.headers.get('Authorization') || '').replace(/^Bearer /, '');
  const applicantHash = url.searchParams.get('applicant') || '';
  if (!ORDER_RE.test(id) || !TOKEN_RE.test(token) || !APPLICANT_HASH_RE.test(applicantHash)) return json({ paid: false }, 400);
  const order = await env.DB.prepare("SELECT status, token_hash, tier FROM orders WHERE id = ?1 AND applicant_hash = ?2 AND mode = 'test'")
    .bind(id, applicantHash).first();
  if (!order || order.token_hash !== await sha256Hex(token)) return json({ paid: false }, 404);
  if (order.status === 'refunded') return json({ paid: false, refunded: true, tier: order.tier });
  return json({ paid: order.status === 'paid', tier: order.tier });
}

export async function handleRecovery(request, env) {
  if (!isTestConfigured(env)) return json({ error: 'Recovery is not configured.' }, 503);
  let input;
  try { input = await request.json(); } catch { return json({ error: 'Invalid JSON.' }, 400); }
  const email = String(input?.email || '').trim().toLowerCase();
  const { applicantHash, recoveryCode } = input || {};
  const notFound = () => json({ error: 'No paid download matches that email, applicant name, and recovery code.' }, 404);
  if (!EMAIL_RE.test(email) || email.length > 254 || typeof applicantHash !== 'string' ||
      !APPLICANT_HASH_RE.test(applicantHash) || typeof recoveryCode !== 'string' || !/^[a-f0-9]{64}$/.test(recoveryCode)) {
    return notFound();
  }
  const order = await env.DB.prepare(
    `SELECT id FROM orders WHERE email = ?1 AND applicant_hash = ?2 AND token_hash = ?3
       AND mode = 'test' AND status = 'paid' LIMIT 1`
  ).bind(email, applicantHash, await sha256Hex(recoveryCode)).first();
  return order ? json({ orderId: order.id }) : notFound();
}

export default {
  async fetch(request, env) {
    const { pathname } = new URL(request.url);
    try {
      if (pathname === '/api/event') {
        return request.method === 'POST' ? await handleEvent(request, env) : json({ error: 'Method not allowed.' }, 405);
      }
      if (pathname === '/api/checkout') {
        return request.method === 'POST' ? await handleCheckout(request, env) : json({ error: 'Method not allowed.' }, 405);
      }
      if (pathname === '/api/waffo-webhook') {
        return request.method === 'POST' ? await handleWebhook(request, env) : json({ error: 'Method not allowed.' }, 405);
      }
      if (pathname === '/api/order-status') {
        return request.method === 'GET' ? await handleOrderStatus(request, env) : json({ error: 'Method not allowed.' }, 405);
      }
      if (pathname === '/api/recover') {
        return request.method === 'POST' ? await handleRecovery(request, env) : json({ error: 'Method not allowed.' }, 405);
      }
      return json({ error: 'Not found.' }, 404);
    } catch (e) {
      console.error(e && e.stack || e);
      return json({ error: 'Server error.' }, 500);
    }
  },
};
