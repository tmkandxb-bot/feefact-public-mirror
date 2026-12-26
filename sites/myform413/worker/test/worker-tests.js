// Run with `npm test` in this folder (node:test). Named so the root vitest run does not pick it up.
import test from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import './paywall-tests.js';
import { d1 } from './d1-shim.js';
import { handleCheckout, handleWebhook, handleOrderStatus, handleRecovery } from '../src/index.js';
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
  // A distinct refund event on the same order is not a duplicate (multi-partial
  // refunds each record + notify); only replaying the same eventId dedupes.
  assert.deepEqual(await (await handleWebhook(signedWebhook({ ...event, eventId: 'REF_2' }), env)).json(),
    { received: true, duplicate: false });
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

test('order_notifications records payment/refund/failed events in D1 and suppresses outbound email in test mode', async () => {
  const { notifyOrderEvent, DEFAULT_ALERT_EMAIL } = await import('../src/notify.js');
  const env = makeEnv();
  const { orderId } = (await checkout(env, 'a@example.com')).body;
  await handleWebhook(signedWebhook(completed('19.00')), env);
  await handleWebhook(signedWebhook(refund()), env);

  const paidRow = await env.DB.prepare(
    "SELECT site, event_type, mode, recipient, subject, status FROM order_notifications WHERE event_type = 'payment_succeeded'"
  ).first();
  const refundRow = await env.DB.prepare(
    "SELECT site, event_type, mode, recipient, subject, status FROM order_notifications WHERE event_type = 'refund_succeeded'"
  ).first();
  assert.ok(paidRow);
  assert.equal(paidRow.site, 'myform413');
  assert.equal(paidRow.recipient, DEFAULT_ALERT_EMAIL);
  assert.equal(paidRow.subject, '[MyForm413] Payment succeeded $19.00 USD');
  assert.equal(paidRow.status, 'skipped_test_mode');
  assert.ok(refundRow);
  assert.equal(refundRow.subject, '[MyForm413] Refund succeeded $19.00 USD');

  const sent = [];
  const liveRes = await notifyOrderEvent(
    { ...env, RESEND_API_KEY: 're_key', ORDER_ALERT_EMAIL_FROM: 'alerts@myform413.com' },
    { site: 'myform413', siteLabel: 'MyForm413', eventType: 'payment_failed', mode: 'live', orderId, amountCents: 2900, currency: 'USD' },
    { fetch: async (_url, init) => { sent.push(JSON.parse(init.body)); return new Response('{}', { status: 200 }); } }
  );
  assert.equal(liveRes.status, 'sent');
  assert.equal(sent.length, 1);
  assert.equal(sent[0].to[0], DEFAULT_ALERT_EMAIL);
  assert.equal(sent[0].subject, '[MyForm413] Payment failed $29.00 USD');
});

function alertEnv(base) {
  return {
    ...base,
    ORDER_ALERT_SEND_IN_TEST: 'true',
    RESEND_API_KEY: 're_test_key',
    ORDER_ALERT_EMAIL_FROM: 'alerts@myform413.com',
  };
}

