// MyForm413 payment Worker: /api/checkout, /api/waffo-webhook, /api/order-status.
// Filling the form stays free and local; only the export (PDF download) is paid.
import { createCheckoutSession, verifyWebhookSignature } from './waffo.js';
import { CURRENCY, PRICES, tierFor, productIdFor, toCents } from './pricing.js';

const enc = new TextEncoder();
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const TOKEN_RE = /^[A-Za-z0-9_-]{32,128}$/;
const ORDER_RE = /^mf413_[a-f0-9]{32}$/;
const FORM_RE = /^[a-f0-9]{32}$/;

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
  return isTestConfigured(env) && env.WAFFO_STORE_SLUG &&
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
  const formId = String((input && input.formId) || '');
  if (!EMAIL_RE.test(email) || email.length > 254) return json({ error: 'Enter a valid email address.' }, 400);
  if (!TOKEN_RE.test(token)) return json({ error: 'Invalid export token.' }, 400);
  if (!FORM_RE.test(formId)) return json({ error: 'Invalid form ID.' }, 400);

  // The price tier is decided here, never by the browser.
  const tier = tierFor(await hasPaidBefore(env, email));
  const price = PRICES[tier];
  const orderId = newOrderId();
  const now = new Date().toISOString();

  let session;
  try {
    session = await createCheckoutSession(env, {
      productId: productIdFor(env, tier),
      currency: CURRENCY,
      buyerEmail: email,
      successUrl: `${env.SITE_ORIGIN.replace(/\/$/, '')}/?paid=${orderId}#start`,
      allowPromotionCodes: false,
    }, deps.fetch);
  } catch (e) {
    console.error(e.message);
    return json({ error: 'Could not start checkout. Please try again.' }, 502);
  }

  await env.DB.prepare(
    `INSERT INTO orders (id, form_id, email, token_hash, tier, amount_cents, currency, mode, status, waffo_session_id, created_at)
     VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, 'test', 'pending', ?8, ?9)`
  ).bind(orderId, formId, email, await sha256Hex(token), tier, price.cents, CURRENCY, session.sessionId, now).run();

  return json({ orderId, tier, amount: price.amount, currency: CURRENCY, checkoutUrl: session.checkoutUrl });
}

function documentedSessionId() {
  // Store Slug order.completed has no documented session ID linking it to create-session.
  return null;
}

export async function handleWebhook(request, env, deps = {}) {
  if (!isTestConfigured(env)) return json({ error: 'Webhook is not configured for Test Mode.' }, 503);
  // Verify against the raw body, before any parsing.
  const raw = await request.text();
  const ok = await verifyWebhookSignature(
    raw, request.headers.get('X-Waffo-Signature'), env.WAFFO_WEBHOOK_PUBLIC_KEY, deps.now ? deps.now() : Date.now()
  );
  if (!ok) return json({ error: 'Invalid signature.' }, 401);

  let event;
  try { event = JSON.parse(raw); } catch { return json({ error: 'Invalid JSON.' }, 400); }
  if (!event || event.mode !== 'test') return json({ received: true, ignored: 'mode' });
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
  const order = sessionId ? await env.DB.prepare(
    "SELECT id, currency, amount_cents FROM orders WHERE waffo_session_id = ?1 AND mode = 'test'"
  ).bind(sessionId).first() : null;
  const matchesQuote = order && paidCents === order.amount_cents && currency === order.currency;
  const processingStatus = order ? 'amount_mismatch' : 'unmatched';
  const insert = env.DB.prepare(
    `INSERT INTO webhook_events
       (event_id, mode, waffo_order_id, buyer_email_hash, currency, amount_cents, payment_status, event_at, received_at, processing_status)
     VALUES (?1, 'test', ?2, ?3, ?4, ?5, ?6, ?7, ?8,
       CASE WHEN EXISTS (SELECT 1 FROM orders WHERE id = ?9 AND waffo_order_id = ?2)
            THEN 'matched' ELSE ?10 END)
     ON CONFLICT DO NOTHING`
  ).bind(event.eventId, data.orderId, buyerEmail ? await sha256Hex(buyerEmail) : null, currency, paidCents,
    data.paymentStatus, typeof event.timestamp === 'string' ? event.timestamp : null, now,
    matchesQuote ? order.id : null, matchesQuote ? 'unmatched' : processingStatus);
  let inserted;
  if (matchesQuote) {
    [, inserted] = await env.DB.batch([env.DB.prepare(
      `UPDATE orders SET waffo_order_id = ?1, status = 'paid', paid_at = ?2
       WHERE id = ?3 AND status = 'pending'
       AND NOT EXISTS (SELECT 1 FROM webhook_events WHERE event_id = ?4 OR waffo_order_id = ?1)
       AND NOT EXISTS (SELECT 1 FROM orders WHERE waffo_order_id = ?1)`
    ).bind(data.orderId, now, order.id, event.eventId), insert]);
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
  const formId = url.searchParams.get('form') || '';
  if (!ORDER_RE.test(id) || !TOKEN_RE.test(token) || !FORM_RE.test(formId)) return json({ paid: false }, 400);
  const order = await env.DB.prepare("SELECT status, token_hash, tier FROM orders WHERE id = ?1 AND form_id = ?2 AND mode = 'test'")
    .bind(id, formId).first();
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
