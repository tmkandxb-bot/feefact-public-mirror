// MyForm413 payment Worker: /api/checkout, /api/waffo-webhook, /api/order-status.
// Filling the form stays free and local; only the export (PDF download) is paid.
import { createCheckoutSession, verifyWebhookSignature } from './waffo.js';
import { CURRENCY, PRICES, tierFor, productIdFor, webhookProductId, toCents } from './pricing.js';

const enc = new TextEncoder();
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const TOKEN_RE = /^[A-Za-z0-9_-]{32,128}$/;
const ORDER_RE = /^mf413_[a-f0-9]{32}$/;
const APPLICANT_HASH_RE = /^[a-f0-9]{64}$/;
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
      WHERE o.status = 'paid' AND o.mode = 'test' AND (o.email = ?1 OR w.buyer_email_hash = ?2) LIMIT 1`
  ).bind(email, await sha256Hex(email)).first();
  return !!row;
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
  const createdAt = deps.now ? deps.now() : Date.now();

  let session;
  try {
    session = await createCheckoutSession(env, {
      productId,
      currency: CURRENCY,
      buyerEmail: email,
      successUrl: `${env.SITE_ORIGIN.replace(/\/$/, '')}/?paid=${orderId}#start`,
      allowPromotionCodes: false,
    }, deps.fetch);
  } catch (e) {
    console.error(e.message);
    return json({ error: 'Could not start checkout. Please try again.' }, 502);
  }

  const expiresAt = Date.parse(session.expiresAt);
  if (!Number.isFinite(expiresAt) || expiresAt <= createdAt) {
    return json({ error: 'Waffo did not return a valid checkout expiry.' }, 502);
  }
  await env.DB.prepare(
    `INSERT INTO orders (id, applicant_hash, email, token_hash, tier, product_id, amount_cents, currency,
       mode, status, waffo_session_id, created_at_ms, expires_at_ms)
     VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, 'test', 'pending', ?9, ?10, ?11)`
  ).bind(orderId, applicantHash, email, await sha256Hex(token), tier, productId,
    price.cents, CURRENCY, session.sessionId, createdAt, expiresAt).run();

  return json({ orderId, tier, amount: price.amount, currency: CURRENCY, checkoutUrl: session.checkoutUrl });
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
  if (event.eventType !== 'order.completed' || data.paymentStatus !== 'succeeded') {
    return json({ received: true, ignored: 'type or status' });
  }
  if (typeof event.eventId !== 'string' || !event.eventId || typeof data.orderId !== 'string' || !data.orderId) {
    return json({ error: 'Missing Waffo event or order ID.' }, 400);
  }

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
  if (match.orderId) {
    const eligibility = match.criteria
      ? `AND (SELECT COUNT(*) FROM orders WHERE ${PENDING_AT}) = 1` : '';
    [, inserted] = await env.DB.batch([env.DB.prepare(
      `UPDATE orders SET waffo_order_id = ?6, status = 'paid', paid_at = ?7
       WHERE id = ?8 AND status = 'pending'
       ${eligibility}
       AND NOT EXISTS (SELECT 1 FROM webhook_events WHERE event_id = ?9 OR waffo_order_id = ?6)
       AND NOT EXISTS (SELECT 1 FROM orders WHERE waffo_order_id = ?6)`
    ).bind(...(match.criteria || [null, null, null, null, null]), data.orderId, now, match.orderId, event.eventId), insert]);
  } else {
    inserted = await insert.run();
  }
  return json({ received: true, duplicate: inserted.meta.changes === 0 });
}

export async function handleOrderStatus(request, env) {
  if (!isTestConfigured(env)) return json({ error: 'Not configured.' }, 503);
  const url = new URL(request.url);
  const id = url.searchParams.get('order') || '';
  const token = url.searchParams.get('token') || '';
  const applicantHash = url.searchParams.get('applicant') || '';
  if (!ORDER_RE.test(id) || !TOKEN_RE.test(token) || !APPLICANT_HASH_RE.test(applicantHash)) return json({ paid: false }, 400);
  const order = await env.DB.prepare("SELECT status, token_hash, tier FROM orders WHERE id = ?1 AND applicant_hash = ?2 AND mode = 'test'")
    .bind(id, applicantHash).first();
  if (!order || order.token_hash !== await sha256Hex(token)) return json({ paid: false }, 404);
  return json({ paid: order.status === 'paid', tier: order.tier });
}

export default {
  async fetch(request, env) {
    const { pathname } = new URL(request.url);
    try {
      if (pathname === '/api/checkout') {
        return request.method === 'POST' ? await handleCheckout(request, env) : json({ error: 'Method not allowed.' }, 405);
      }
      if (pathname === '/api/waffo-webhook') {
        return request.method === 'POST' ? await handleWebhook(request, env) : json({ error: 'Method not allowed.' }, 405);
      }
      if (pathname === '/api/order-status') {
        return request.method === 'GET' ? await handleOrderStatus(request, env) : json({ error: 'Method not allowed.' }, 405);
      }
      return json({ error: 'Not found.' }, 404);
    } catch (e) {
      console.error(e && e.stack || e);
      return json({ error: 'Server error.' }, 500);
    }
  },
};