test('signed webhook replays send one email; a partial refundedAmount is the email amount', async () => {
  const { notifyOrderEvent, resendIdempotencyKey } = await import('../src/notify.js');
  const env = alertEnv(makeEnv());
  const sent = [];
  const fetchFn = async (_url, init) => {
    sent.push({ key: init.headers['Idempotency-Key'], body: JSON.parse(init.body) });
    return new Response('{}', { status: 200 });
  };
  const { orderId } = (await checkout(env, 'a@example.com')).body;
  const paid = completed('19.00');
  assert.equal((await handleWebhook(signedWebhook(paid), env, { fetch: fetchFn })).status, 200);
  assert.equal((await (await handleWebhook(signedWebhook(paid), env, { fetch: fetchFn })).json()).duplicate, true);

  const failed = {
    eventType: 'payment.failed', eventId: 'FAIL_1', id: 'FAIL_1', storeId: 'STO_1', mode: 'test',
    data: { orderId: 'ORD_FAIL', amount: '19.00', currency: 'USD' },
  };
  assert.equal((await handleWebhook(signedWebhook(failed), env, { fetch: fetchFn })).status, 200);
  assert.equal((await handleWebhook(signedWebhook(failed), env, { fetch: fetchFn })).status, 200);

  const partial = refund('ORD_1', {
    eventId: 'REF_PARTIAL',
    data: { orderId: 'ORD_1', refundStatus: 'succeeded', refundedAmount: '5.00', currency: 'USD' },
  });
  const partialRes = await (await handleWebhook(signedWebhook(partial), env, { fetch: fetchFn })).json();
  assert.equal(partialRes.duplicate, false);
  const partialReplay = await (await handleWebhook(signedWebhook(partial), env, { fetch: fetchFn })).json();
  assert.equal(partialReplay.duplicate, true);

  const refundMails = sent.filter(item => item.body.subject.includes('Refund succeeded'));
  assert.equal(refundMails.length, 1);
  assert.equal(refundMails[0].body.subject, '[MyForm413] Refund succeeded $5.00 USD');
  assert.match(refundMails[0].body.text, /\$5\.00 USD/);
  assert.doesNotMatch(refundMails[0].body.subject, /\$19\.00/);
  assert.doesNotMatch(refundMails[0].body.text, /N\/A/);
  assert.match(refundMails[0].key, /REF_PARTIAL$/);

  const paidCount = (await env.DB.prepare(
    "SELECT COUNT(*) AS n FROM order_notifications WHERE event_type = 'payment_succeeded'"
  ).first()).n;
  const failCount = (await env.DB.prepare(
    "SELECT COUNT(*) AS n FROM order_notifications WHERE event_type = 'payment_failed'"
  ).first()).n;
  const refundCount = (await env.DB.prepare(
    "SELECT COUNT(*) AS n FROM order_notifications WHERE event_type = 'refund_succeeded'"
  ).first()).n;
  assert.equal(paidCount, 1);
  assert.equal(failCount, 1);
  assert.equal(refundCount, 1);
  assert.equal(sent.length, 3);
  assert.equal(new Set(sent.map(item => item.key)).size, 3);

  const unitSent = [];
  const unitEnv = { ...env };
  const base = {
    site: 'myform413', siteLabel: 'MyForm413', eventType: 'refund_succeeded', mode: 'live',
    provider: 'waffo', orderId, currency: 'USD',
  };
  const first = await notifyOrderEvent(unitEnv, { ...base, sourceEventId: 'REF_A', amountCents: 500 }, {
    fetch: async (_url, init) => {
      unitSent.push({ key: init.headers['Idempotency-Key'], body: JSON.parse(init.body) });
      return new Response('{}', { status: 200 });
    },
  });
  const replay = await notifyOrderEvent(unitEnv, { ...base, sourceEventId: 'REF_A', amountCents: 500 }, {
    fetch: async () => { throw new Error('replay must not send'); },
  });
  const second = await notifyOrderEvent(unitEnv, { ...base, sourceEventId: 'REF_B', amountCents: 700 }, {
    fetch: async (_url, init) => {
      unitSent.push({ key: init.headers['Idempotency-Key'], body: JSON.parse(init.body) });
      return new Response('{}', { status: 200 });
    },
  });
  assert.equal(first.status, 'sent');
  assert.equal(replay.status, 'duplicate_skipped');
  assert.equal(replay.deduplicated, true);
  assert.equal(second.status, 'sent');
  assert.notEqual(first.dedupeKey, second.dedupeKey);
  assert.equal(unitSent[0].key, resendIdempotencyKey(first.dedupeKey));
  assert.equal(unitSent[1].key, resendIdempotencyKey(second.dedupeKey));
  assert.equal(unitSent[0].body.subject, '[MyForm413] Refund succeeded $5.00 USD');
  assert.equal(unitSent[1].body.subject, '[MyForm413] Refund succeeded $7.00 USD');
  assert.equal((await status(env, orderId)).paid, false);
});

test('hanging Resend does not block the MyForm413 webhook when ctx.waitUntil is set', async () => {
  const env = alertEnv(makeEnv());
  let release;
  const hung = new Promise((resolve) => { release = resolve; });
  let started = 0;
  const tasks = [];
  const ctx = { waitUntil(p) { tasks.push(p); } };
  const fetchFn = () => {
    started += 1;
    return hung.then(() => new Response('{}', { status: 200 }));
  };
  const failed = {
    eventType: 'payment.failed', eventId: 'FAIL_HANG', storeId: 'STO_1', mode: 'test',
    data: { orderId: 'ORD_HANG', amount: '19.00', currency: 'USD' },
  };
  const startedAt = Date.now();
  const res = await handleWebhook(signedWebhook(failed), env, { fetch: fetchFn, ctx });
  assert.ok(Date.now() - startedAt < 300);
  assert.equal(res.status, 200);
  release();
  await Promise.all(tasks);
  assert.equal(started, 1);
  const replay = await handleWebhook(signedWebhook(failed), env, { fetch: fetchFn, ctx });
  await Promise.all(tasks);
  assert.equal(replay.status, 200);
  assert.equal(started, 1);
  assert.equal((await env.DB.prepare(
    "SELECT COUNT(*) AS n FROM order_notifications WHERE event_type = 'payment_failed'"
  ).first()).n, 1);
});

