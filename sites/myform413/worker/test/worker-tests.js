// Run with `npm test` in this folder (node:test). Named so the root vitest run does not pick it up.
import test from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import './paywall-tests.js';
import { d1 } from './d1-shim.js';
import worker, { handleCheckout, handleWebhook, handleOrderStatus, handleRecovery } from '../src/index.js';
import { verifyWebhookSignature } from '../src/waffo.js';
import { PRICES } from '../src/pricing.js';

// Throwaway keys generated per run; nothing here is a real credential.
const hook = crypto.generateKeyPairSync('rsa', { modulusLength: 2048 });
const pem = (k, type, format = 'pem') => k.export({ type, format });

function makeEnv() {
  return {
    DB: d1(), WAFFO_ENVIRONMENT: 'test', SITE_ORIGIN: 'https://myform413.com',
    WAFFO_STORE_SLUG: 'test-store',
    WAFFO_STORE_ID: 'STO_1',
    WAFFO_WEBHOOK_PUBLIC_KEY: pem(hook.publicKey, 'spki'),
    WAFFO_PRODUCT_ID_STANDARD: 'PROD_std', WAFFO_PRODUCT_ID_FIRST: 'PROD_first',
  };
}

function fakeWaffo(calls, expiresAt) {
  return async (url, init) => {
    const sessionId = 'cs_' + crypto.randomUUID();
    calls.push({ url, init, body: JSON.parse(init.body), sessionId });
    return new Response(JSON.stringify({ data: { sessionId, checkoutUrl: 'https://checkout.waffo.ai/cs_1', expiresAt } }));
  };
}

const TOKEN = 'a'.repeat(64);
const APPLICANT = '1'.repeat(64);
const OTHER_APPLICANT = '2'.repeat(64);
const CREATED = '2026-01-01T11:00:00.000Z';
const EXPIRES = '2026-01-01T13:00:00.000Z';
async function checkout(env, email, applicantHash = APPLICANT, expiresAt = EXPIRES, createdAt = CREATED) {
  const calls = [];
  const res = await handleCheckout(new Request('https://myform413.com/api/checkout', {
    method: 'POST', body: JSON.stringify({ email, token: TOKEN, applicantHash }),
  }), env, { fetch: fakeWaffo(calls, expiresAt), now: () => Date.parse(createdAt) });
  return { res, body: await res.json(), calls };
}

function signedWebhook(event, { t = Date.now(), key = hook.privateKey, tamper = false } = {}) {
  const raw = JSON.stringify(event);
  const v1 = crypto.sign('sha256', Buffer.from(`${t}.${raw}`), key).toString('base64');
  return new Request('https://myform413.com/api/waffo-webhook', {
    method: 'POST', body: tamper ? raw.replace('19.00', '0.01') : raw,
    headers: { 'X-Waffo-Signature': `t=${t},v1=${v1}`, 'X-Waffo-Event': event.eventType },
  });
}

function completed(subtotal, extra = {}) {
  return {
    id: 'PAY_1', eventType: 'order.completed', eventId: 'PAY_1', storeId: 'STO_1', mode: 'test',
    timestamp: '2026-01-01T12:00:00.000Z',
    data: {
      orderId: 'ORD_1', buyerEmail: 'a@example.com', currency: 'USD', paymentStatus: 'succeeded',
      listPrice: { subtotal, total: subtotal }, paymentLast4: '4242',
      productName: subtotal === '29.00' ? 'SBA Form 413 Download' : 'SBA Form 413 Download (First)',
    },
    ...extra,
  };
}

function refund(orderId = 'ORD_1', extra = {}) {
  return {
    eventType: 'refund.succeeded', eventId: 'REF_1', storeId: 'STO_1', mode: 'test',
    data: { orderId, refundStatus: 'succeeded', refundedAmount: '19.00' },
    ...extra,
  };
}

async function status(env, orderId, token = TOKEN, applicantHash = APPLICANT) {
  const r = await handleOrderStatus(new Request(`https://myform413.com/api/order-status?order=${orderId}&applicant=${applicantHash}`, {
    headers: { Authorization: `Bearer ${token}` },
  }), env);
  return r.json();
}