test('MyForm413 Resend timeout aborts a hanging send', async () => {
  const { notifyOrderEvent } = await import('../src/notify.js');
  const env = alertEnv(makeEnv());
  const res = await notifyOrderEvent(
    { ...env, ORDER_ALERT_SEND_IN_TEST: undefined },
    {
      site: 'myform413', siteLabel: 'MyForm413', eventType: 'payment_failed', mode: 'live',
      provider: 'waffo', sourceEventId: 'FAIL_TIMEOUT', orderId: 'mf_to', amountCents: 1900, currency: 'USD',
    },
    {
      timeoutMs: 30,
      fetch: (_url, init) => new Promise((resolve, reject) => {
        const timer = setTimeout(() => resolve(new Response('{}', { status: 200 })), 5000);
        const abort = () => {
          clearTimeout(timer);
          const err = new Error('The operation was aborted.');
          err.name = 'AbortError';
          reject(err);
        };
        if (init.signal.aborted) abort();
        else init.signal.addEventListener('abort', abort, { once: true });
      }),
    }
  );
  assert.equal(res.status, 'failed');
  assert.equal(res.errorCode, 'EMAIL_TIMEOUT');
  const row = await env.DB.prepare('SELECT status, error_code FROM order_notifications').first();
  assert.equal(row.status, 'failed');
  assert.equal(row.error_code, 'EMAIL_TIMEOUT');
});

test('a second distinct partial refund on the same order records and notifies again; its replay does not', async () => {
  const env = alertEnv(makeEnv());
  const sent = [];
  const fetchFn = async (_url, init) => {
    sent.push({ key: init.headers['Idempotency-Key'], body: JSON.parse(init.body) });
    return new Response('{}', { status: 200 });
  };
  await checkout(env, 'a@example.com');
  await handleWebhook(signedWebhook(completed('19.00')), env, { fetch: fetchFn });

  const first = refund('ORD_1', {
    eventId: 'REF_PARTIAL_A',
    data: { orderId: 'ORD_1', refundStatus: 'succeeded', refundedAmount: '5.00', currency: 'USD' },
  });
  const second = refund('ORD_1', {
    eventId: 'REF_PARTIAL_B',
    data: { orderId: 'ORD_1', refundStatus: 'succeeded', refundedAmount: '4.00', currency: 'USD' },
  });
  assert.equal((await (await handleWebhook(signedWebhook(first), env, { fetch: fetchFn })).json()).duplicate, false);
  // Pre-merge P2: UNIQUE(waffo_order_id) made this duplicate:true and ate the email.
  assert.equal((await (await handleWebhook(signedWebhook(second), env, { fetch: fetchFn })).json()).duplicate, false);
  assert.equal((await (await handleWebhook(signedWebhook(second), env, { fetch: fetchFn })).json()).duplicate, true);

  const refundMails = sent.filter(item => item.body.subject.includes('Refund succeeded'));
  assert.equal(refundMails.length, 2);
  assert.deepEqual(
    refundMails.map(item => item.body.subject).sort(),
    ['[MyForm413] Refund succeeded $4.00 USD', '[MyForm413] Refund succeeded $5.00 USD']
  );
  assert.equal(new Set(refundMails.map(item => item.key)).size, 2);
  const refundRows = (await env.DB.prepare(
    "SELECT COUNT(*) AS n FROM order_notifications WHERE event_type = 'refund_succeeded'"
  ).first()).n;
  assert.equal(refundRows, 2);
  const webhookRefunds = (await env.DB.prepare(
    "SELECT COUNT(*) AS n FROM webhook_refunds WHERE waffo_order_id = 'ORD_1'"
  ).first()).n;
  assert.equal(webhookRefunds, 2);
});