test('prices are $29 standard and $19 first order', () => {
  assert.equal(PRICES.standard.amount, '29.00');
  assert.equal(PRICES.first.amount, '19.00');
});

test('checkout: first order is $19 and uses only Test Store Slug auth', async () => {
  const env = makeEnv();
  const { res, body, calls } = await checkout(env, 'A@Example.com');
  assert.equal(res.status, 200);
  assert.equal(body.tier, 'first');
  assert.equal(body.amount, '19.00');
  assert.equal(body.checkoutUrl, 'https://checkout.waffo.ai/cs_1');
  assert.equal(body.expiresAt, Date.parse(EXPIRES));
  const c = calls[0];
  assert.equal(c.url, 'https://api.waffo.ai/v1/actions/checkout/create-session');
  assert.equal(c.body.productId, 'PROD_first');
  assert.ok(c.body.successUrl.startsWith('https://myform413.com/?paid='));
  assert.deepEqual(Object.keys(c.body).sort(), ['allowPromotionCodes', 'buyerEmail', 'currency', 'productId', 'successUrl']);
  assert.equal(c.body.allowPromotionCodes, false);
  assert.deepEqual(c.init.headers, { 'Content-Type': 'application/json', 'X-Store-Slug': 'test-store', 'X-Environment': 'test' });
  assert.equal((await env.DB.prepare('SELECT waffo_session_id FROM orders WHERE id = ?1').bind(body.orderId).first()).waffo_session_id, c.sessionId);
  assert.equal((await status(env, body.orderId)).paid, false);
});

test('checkout rejects bad input and missing config', async () => {
  const env = makeEnv();
  assert.equal((await checkout(env, 'nope')).res.status, 400);
  assert.equal((await checkout(env, 'a@example.com', 'raw applicant name')).res.status, 400);
  assert.equal((await checkout(env, 'a@example.com', APPLICANT, 'bad expiry')).res.status, 502);
  assert.equal((await checkout({ ...env, WAFFO_STORE_SLUG: '' }, 'a@example.com')).res.status, 503);
  const live = await checkout({ ...env, WAFFO_ENVIRONMENT: 'prod' }, 'a@example.com');
  assert.equal(live.res.status, 503);
  assert.equal(live.calls.length, 0);
});

test('webhook records minimal fields but ignores undocumented IDs for an expired session', async () => {
  const env = makeEnv();
  const first = (await checkout(env, 'a@example.com', APPLICANT, '2026-01-01T11:30:00.000Z')).body;
  const order = await env.DB.prepare('SELECT waffo_session_id FROM orders WHERE id = ?1').bind(first.orderId).first();
  const ev = completed('19.00');
  ev.data.orderMerchantExternalId = first.orderId;
  ev.data.checkoutSessionId = order.waffo_session_id;
  assert.equal((await handleWebhook(signedWebhook(ev), env)).status, 200);
  assert.equal((await status(env, first.orderId)).paid, false);
  const row = await env.DB.prepare('SELECT * FROM webhook_events').first();
  assert.deepEqual({ ...row }, {
    event_id: 'PAY_1', mode: 'test', waffo_order_id: 'ORD_1', currency: 'USD', amount_cents: 1900,
    buyer_email_hash: crypto.createHash('sha256').update('a@example.com').digest('hex'),
    payment_status: 'succeeded', event_at: ev.timestamp, received_at: row.received_at, processing_status: 'unmatched',
  });
  assert.ok(Date.parse(row.received_at));
  const dup = await (await handleWebhook(signedWebhook(ev), env)).json();
  assert.equal(dup.duplicate, true);
  const sameOrder = await (await handleWebhook(signedWebhook({ ...ev, eventId: 'PAY_2' }), env)).json();
  assert.equal(sameOrder.duplicate, true);
  assert.equal((await env.DB.prepare('SELECT count(*) AS count FROM webhook_events').first()).count, 1);
});

async function matchStub(env, orderId) {
  const order = await env.DB.prepare('SELECT waffo_session_id FROM orders WHERE id = ?1').bind(orderId).first();
  return { documentedSessionId: () => order.waffo_session_id };
}

test('signed webhook fallback unlocks only the paid applicant and moves future orders to $29', async () => {
  const env = makeEnv();
  const first = (await checkout(env, ' A@Example.COM ')).body;
  const ev = completed('19.00');
  assert.equal((await handleWebhook(signedWebhook(ev), env)).status, 200);
  assert.equal((await status(env, first.orderId)).paid, true);
  assert.equal((await status(env, first.orderId)).paid, true);
  assert.equal((await status(env, first.orderId, 'b'.repeat(64))).paid, false);
  assert.equal((await status(env, first.orderId, TOKEN, OTHER_APPLICANT)).paid, false);
  const second = await checkout(env, 'a@example.com', OTHER_APPLICANT);
  assert.equal(second.body.tier, 'standard');
  assert.equal(second.body.amount, '29.00');
  assert.equal(second.calls[0].body.productId, 'PROD_std');
  assert.equal((await status(env, second.body.orderId, TOKEN, OTHER_APPLICANT)).paid, false);
  const replay = await handleWebhook(signedWebhook({ ...ev, eventId: 'PAY_2' }), env);
  assert.equal((await replay.json()).duplicate, true);
  const standard = completed('29.00', { eventId: 'PAY_3' });
  standard.data.orderId = 'ORD_2';
  await handleWebhook(signedWebhook(standard), env);
  assert.equal((await status(env, second.body.orderId, TOKEN, OTHER_APPLICANT)).paid, true);
});

test('fallback refuses ambiguous applicants; the future trusted session-ID seam still works', async () => {
  const env = makeEnv();
  const first = (await checkout(env, 'a@example.com')).body;
  const second = { orderId: 'mf413_' + '2'.repeat(32) };
  await env.DB.prepare(
    `INSERT INTO orders (id, applicant_hash, email, token_hash, tier, product_id, amount_cents, currency,
       mode, status, waffo_session_id, created_at_ms, expires_at_ms)
     SELECT ?1, ?2, email, token_hash, tier, product_id, amount_cents, currency, mode, status,
       'cs_legacy', created_at_ms, expires_at_ms FROM orders WHERE id = ?3`
  ).bind(second.orderId, OTHER_APPLICANT, first.orderId).run();
  await handleWebhook(signedWebhook(completed('19.00')), env);
  assert.equal((await env.DB.prepare('SELECT processing_status FROM webhook_events').first()).processing_status, 'ambiguous');
  assert.equal((await status(env, first.orderId)).paid, false);
  assert.equal((await status(env, second.orderId, TOKEN, OTHER_APPLICANT)).paid, false);
  const exact = completed('19.00', { eventId: 'PAY_2' });
  exact.data.orderId = 'ORD_2';
  await handleWebhook(signedWebhook(exact), env, await matchStub(env, second.orderId));
  assert.equal((await status(env, second.orderId, TOKEN, OTHER_APPLICANT)).paid, true);
  assert.equal((await status(env, first.orderId)).paid, false);
});

test('an atomic checkout hold stores the applicant before Waffo and blocks overlap until provider expiry', async () => {
  const env = makeEnv();
  const req = new Request('https://myform413.com/api/checkout', {
    method: 'POST', body: JSON.stringify({ email: 'a@example.com', token: TOKEN, applicantHash: APPLICANT }),
  });
  const res = await handleCheckout(req, env, {
    now: () => Date.parse(CREATED),
    async fetch(url, init) {
      const row = await env.DB.prepare('SELECT applicant_hash, status FROM orders').first();
      assert.equal(row.applicant_hash, APPLICANT);
      assert.equal(row.status, 'creating');
      const parallel = await checkout(env, 'A@EXAMPLE.COM', OTHER_APPLICANT);
      assert.equal(parallel.res.status, 409);
      assert.equal(parallel.calls.length, 0);
      return fakeWaffo([], EXPIRES)(url, init);
    },
  });
  assert.equal(res.status, 200);
  const first = await res.json();
  assert.equal((await checkout(env, 'a@example.com', OTHER_APPLICANT)).res.status, 409);
  const duplicate = await checkout(env, 'a@example.com');
  assert.equal(duplicate.res.status, 409);
  assert.equal(duplicate.calls.length, 0);
  assert.equal(duplicate.body.checkoutUrl, undefined);
  const later = await checkout(env, 'a@example.com', OTHER_APPLICANT, '2026-01-01T16:00:00.000Z', '2026-01-01T14:00:00.000Z');
  assert.equal(later.res.status, 200);
  await handleWebhook(signedWebhook(completed('19.00')), env);
  assert.equal((await status(env, first.orderId)).paid, true);
  assert.equal((await status(env, later.body.orderId, TOKEN, OTHER_APPLICANT)).paid, false);
});

test('recovery requires the paid order’s email, applicant hash and private code', async () => {
  const env = makeEnv();
  const first = (await checkout(env, 'a@example.com')).body;
  const recover = (overrides = {}) => handleRecovery(new Request('https://myform413.com/api/recover', {
    method: 'POST', body: JSON.stringify({
      email: ' A@Example.COM ', applicantHash: APPLICANT, recoveryCode: TOKEN, ...overrides,
    }),
  }), env);
  assert.equal((await recover()).status, 404);
  await handleWebhook(signedWebhook(completed('19.00')), env);
  const restored = await recover();
  assert.equal(restored.status, 200);
  assert.deepEqual(await restored.json(), { orderId: first.orderId });
  for (const bad of [{ email: 'other@example.com' }, { applicantHash: OTHER_APPLICANT }, { recoveryCode: 'b'.repeat(64) }, { recoveryCode: '' }]) {
    assert.equal((await recover(bad)).status, 404);
  }
});

test('webhook: bad, tampered, stale or missing signatures are rejected and unlock nothing', async () => {
  const env = makeEnv();
  const { orderId } = (await checkout(env, 'a@example.com')).body;
  const ev = completed('19.00');
  const other = crypto.generateKeyPairSync('rsa', { modulusLength: 2048 });
  const reqs = [
    signedWebhook(ev, { key: other.privateKey }),
    signedWebhook(ev, { tamper: true }),
    signedWebhook(ev, { t: Date.now() - 46 * 60 * 1000 }),
    new Request('https://myform413.com/api/waffo-webhook', { method: 'POST', body: JSON.stringify(ev) }),
  ];
  for (const r of reqs) assert.equal((await handleWebhook(r, env)).status, 401);
  assert.equal((await status(env, orderId)).paid, false);
  assert.equal(await env.DB.prepare('SELECT event_id FROM webhook_events').first(), null);
  assert.equal(await verifyWebhookSignature('{}', 't=abc,v1=zz', env.WAFFO_WEBHOOK_PUBLIC_KEY), false);
});

test('webhook: wrong amount, product, currency, store, mode or event type does not unlock', async () => {
  const env = makeEnv();
  const { orderId } = (await checkout(env, 'a@example.com')).body;
  const match = await matchStub(env, orderId);
  await handleWebhook(signedWebhook(completed('1.00')), env, match);
  const wrongProduct = completed('19.00', { eventId: 'PAY_WRONG_PRODUCT' });
  wrongProduct.data.orderId = 'ORD_WRONG_PRODUCT';
  wrongProduct.data.productName = 'Unexpected product';
  await handleWebhook(signedWebhook(wrongProduct), env);
  const wrongCurrency = completed('19.00', { eventId: 'PAY_WRONG_CURRENCY' });
  wrongCurrency.data.orderId = 'ORD_WRONG_CURRENCY';
  wrongCurrency.data.currency = 'EUR';
  await handleWebhook(signedWebhook(wrongCurrency), env);
  await handleWebhook(signedWebhook(completed('19.00', { storeId: 'STO_OTHER', eventId: 'PAY_WRONG_STORE' })), env);
  await handleWebhook(signedWebhook(completed('19.00', { mode: 'prod', eventId: 'PAY_2' })), env, match);
  await handleWebhook(signedWebhook({ ...completed('19.00'), eventType: 'refund.succeeded', eventId: 'R1' }), env, match);
  assert.equal((await status(env, orderId)).paid, false);
  assert.equal((await env.DB.prepare('SELECT processing_status FROM webhook_events WHERE event_id = ?1').bind('PAY_1').first()).processing_status, 'amount_or_product_mismatch');
  assert.equal((await env.DB.prepare('SELECT count(*) AS count FROM webhook_events').first()).count, 3);
});

test('webhook: a redelivery after a failed order update still marks the order paid', async () => {
  const env = makeEnv();
  const { orderId } = (await checkout(env, 'a@example.com')).body;
  const ev = completed('19.00');
  const db = env.DB;
  env.DB = { ...db, prepare(sql) {
    if (/^INSERT INTO webhook_events/.test(sql.trim())) {
      return { bind() { return { async run() { throw new Error('db down'); } }; } };
    }
    return db.prepare(sql);
  } };
  await assert.rejects(handleWebhook(signedWebhook(ev), env));
  assert.equal((await status({ ...env, DB: db }, orderId)).paid, false);
  env.DB = db;
  assert.equal((await handleWebhook(signedWebhook(ev), env)).status, 200);
  assert.equal((await status(env, orderId)).paid, true);
});

test('refund revokes only the matching download and recovery, without repricing later purchases', async () => {
  const env = makeEnv();
  const first = (await checkout(env, 'a@example.com')).body;
  await handleWebhook(signedWebhook(completed('19.00')), env);
  const other = (await checkout(env, 'a@example.com', OTHER_APPLICANT)).body;
  const payment = completed('29.00', { eventId: 'PAY_2' });
  payment.data.orderId = 'ORD_2';
  await handleWebhook(signedWebhook(payment), env);
  const recover = () => handleRecovery(new Request('https://myform413.com/api/recover', {
    method: 'POST', body: JSON.stringify({ email: 'a@example.com', applicantHash: APPLICANT, recoveryCode: TOKEN }),
  }), env);
  assert.equal((await recover()).status, 200);

  const event = refund('ORD_2');
  assert.deepEqual(await (await handleWebhook(signedWebhook(event), env)).json(), { received: true, duplicate: false });
  assert.deepEqual(await status(env, other.orderId, TOKEN, OTHER_APPLICANT),
    { paid: false, refunded: true, tier: 'standard' });
  assert.deepEqual(await status(env, other.orderId, 'b'.repeat(64), OTHER_APPLICANT), { paid: false });
  assert.equal((await status(env, first.orderId)).paid, true);
  assert.equal((await recover()).status, 200);
  assert.deepEqual(await (await handleWebhook(signedWebhook(event), env)).json(), { received: true, duplicate: true });
  assert.deepEqual(await (await handleWebhook(signedWebhook({ ...event, eventId: 'REF_2' }), env)).json(),
    { received: true, duplicate: true });
  await handleWebhook(signedWebhook(payment), env);
  assert.equal((await status(env, other.orderId, TOKEN, OTHER_APPLICANT)).paid, false);

  await handleWebhook(signedWebhook(refund('ORD_1', { eventId: 'REF_3' })), env);
  assert.equal((await status(env, first.orderId)).paid, false);
  assert.equal((await recover()).status, 404);
  assert.equal((await checkout(env, 'a@example.com')).body.amount, '29.00');
});

test('refund validation rejects bad signatures and missing IDs and ignores other stores, modes and statuses', async () => {
  const env = makeEnv();
  const { orderId } = (await checkout(env, 'a@example.com')).body;
  await handleWebhook(signedWebhook(completed('19.00')), env);
  for (const request of [
    signedWebhook(refund(), { tamper: true }),
    signedWebhook(refund(), { t: Date.now() - 46 * 60 * 1000 }),
    new Request('https://myform413.com/api/waffo-webhook', { method: 'POST', body: JSON.stringify(refund()) }),
  ]) assert.equal((await handleWebhook(request, env)).status, 401);
  for (const event of [refund(''), refund('ORD_1', { eventId: undefined })]) {
    assert.equal((await handleWebhook(signedWebhook(event), env)).status, 400);
  }
  for (const [event, ignored] of [
    [refund('ORD_1', { storeId: 'STO_OTHER' }), 'store'],
    [refund('ORD_1', { mode: 'prod' }), 'mode'],
    [refund('ORD_1', { eventType: 'refund.failed' }), 'type or status'],
    [refund('ORD_1', { data: { orderId: 'ORD_1', refundStatus: 'failed' } }), 'type or status'],
  ]) {
    assert.deepEqual(await (await handleWebhook(signedWebhook(event), env)).json(), { received: true, ignored });
  }
  assert.equal((await status(env, orderId)).paid, true);
  assert.equal(await env.DB.prepare('SELECT event_id FROM webhook_refunds').first(), null);
});

test('refund for an unknown order is idempotent and prevents a later completion from granting access', async () => {
  const env = makeEnv();
  const { orderId } = (await checkout(env, 'a@example.com')).body;
  const event = refund();
  assert.deepEqual(await (await handleWebhook(signedWebhook(event), env)).json(), { received: true, duplicate: false });
  assert.deepEqual(await (await handleWebhook(signedWebhook(event), env)).json(), { received: true, duplicate: true });
  assert.equal((await status(env, orderId)).paid, false);
  await handleWebhook(signedWebhook(completed('19.00')), env);
  assert.equal((await status(env, orderId)).paid, false);
  assert.equal((await env.DB.prepare('SELECT status FROM orders WHERE id = ?1').bind(orderId).first()).status, 'refunded');
});

test('self-hosted funnel events (/api/event) and orders.source persisted on payment', async () => {
  const env = makeEnv();
  const source = {
    referrer: 'https://google.com/',
    utm_source: 'google',
    utm_medium: 'cpc',
    utm_campaign: 'sba413',
    landing_page: '/?utm_source=google',
  };
  for (const ev of ['visit', 'tool_use', 'checkout_click']) {
    const r = await worker.fetch(new Request('https://myform413.com/api/event', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ event: ev, page_path: '/', source }),
    }), env);
    assert.equal(r.status, 202);
    const body = await r.json();
    assert.equal(body.ok, true);
    assert.match(body.id, /^ev_[a-f0-9]{24}$/);
  }
  assert.equal((await worker.fetch(new Request('https://myform413.com/api/event', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ event: 'paid', source }),
  }), env)).status, 400);

  const req = new Request('https://myform413.com/api/checkout', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      email: 'a@example.com',
      token: 'b'.repeat(64),
      applicantHash: 'a'.repeat(64),
      source,
    }),
  });
  const chRes = await handleCheckout(req, env, {
    fetch: fakeWaffo([], EXPIRES),
    now: () => Date.parse(CREATED),
  });
  assert.equal(chRes.status, 200);
  const { orderId } = await chRes.json();
  const orderRow = await env.DB.prepare('SELECT source FROM orders WHERE id = ?1').bind(orderId).first();
  assert.equal(JSON.parse(orderRow.source).utm_source, 'google');

  const whRes = await handleWebhook(signedWebhook(completed('19.00')), env);
  assert.equal(whRes.status, 200);
  const paidEv = await env.DB.prepare(
    "SELECT site, event, referrer, utm_source, utm_campaign, landing_page, order_id, amount_cents, currency FROM funnel_events WHERE event = 'paid' AND order_id = ?1"
  ).bind(orderId).first();
  assert.ok(paidEv);
  assert.equal(paidEv.site, 'myform413');
  assert.equal(paidEv.referrer, 'https://google.com/');
  assert.equal(paidEv.utm_source, 'google');
  assert.equal(paidEv.utm_campaign, 'sba413');
  assert.equal(paidEv.landing_page, '/?utm_source=google');
  assert.equal(paidEv.amount_cents, 1900);
  assert.equal(paidEv.currency, 'USD');
});
