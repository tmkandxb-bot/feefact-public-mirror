import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { d1 } from './d1-shim.js';
import {
  waffoEnv, waffoLiveEnv, fakeSift, assertSignedWaffoRequest, signWaffoWebhook, STORE_ID, LIVE_STORE_ID,
} from './waffo-fake.js';
import worker, {
  handleConvert, handleCheckout, handleWaffoWebhook, handleOrderStatus, handleCreditsStatus, handleCreditsRecover,
} from '../src/index.js';
import { buildReviewAccountSql } from '../scripts/review-account.mjs';

const PNG = 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==';
const TOKEN = 'tok_0123456789abcdef0123456789abcdef';
const ALL = ['midjourney', 'flux', 'nano_banana', 'general'];
const T0 = Date.parse('2026-12-12T12:00:00Z');

function makeEnv(overrides = {}) {
  return {
    DB: d1(),
    ...waffoEnv(),
    PAYMENT_PROVIDER: 'waffo',
    DODO_ENVIRONMENT: 'test',
    SITE_ORIGIN: 'https://photoanim.net',
    GEMINI_MODEL: 'gemini-3.5-flash-lite',
    GEMINI_API_KEY: 'fake-gemini-key',
    ...overrides,
  };
}

function gemini(prompts = {}) {
  return async (url, init) => {
    assert.match(String(url), /generativelanguage\.googleapis\.com/);
    const req = JSON.parse(init.body);
    const text = JSON.stringify(req).match(/"formats?[^"]*"/) ? null : null;
    void text;
    const out = {
      midjourney: prompts.midjourney || 'cinematic portrait in golden hour --ar 3:2',
      flux: prompts.flux || 'A natural-light portrait at golden hour.',
      nano_banana: prompts.nano_banana || 'Golden hour portrait, warm sunlight.',
      general: prompts.general || 'A warm outdoor portrait at sunset.',
    };
    return new Response(JSON.stringify({ candidates: [{ content: { parts: [{ text: JSON.stringify(out) }] } }] }),
      { status: 200, headers: { 'Content-Type': 'application/json' } });
  };
}

function convert(env, { code, images = 1, sift, now = T0, ip = '198.51.100.7' } = {}) {
  return handleConvert(new Request('https://photoanim.net/api/convert', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'CF-Connecting-IP': ip, ...(code ? { 'X-Credit-Code': code } : {}) },
    body: JSON.stringify({ images: Array.from({ length: images }, () => ({ mimeType: 'image/png', data: PNG })) }),
  }), env, { fetch: gemini(), waffoFetch: sift.fetch, now: () => now });
}

async function checkout(env, plan, now = T0, mode = 'test') {
  const seen = [];
  const res = await handleCheckout(new Request('https://photoanim.net/api/checkout', {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ plan, email: 'Buyer@Example.com', token: TOKEN }),
  }), env, {
    now: () => now,
    fetch: async (url, init) => {
      const { path, body } = assertSignedWaffoRequest(url, init, mode);
      seen.push({ path, body });
      return new Response(JSON.stringify({ data: {
        sessionId: 'cs_' + seen.length, checkoutUrl: `https://checkout.waffo.ai/photoanim/checkout/cs_${seen.length}`,
      } }), { status: 200, headers: { 'Content-Type': 'application/json' } });
    },
  });
  return { res, body: await res.json(), seen };
}

function webhook(env, event, { now = T0, raw, sig, fetch: fetchFn } = {}) {
  const body = raw ?? JSON.stringify(event);
  return handleWaffoWebhook(new Request('https://photoanim.net/api/waffo-webhook', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'X-Waffo-Signature': sig ?? signWaffoWebhook(body, now), 'X-Waffo-Event': event.eventType },
    body,
  }), env, { now: () => now, ...(fetchFn ? { fetch: fetchFn } : {}) });
}

function evt(eventType, eventId, data, extra = {}) {
  return { id: eventId, timestamp: new Date(T0).toISOString(), eventType, eventId, storeId: STORE_ID, storeName: 'PhotoAnim', mode: 'test', data, ...extra };
}

async function orderStatus(env, orderId) {
  return (await handleOrderStatus(new Request(`https://photoanim.net/api/order-status?order=${orderId}&token=${TOKEN}`), env)).json();
}

async function buyPro(env, { orderId: waffoOrder = 'ORD_pro_1', start = '2026-12-12', end = '2027-01-12' } = {}) {
  const co = await checkout(env, 'pro_monthly');
  const r = await webhook(env, evt('subscription.activated', waffoOrder, {
    orderId: waffoOrder, orderStatus: 'active', buyerEmail: 'buyer@example.com', currency: 'USD',
    orderMetadata: { order_id: co.body.orderId }, productMetadata: {}, orderMerchantExternalId: co.body.orderId,
    amount: '9.99', total: '9.99', productName: 'Pro Monthly', periodNumber: 1, billingPeriod: 'monthly',
    currentPeriodStart: start, currentPeriodEnd: end,
  }));
  assert.equal(r.status, 200);
  const st = await orderStatus(env, co.body.orderId);
  assert.equal(st.paid, true);
  return { co, code: st.creditCode };
}

test('Prompt Sift: signed scan of the generated prompts before delivery; requestIds stored per conversion', async () => {
  const env = makeEnv();
  const sift = fakeSift();
  const res = await convert(env, { sift });
  assert.equal(res.status, 200);
  const body = await res.json();
  assert.equal(sift.calls.length, 1);
  assert.equal(sift.calls[0].body.prompt, 'A warm outdoor portrait at sunset.');
  assert.equal(sift.calls[0].body.locale, 'en');
  assert.equal(sift.calls[0].body.semantic, 'enforce');
  assert.deepEqual(body.moderationRequestIds, ['REQ_test_1']);
  assert.match(body.conversionId, /^pa_conv_[a-f0-9]{24}$/);
  const rows = env.DB._db.prepare('SELECT * FROM moderation_checks').all();
  assert.equal(rows.length, 1);
  assert.equal(rows[0].conversion_id, body.conversionId);
  assert.equal(rows[0].request_id, 'REQ_test_1');
  assert.equal(rows[0].action, 'allow');
  assert.equal(rows[0].stage, 'output');
  assert.equal(rows[0].tier, 'guest');
  assert.equal(JSON.stringify(rows).includes('portrait'), false, 'no prompt text in the audit table');
});

test('Prompt Sift: block and review withhold all prompts with a friendly 422 and charge nothing', async () => {
  for (const verdict of ['block', 'review']) {
    const env = makeEnv();
    const { code } = await buyPro(env);
    const sift = fakeSift((_p, i) => (i === 1 ? verdict : 'allow'));
    const res = await convert(env, { code, images: 3, sift });
    assert.equal(res.status, 422);
    const body = await res.json();
    assert.equal(body.code, verdict === 'block' ? 'CONTENT_BLOCKED' : 'CONTENT_REVIEW');
    assert.equal(body.results, undefined);
    // Scans run concurrently, so which image got the second scan varies.
    assert.equal(body.images.length, 1);
    assert.ok([1, 2, 3].includes(body.images[0]));
    assert.equal(body.quotaReturned, true);
    assert.match(body.error, verdict === 'block' ? /doesn't meet our usage guidelines/ : /closer safety review/);
    assert.equal(sift.calls.length, 3);
    assert.deepEqual([...body.moderationRequestIds].sort(), ['REQ_test_1', 'REQ_test_2', 'REQ_test_3']);
    // Every verdict is on record, nothing counted against the Pro allowance, no history saved.
    assert.equal(env.DB._db.prepare('SELECT COUNT(*) AS n FROM moderation_checks WHERE conversion_id = ?').get(body.conversionId).n, 3);
    assert.equal(env.DB._db.prepare('SELECT COUNT(*) AS n FROM pro_usage').get().n, 0);
    assert.equal(env.DB._db.prepare('SELECT COUNT(*) AS n FROM prompt_history').get().n, 0);
  }
});

test('Prompt Sift: one scan per image with all formats; history links the conversion', async () => {
  const env = makeEnv();
  const { code } = await buyPro(env);
  const sift = fakeSift();
  const res = await convert(env, { code, images: 2, sift });
  assert.equal(res.status, 200);
  const body = await res.json();
  assert.equal(sift.calls.length, 2);
  for (const c of sift.calls) {
    assert.equal(c.body.prompt.split('\n\n').length, ALL.length);
  }
  const hist = env.DB._db.prepare('SELECT conversion_id FROM prompt_history WHERE id = ?').get(body.historyId);
  assert.equal(hist.conversion_id, body.conversionId);
});

test('Prompt Sift unavailable or not configured: nothing is generated or delivered, nothing charged', async () => {
  const env = makeEnv();
  const down = fakeSift(() => new Response('{}', { status: 503 }));
  const res = await convert(env, { sift: down });
  assert.equal(res.status, 503);
  const body = await res.json();
  assert.equal(body.code, 'MODERATION_UNAVAILABLE');
  assert.equal(body.quotaReturned, true);
  // Guest trial was given back: a second try with a working scan succeeds.
  assert.equal((await convert(env, { sift: fakeSift() })).status, 200);

  const unconfigured = makeEnv({ WAFFO_PRIVATE_KEY: '' });
  const r2 = await convert(unconfigured, { sift: fakeSift() });
  assert.equal(r2.status, 503);
});

test('Waffo checkout: API Key session with the PhotoAnim test products and our order reference', async () => {
  const env = makeEnv();
  const credits = await checkout(env, 'credits_200');
  assert.equal(credits.res.status, 200);
  assert.equal(credits.seen[0].path, '/v1/actions/checkout/create-session');
  assert.deepEqual(credits.seen[0].body, {
    productId: 'PROD_5VD5zOHIJafp56MQjjzjD3',
    currency: 'USD',
    successUrl: `https://photoanim.net/payment-success/?order=${credits.body.orderId}`,
    orderMerchantExternalId: credits.body.orderId,
    metadata: { site: 'photoanim', order_id: credits.body.orderId, plan: 'credits_200' },
    buyerEmail: 'buyer@example.com',
  });
  assert.equal(credits.body.checkoutUrl, 'https://checkout.waffo.ai/photoanim/checkout/cs_1?test=true');
  const pro = await checkout(env, 'pro_monthly');
  assert.equal(pro.seen[0].body.productId, 'PROD_69F9bpRSDjxjPhIEMZJWwg');
  const row = env.DB._db.prepare('SELECT provider, waffo_session_id, status, mode FROM orders WHERE id = ?').get(credits.body.orderId);
  assert.deepEqual({ ...row }, { provider: 'waffo', waffo_session_id: 'cs_1', status: 'pending', mode: 'test' });

  const prod = await checkout(makeEnv({ WAFFO_MODE: 'prod' }), 'credits_200');
  assert.equal(prod.res.status, 503);
  assert.equal(prod.seen.length, 0);
});

test('Waffo checkout requires an order token and order status rejects a different token', async () => {
  const env = makeEnv();
  for (const token of [undefined, 'too-short']) {
    const res = await worker.fetch(new Request('https://photoanim.net/api/checkout', {
      method: 'POST',
      body: JSON.stringify({ plan: 'credits_200', email: 'buyer@example.com', expectedMode: 'test', token }),
    }), env);
    assert.equal(res.status, 400);
    assert.deepEqual(await res.json(), { error: 'Invalid checkout token.' });
  }

  const { body } = await checkout(env, 'credits_200');
  // Live contract (Wave 0B): credentials in POST body; legacy GET stays 405.
  const legacyGet = await worker.fetch(new Request('https://photoanim.net/api/order-status?order=' + body.orderId + '&token=' + TOKEN), env);
  assert.equal(legacyGet.status, 405);
  const postStatus = (token) => worker.fetch(new Request('https://photoanim.net/api/order-status', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ order: body.orderId, token }),
  }), env);
  const wrongToken = await postStatus('x'.repeat(32));
  assert.equal(wrongToken.status, 404);
  const ownToken = await postStatus(TOKEN);
  assert.equal(ownToken.status, 200);
  assert.deepEqual(await ownToken.json(), { paid: false, status: 'pending', plan: 'credits_200' });
});

test('Waffo defaults to Test on unset or blank WAFFO_MODE, even when Live settings exist', async () => {
  const env = makeEnv(waffoLiveEnv());
  delete env.WAFFO_MODE;
  for (const settings of [env, { ...env, WAFFO_MODE: '' }, { ...env, WAFFO_MODE: '  ' }, { ...env, WAFFO_MODE: ' TeSt ' }]) {
    const health = await worker.fetch(new Request('https://photoanim.net/api/health'), settings);
    assert.equal(health.status, 200);
    assert.equal((await health.json()).mode, 'test');
    const co = await checkout(settings, 'credits_200');
    assert.equal(co.res.status, 200);
    assert.equal(co.seen[0].body.productId, settings.WAFFO_PRODUCT_ID_CREDITS_200);
    assert.equal(new URL(co.body.checkoutUrl).searchParams.get('test'), 'true');
  }
});

test('Waffo rejects invalid modes and incomplete Live configuration without using Test settings', async () => {
  const live = makeEnv({ ...waffoLiveEnv(), WAFFO_MODE: 'live' });
  const event = evt('order.completed', 'PAY_closed', {});
  for (const WAFFO_MODE of ['prod', 'production', 'true', '1']) {
    const env = { ...live, WAFFO_MODE };
    const health = await worker.fetch(new Request('https://photoanim.net/api/health'), env);
    assert.equal(health.status, 503);
    assert.equal((await health.json()).mode, 'misconfigured');
    const co = await checkout(env, 'credits_200');
    assert.equal(co.res.status, 503);
    assert.equal(co.seen.length, 0);
    assert.equal((await webhook(env, event)).status, 503);
  }
  for (const key of Object.keys(waffoLiveEnv())) {
    const env = { ...live, [key]: '' };
    const co = await checkout(env, 'credits_200');
    assert.equal(co.res.status, 503, key);
    assert.equal(co.seen.length, 0, key);
    assert.equal((await webhook(env, event)).status, 503, key);
  }
  const testOnlySettings = makeEnv({ WAFFO_MODE: 'live', DB: live.DB });
  const co = await checkout(testOnlySettings, 'credits_200');
  assert.equal(co.res.status, 503);
  assert.equal(co.seen.length, 0);
  assert.equal((await webhook(testOnlySettings, event)).status, 503);
  assert.equal(live.DB._db.prepare('SELECT COUNT(*) AS n FROM orders').get().n, 0);
  assert.equal(live.DB._db.prepare('SELECT COUNT(*) AS n FROM webhook_events').get().n, 0);
});

test('Waffo Live uses Live products and keys, and isolates shared-D1 orders, receipts and entitlements', async () => {
  const testEnv = makeEnv();
  const liveEnv = { ...testEnv, ...waffoLiveEnv(), WAFFO_MODE: ' LiVe ' };
  const health = await (await worker.fetch(new Request('https://photoanim.net/api/health'), liveEnv)).json();
  assert.equal(health.provider, 'waffo');
  assert.equal(health.mode, 'live');

  const testOrder = await checkout(testEnv, 'credits_200');
  const liveOrder = await checkout(liveEnv, 'credits_200', T0, 'live');
  const livePro = await checkout(liveEnv, 'pro_monthly', T0, 'live');
  assert.equal(liveOrder.res.status, 200);
  assert.equal(livePro.res.status, 200);
  assert.equal(liveOrder.seen[0].body.productId, liveEnv.WAFFO_LIVE_PRODUCT_ID_CREDITS_200);
  assert.equal(livePro.seen[0].body.productId, liveEnv.WAFFO_LIVE_PRODUCT_ID_PRO_MONTHLY);
  assert.equal(new URL(liveOrder.body.checkoutUrl).searchParams.has('test'), false);
  const db = liveEnv.DB._db;
  assert.equal(db.prepare('SELECT mode FROM orders WHERE id = ?').get(liveOrder.body.orderId).mode, 'live');
  assert.equal(db.prepare('SELECT mode FROM orders WHERE id = ?').get(testOrder.body.orderId).mode, 'test');

  const paymentId = 'PAY_same_in_both_modes';
  const data = { orderId: 'ORD_same_in_both_modes', currency: 'USD', amount: '4.99', paymentId };
  const testEvent = evt('order.completed', paymentId, { ...data, orderMerchantExternalId: testOrder.body.orderId });
  const liveEvent = evt('order.completed', paymentId, { ...data, orderMerchantExternalId: liveOrder.body.orderId }, { mode: 'prod', storeId: LIVE_STORE_ID });
  const liveWebhook = (event) => webhook(liveEnv, event, { sig: signWaffoWebhook(JSON.stringify(event), T0, 'live') });

  assert.equal((await webhook(liveEnv, liveEvent)).status, 401);
  assert.equal((await liveWebhook({ ...liveEvent, storeId: STORE_ID })).status, 403);
  assert.equal((await liveWebhook({ ...liveEvent, mode: 'test' })).status, 403);
  assert.equal((await liveWebhook({ ...liveEvent, mode: 'live' })).status, 403);
  assert.equal((await webhook(testEnv, liveEvent, { sig: signWaffoWebhook(JSON.stringify(liveEvent), T0, 'live') })).status, 401);

  assert.equal((await (await webhook(testEnv, testEvent)).json()).fulfilled, true);
  const fulfilled = await (await liveWebhook(liveEvent)).json();
  assert.equal(fulfilled.fulfilled, true);
  assert.equal(fulfilled.duplicate, false);
  assert.equal((await (await liveWebhook(liveEvent)).json()).duplicate, true);
  assert.deepEqual(db.prepare('SELECT mode FROM webhook_events ORDER BY mode').all().map(row => row.mode), ['live', 'test']);
  assert.deepEqual(db.prepare('SELECT payment_id FROM waffo_payments ORDER BY payment_id').all().map(row => row.payment_id), [paymentId, `live:${paymentId}`]);

  const orderRequest = id => new Request(`https://photoanim.net/api/order-status?order=${id}&token=${TOKEN}`);
  const recover = (env, ids) => handleCreditsRecover(new Request('https://photoanim.net/api/credits/recover', {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: 'buyer@example.com', ...ids }),
  }), env);
  const credits = (env, code) => handleCreditsStatus(new Request('https://photoanim.net/api/credits/status', {
    headers: { 'X-Credit-Code': code },
  }), env);
  const testCode = (await orderStatus(testEnv, testOrder.body.orderId)).creditCode;
  const liveCode = (await orderStatus(liveEnv, liveOrder.body.orderId)).creditCode;
  assert.notEqual(testCode, liveCode);
  for (const [env, ownOrder, ownCode, otherOrder, otherCode, mode] of [
    [testEnv, testOrder, testCode, liveOrder, liveCode, 'test'],
    [liveEnv, liveOrder, liveCode, testOrder, testCode, 'live'],
  ]) {
    assert.equal(db.prepare('SELECT mode FROM credit_codes WHERE code = ?').get(ownCode).mode, mode);
    assert.equal((await handleOrderStatus(orderRequest(otherOrder.body.orderId), env)).status, 404);
    assert.equal((await credits(env, ownCode)).status, 200);
    assert.equal((await credits(env, otherCode)).status, 401);
    assert.equal((await recover(env, { orderId: otherOrder.body.orderId })).status, 404);
    assert.equal((await (await recover(env, { orderId: ownOrder.body.orderId })).json()).creditCode, ownCode);
    assert.equal((await (await recover(env, { paymentId })).json()).creditCode, ownCode);
  }
  const sift = fakeSift(undefined, 'live');
  assert.equal((await convert(liveEnv, { code: liveCode, sift })).status, 200);
  assert.equal(sift.calls.length, 1);

  const subscriptionId = 'ORD_same_subscription';
  const sameTestPro = await buyPro(testEnv, { orderId: subscriptionId });
  const liveActivation = evt('subscription.activated', subscriptionId, {
    orderId: subscriptionId, orderMerchantExternalId: livePro.body.orderId, amount: '9.99', currency: 'USD',
    currentPeriodStart: '2026-12-12', currentPeriodEnd: '2027-01-12',
  }, { mode: 'prod', storeId: LIVE_STORE_ID });
  assert.equal((await (await liveWebhook(liveActivation)).json()).fulfilled, true);
  const liveProStatus = await orderStatus(liveEnv, livePro.body.orderId);
  assert.equal(liveProStatus.subscriptionStatus, 'active');
  assert.equal((await (await liveWebhook({ ...liveActivation, eventType: 'subscription.renewed', data: {
    ...liveActivation.data, currentPeriodStart: '2027-01-13', currentPeriodEnd: '2027-02-12',
  } })).json()).renewed, true);
  assert.equal((await (await liveWebhook({ ...liveActivation, eventType: 'subscription.canceled' })).json()).cancelled, true);
  const liveProAfter = await orderStatus(liveEnv, livePro.body.orderId);
  assert.equal(liveProAfter.subscriptionStatus, 'cancelled');
  assert.equal(liveProAfter.subscriptionExpiresAt, '2027-02-13T00:00:00.000Z');
  const testProAfter = await orderStatus(testEnv, sameTestPro.co.body.orderId);
  assert.equal(testProAfter.subscriptionStatus, 'active');
  assert.equal(testProAfter.subscriptionExpiresAt, '2027-01-13T00:00:00.000Z');
});

test('Waffo webhook: signature over the raw body, store and mode scoped', async () => {
  const env = makeEnv();
  const e = evt('order.completed', 'PAY_x', { orderId: 'ORD_x', currency: 'USD', amount: '4.99' });
  const raw = JSON.stringify(e);
  // Same JSON re-serialized with different whitespace: the signature no longer matches.
  const sig = signWaffoWebhook(raw, T0);
  assert.equal((await webhook(env, e, { raw: JSON.stringify(e, null, 2), sig })).status, 401);
  assert.equal((await webhook(env, e, { raw: raw.replace('4.99', '0.01'), sig })).status, 401);
  assert.equal((await webhook(env, e, { sig: 't=1,v1=AAAA' })).status, 401);
  assert.equal((await webhook(env, e, { raw, sig: signWaffoWebhook(raw, T0 - 46 * 60 * 1000) })).status, 401);
  // A retry 31 minutes later replays the original t and is accepted.
  assert.equal((await webhook(env, e, { raw, sig, now: T0 + 31 * 60 * 1000 })).status, 200);
  assert.equal((await webhook(env, { ...e, storeId: 'STO_other' })).status, 403);
  assert.equal((await webhook(env, { ...e, mode: 'prod' })).status, 403);
  // Routed by the Worker entry point.
  const routed = await worker.fetch(new Request('https://photoanim.net/api/waffo-webhook', {
    method: 'POST', headers: { 'X-Waffo-Signature': signWaffoWebhook(raw, Date.now()) }, body: raw,
  }), env, { waitUntil() {} });
  assert.equal(routed.status, 200);
});

test('order.completed issues 200 credits once; duplicates and short payments grant nothing', async () => {
  const env = makeEnv();
  const co = await checkout(env, 'credits_200');
  const data = {
    orderId: 'ORD_c1', orderStatus: 'completed', buyerEmail: 'buyer@example.com', currency: 'USD',
    orderMetadata: {}, productMetadata: {}, orderMerchantExternalId: co.body.orderId,
    chargedAmount: '4.99', amount: '4.99', total: '4.99', paymentId: 'PAY_c1', paymentStatus: 'succeeded',
  };
  const r1 = await (await webhook(env, evt('order.completed', 'PAY_c1', data))).json();
  assert.equal(r1.fulfilled, true);
  const r2 = await (await webhook(env, evt('order.completed', 'PAY_c1', data))).json();
  assert.equal(r2.duplicate, true);
  const st = await orderStatus(env, co.body.orderId);
  assert.equal(st.paid, true);
  assert.equal(st.creditsBalance, 200);
  assert.equal(env.DB._db.prepare('SELECT COUNT(*) AS n FROM credit_codes').get().n, 1);
  assert.equal(env.DB._db.prepare("SELECT waffo_order_id FROM waffo_payments WHERE payment_id = 'PAY_c1'").get().waffo_order_id, 'ORD_c1');
  const rec = await (await handleCreditsRecover(new Request('https://photoanim.net/api/credits/recover', {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: 'buyer@example.com', paymentId: 'PAY_c1' }),
  }), env)).json();
  assert.equal(rec.creditCode, st.creditCode);

  const co2 = await checkout(env, 'credits_200');
  const short = await (await webhook(env, evt('order.completed', 'PAY_c2', {
    ...data, orderId: 'ORD_c2', paymentId: 'PAY_c2', orderMerchantExternalId: co2.body.orderId, amount: '0.99',
  }))).json();
  assert.equal(short.fulfilled, false);
  assert.equal((await orderStatus(env, co2.body.orderId)).paid, false);

  const unknown = await (await webhook(env, evt('order.completed', 'PAY_c3', { ...data, orderMerchantExternalId: 'ORDER-elsewhere', orderId: 'ORD_c3' }))).json();
  assert.equal(unknown.ignored, 'unknown_order');
});

test('subscription.activated grants Pro until the period end; payment_succeeded is a receipt only', async () => {
  const env = makeEnv();
  const { co, code } = await buyPro(env);
  const cc = env.DB._db.prepare('SELECT * FROM credit_codes WHERE code = ?').get(code);
  assert.equal(cc.subscription_id, 'ORD_pro_1');
  assert.equal(cc.subscription_status, 'active');
  assert.equal(cc.subscription_expires_at, '2027-01-13T00:00:00.000Z');
  const st = await (await handleCreditsStatus(new Request('https://photoanim.net/api/credits/status', { headers: { 'X-Credit-Code': code } }), env, { now: () => T0 })).json();
  assert.equal(st.tier, 'pro_monthly');
  assert.equal(st.limit, 1000);
  assert.equal(st.remaining, 1000);

  // Redelivery of the activation does not create a second code.
  const again = await webhook(env, evt('subscription.activated', 'ORD_pro_1', {
    orderId: 'ORD_pro_1', currency: 'USD', amount: '9.99', orderMerchantExternalId: co.body.orderId,
    currentPeriodStart: '2026-12-12', currentPeriodEnd: '2027-01-12',
  }));
  assert.equal(again.status, 200);
  assert.equal(env.DB._db.prepare('SELECT COUNT(*) AS n FROM credit_codes').get().n, 1);

  const pay = await (await webhook(env, evt('subscription.payment_succeeded', 'PAY_p1', {
    orderId: 'ORD_pro_1', currency: 'USD', amount: '9.99', chargedAmount: '9.99', paymentId: 'PAY_p1',
    orderMerchantExternalId: co.body.orderId, periodNumber: 1,
  }))).json();
  assert.equal(pay.recorded, true);
  assert.equal(pay.matchedOrder, true);
  const after = env.DB._db.prepare('SELECT subscription_expires_at FROM credit_codes WHERE code = ?').get(code);
  assert.equal(after.subscription_expires_at, '2027-01-13T00:00:00.000Z');
  assert.equal(env.DB._db.prepare("SELECT period_number FROM waffo_payments WHERE payment_id = 'PAY_p1'").get().period_number, 1);
  assert.equal(env.DB._db.prepare('SELECT waffo_payment_id FROM orders WHERE id = ?').get(co.body.orderId).waffo_payment_id, 'PAY_p1');
});

test('Pro Monthly: 1,000 conversions per billing period; subscription.renewed starts a new count', async () => {
  const env = makeEnv();
  const { code } = await buyPro(env);
  const ccId = env.DB._db.prepare('SELECT id FROM credit_codes WHERE code = ?').get(code).id;
  env.DB._db.prepare("INSERT INTO pro_usage (id, credit_code_id, used_at, count) VALUES ('u1', ?, '2026-12-12T13:00:00.000Z', 999)").run(ccId);

  const now = Date.parse('2026-12-20T00:00:00Z');
  const over = await convert(env, { code, images: 2, sift: fakeSift(), now });
  assert.equal(over.status, 402);
  const overBody = await over.json();
  assert.equal(overBody.code, 'PRO_MONTHLY_LIMIT_REACHED');
  assert.equal(overBody.remaining, 1);
  const last = await convert(env, { code, images: 1, sift: fakeSift(), now });
  assert.equal(last.status, 200);
  assert.equal((await last.json()).remaining, 0);
  assert.equal((await convert(env, { code, images: 1, sift: fakeSift(), now })).status, 402);

  // Renewal into the next period (Waffo dates): access extended, count starts again.
  const renewNow = Date.parse('2027-01-12T09:00:00Z');
  const renewed = await webhook(env, evt('subscription.renewed', 'ORD_pro_1-renewed-2027-02-12', {
    orderId: 'ORD_pro_1', orderStatus: 'active', currency: 'USD', amount: '9.99', periodNumber: 2,
    billingPeriod: 'monthly', currentPeriodStart: '2027-01-12', currentPeriodEnd: '2027-02-12',
  }), { now: renewNow });
  assert.equal(renewed.status, 200);
  const cc = env.DB._db.prepare('SELECT subscription_expires_at, usage_period_start FROM credit_codes WHERE id = ?').get(ccId);
  assert.equal(cc.subscription_expires_at, '2027-02-13T00:00:00.000Z');
  assert.equal(cc.usage_period_start, '2027-01-12T00:00:00.000Z');
  const fresh = await convert(env, { code, images: 10, sift: fakeSift(), now: renewNow });
  assert.equal(fresh.status, 200);
  assert.equal((await fresh.json()).remaining, 990);

  // An overdue renewal collected on retry (subscription.recovered) restores access after expiry.
  const lateNow = Date.parse('2027-02-14T09:00:00Z');
  assert.equal((await convert(env, { code, images: 1, sift: fakeSift(), now: lateNow })).status, 402);
  const recovered = await webhook(env, evt('subscription.recovered', 'ORD_pro_1-2027-02-14T09:00:00.000Z', {
    orderId: 'ORD_pro_1', orderStatus: 'active', currency: 'USD', amount: '9.99', periodNumber: 3,
    billingPeriod: 'monthly', currentPeriodStart: '2027-02-12', currentPeriodEnd: '2027-03-12',
  }), { now: lateNow });
  assert.equal(recovered.status, 200);
  const back = await convert(env, { code, images: 1, sift: fakeSift(), now: lateNow });
  assert.equal(back.status, 200);
  assert.equal((await back.json()).remaining, 999);

  // A renewal for a subscription not activated here is retried, not dropped.
  const early = await webhook(env, evt('subscription.renewed', 'ORD_unknown-renewed-2027-02-12', {
    orderId: 'ORD_unknown', currentPeriodStart: '2027-01-12', currentPeriodEnd: '2027-02-12',
  }), { now: renewNow });
  assert.equal(early.status, 409);
});

test('subscription.canceled keeps access to the period end, then the code is no longer Pro', async () => {
  const env = makeEnv();
  const { code } = await buyPro(env);
  const r = await webhook(env, evt('subscription.canceled', 'ORD_pro_1', { orderId: 'ORD_pro_1', orderStatus: 'canceled' }));
  assert.equal(r.status, 200);
  const during = await (await handleCreditsStatus(new Request('https://photoanim.net/api/credits/status', { headers: { 'X-Credit-Code': code } }), env, { now: () => T0 })).json();
  assert.equal(during.tier, 'pro_monthly');
  const after = await (await handleCreditsStatus(new Request('https://photoanim.net/api/credits/status', { headers: { 'X-Credit-Code': code } }), env, { now: () => Date.parse('2027-01-14T00:00:00Z') })).json();
  assert.equal(after.tier, 'credits_exhausted');
});

test('review account script: waffotester@gmail.com gets Pro (highest tier) with the 1,000 cap', async () => {
  const env = makeEnv();
  const { sql, code } = buildReviewAccountSql({ email: 'waffotester@gmail.com', expires: '2027-03-31', nowIso: new Date(T0).toISOString() });
  env.DB._db.exec(sql);
  const st = await (await handleCreditsStatus(new Request('https://photoanim.net/api/credits/status', { headers: { 'X-Credit-Code': code } }), env, { now: () => T0 })).json();
  assert.equal(st.tier, 'pro_monthly');
  assert.equal(st.limit, 1000);
  assert.deepEqual(st.features.formats, ALL);
  assert.equal(st.features.batchMax, 10);
  assert.equal(st.features.history, true);
  const conv = await convert(env, { code, images: 2, sift: fakeSift() });
  assert.equal(conv.status, 200);
  assert.equal((await conv.json()).remaining, 998);
  // Second run for the same email cannot create another account.
  assert.throws(() => env.DB._db.exec(buildReviewAccountSql({ email: 'waffotester@gmail.com', expires: '2027-03-31', nowIso: new Date(T0).toISOString() }).sql));
  assert.throws(() => buildReviewAccountSql({ email: 'waffotester@gmail.com', expires: 'soon' }));

  const out = execFileSync(process.execPath, [new URL('../scripts/review-account.mjs', import.meta.url).pathname, '--email', 'waffotester@gmail.com', '--expires', '2099-01-01'], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] });
  assert.match(out, /INSERT INTO credit_codes/);
  assert.doesNotMatch(out, /Review account credit code/);
});

test('Waffo refund.succeeded revokes 200-credit pack (full, partial, split, idempotent, out-of-order, validation)', async () => {
  const env = makeEnv();

  // 1. Out-of-order refund arriving before order.completed -> 409, then succeeds after completion
  const co1 = await checkout(env, 'credits_200');
  const ref1Event = evt('refund.succeeded', 'REF_c1', {
    orderId: 'ORD_ref_1', orderStatus: 'completed', buyerEmail: 'buyer@example.com', currency: 'USD',
    orderMerchantExternalId: co1.body.orderId, paymentId: 'PAY_ref_1',
    refundedAmount: '4.99', amount: '4.99', originalChargedAmount: '4.99', total: '4.99',
    refundStatus: 'succeeded',
  });
  const early = await webhook(env, ref1Event);
  assert.equal(early.status, 409);
  assert.equal((await early.json()).code, 'ORDER_PENDING_PAYMENT');

  // Complete order -> 200 credits granted, user spends 2 credits (198 left)
  const done1 = await webhook(env, evt('order.completed', 'PAY_ref_1', {
    orderId: 'ORD_ref_1', orderStatus: 'completed', buyerEmail: 'buyer@example.com', currency: 'USD',
    orderMerchantExternalId: co1.body.orderId, chargedAmount: '4.99', amount: '4.99', total: '4.99',
    paymentId: 'PAY_ref_1', paymentStatus: 'succeeded',
  }));
  assert.equal(done1.status, 200);
  const st1 = await orderStatus(env, co1.body.orderId);
  assert.equal(st1.paid, true);
  assert.equal(st1.creditsBalance, 200);
  assert.equal((await convert(env, { code: st1.creditCode, images: 2, sift: fakeSift() })).status, 200);

  // Incomplete / wrong-currency refunds rejected with 422 and revoke nothing
  const noAmt = await webhook(env, evt('refund.succeeded', 'REF_c1_bad1', {
    orderId: 'ORD_ref_1', buyerEmail: 'buyer@example.com', currency: 'USD',
    orderMerchantExternalId: co1.body.orderId, paymentId: 'PAY_ref_1',
  }));
  assert.equal(noAmt.status, 422);
  assert.equal((await noAmt.json()).code, 'REFUND_INCOMPLETE_DATA');

  const badCur = await webhook(env, evt('refund.succeeded', 'REF_c1_bad2', {
    orderId: 'ORD_ref_1', buyerEmail: 'buyer@example.com', currency: 'EUR',
    orderMerchantExternalId: co1.body.orderId, paymentId: 'PAY_ref_1', refundedAmount: '4.99',
  }));
  assert.equal(badCur.status, 422);
  assert.equal((await badCur.json()).code, 'REFUND_CURRENCY_MISMATCH');

  // Retry of the earlier full refund succeeds and zeroes remaining credits
  const ref1 = await webhook(env, ref1Event);
  assert.equal(ref1.status, 200);
  const ref1Body = await ref1.json();
  assert.equal(ref1Body.refunded, true);
  assert.equal(ref1Body.duplicate, false);
  assert.equal(ref1Body.partial, false);
  assert.equal(ref1Body.creditsRevoked, 200);

  // Duplicate delivery is idempotent
  const dup1 = await (await webhook(env, ref1Event)).json();
  assert.equal(dup1.duplicate, true);
  assert.equal(dup1.refunded, true);

  // Status, recovery, and convert all reflect revoked credits
  const after1 = await (await handleCreditsStatus(
    new Request('https://photoanim.net/api/credits/status', { headers: { 'X-Credit-Code': st1.creditCode } }), env
  )).json();
  assert.equal(after1.creditsBalance, 0);
  assert.equal(after1.tier, 'credits_exhausted');
  assert.equal((await orderStatus(env, co1.body.orderId)).paid, false);
  assert.equal((await orderStatus(env, co1.body.orderId)).status, 'refunded');
  assert.equal((await convert(env, { code: st1.creditCode, images: 1, sift: fakeSift() })).status, 402);
  const rec1 = await handleCreditsRecover(new Request('https://photoanim.net/api/credits/recover', {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: 'buyer@example.com', paymentId: 'PAY_ref_1' }),
  }), env);
  assert.equal(rec1.status, 404);

  // 2. Split partial refunds: $2.50 then $2.49 on $4.99 order
  const co2 = await checkout(env, 'credits_200');
  await webhook(env, evt('order.completed', 'PAY_ref_2', {
    orderId: 'ORD_ref_2', orderStatus: 'completed', buyerEmail: 'buyer@example.com', currency: 'USD',
    orderMerchantExternalId: co2.body.orderId, chargedAmount: '4.99', amount: '4.99', total: '4.99',
    paymentId: 'PAY_ref_2', paymentStatus: 'succeeded',
  }));
  const st2 = await orderStatus(env, co2.body.orderId);
  const part1 = await (await webhook(env, evt('refund.succeeded', 'REF_c2_p1', {
    orderId: 'ORD_ref_2', buyerEmail: 'buyer@example.com', currency: 'USD',
    orderMerchantExternalId: co2.body.orderId, paymentId: 'PAY_ref_2',
    refundedAmount: '2.50', originalChargedAmount: '4.99',
  }))).json();
  assert.equal(part1.refunded, true);
  assert.equal(part1.partial, true);
  assert.equal(part1.creditsRevoked, 101);
  const st2Mid = await orderStatus(env, co2.body.orderId);
  assert.equal(st2Mid.paid, true);
  assert.equal(st2Mid.status, 'partially_refunded');
  assert.equal(st2Mid.creditsBalance, 99);

  const part2 = await (await webhook(env, evt('refund.succeeded', 'REF_c2_p2', {
    orderId: 'ORD_ref_2', buyerEmail: 'buyer@example.com', currency: 'USD',
    orderMerchantExternalId: co2.body.orderId, paymentId: 'PAY_ref_2',
    refundedAmount: '2.49', originalChargedAmount: '4.99',
  }))).json();
  assert.equal(part2.refunded, true);
  assert.equal(part2.partial, false);
  assert.equal(part2.creditsRevoked, 99);
  assert.equal((await orderStatus(env, co2.body.orderId)).status, 'refunded');
  const after2 = await (await handleCreditsStatus(
    new Request('https://photoanim.net/api/credits/status', { headers: { 'X-Credit-Code': st2.creditCode } }), env
  )).json();
  assert.equal(after2.creditsBalance, 0);

  // Out-of-order refund WITHOUT orderMerchantExternalId arriving before order.completed returns 409
  // without recording a webhook receipt, so retry after fulfillment revokes all 200 credits.
  const co3 = await checkout(env, 'credits_200');
  const oooNoExt = evt('refund.succeeded', 'REF_ooo_no_ext', {
    orderId: 'ORD_ooo_no_ext', buyerEmail: 'buyer@example.com', currency: 'USD',
    paymentId: 'PAY_ooo_no_ext', refundedAmount: '4.99', originalChargedAmount: '4.99',
  });
  const oooRes = await webhook(env, oooNoExt);
  assert.equal(oooRes.status, 409);
  assert.equal((await oooRes.json()).code, 'ORDER_NOT_FOUND_RETRY');
  assert.equal(
    env.DB._db.prepare('SELECT 1 FROM webhook_events WHERE webhook_id = ?').get('waffo:refund.succeeded:REF_ooo_no_ext'),
    undefined
  );
  await webhook(env, evt('order.completed', 'PAY_ooo_no_ext', {
    orderId: 'ORD_ooo_no_ext', orderStatus: 'completed', buyerEmail: 'buyer@example.com', currency: 'USD',
    orderMerchantExternalId: co3.body.orderId, chargedAmount: '4.99', amount: '4.99', total: '4.99',
    paymentId: 'PAY_ooo_no_ext', paymentStatus: 'succeeded',
  }));
  const st3Before = await orderStatus(env, co3.body.orderId);
  assert.equal(st3Before.creditsBalance, 200);
  const oooRetry = await webhook(env, oooNoExt);
  assert.equal(oooRetry.status, 200);
  const oooRetryBody = await oooRetry.json();
  assert.equal(oooRetryBody.duplicate, false);
  assert.equal(oooRetryBody.refunded, true);
  assert.equal(oooRetryBody.creditsRevoked, 200);
  assert.equal((await orderStatus(env, co3.body.orderId)).status, 'refunded');
  const after3 = await (await handleCreditsStatus(
    new Request('https://photoanim.net/api/credits/status', { headers: { 'X-Credit-Code': st3Before.creditCode } }), env
  )).json();
  assert.equal(after3.creditsBalance, 0);

  // POST /api/checkout rejects mismatched expectedMode with 409 CHECKOUT_MODE_CHANGED
  const modeMismatchRes = await handleCheckout(new Request('https://photoanim.net/api/checkout', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ plan: 'credits_200', email: 'buyer@example.com', token: TOKEN, expectedMode: 'live' }),
  }), env, { now: () => T0 });
  assert.equal(modeMismatchRes.status, 409);
  const modeMismatchBody = await modeMismatchRes.json();
  assert.equal(modeMismatchBody.code, 'CHECKOUT_MODE_CHANGED');
  assert.equal(modeMismatchBody.mode, 'test');
});

test('Waffo refund.succeeded revokes Pro Monthly per refunded period without auto-canceling recurring billing', async () => {
  const env = makeEnv();
  const { co, code } = await buyPro(env, { orderId: 'ORD_pro_ref1' });
  const unexpectedFetch = async () => { throw new Error('refund.succeeded must not call Waffo cancel-order'); };

  // Pro works before refund
  assert.equal((await convert(env, { code, images: 1, sift: fakeSift() })).status, 200);

  // Full refund of current period revokes that period atomically without calling Waffo cancel-order;
  // concurrent duplicate deliveries are idempotent (exactly one writes, the other returns duplicate: true).
  const refEvent = evt('refund.succeeded', 'REF_pro_1', {
    orderId: 'ORD_pro_ref1', orderStatus: 'active', buyerEmail: 'buyer@example.com', currency: 'USD',
    paymentId: 'PAY_pro_ref1', periodNumber: 1,
    refundedAmount: '9.99', amount: '9.99', originalChargedAmount: '9.99', total: '9.99',
    refundStatus: 'succeeded',
  });
  const [c1, c2] = await Promise.all([
    webhook(env, refEvent, { fetch: unexpectedFetch }),
    webhook(env, refEvent, { fetch: unexpectedFetch }),
  ]);
  assert.equal(c1.status, 200);
  assert.equal(c2.status, 200);
  const b1 = await c1.json();
  const b2 = await c2.json();
  assert.deepEqual([b1.duplicate, b2.duplicate].sort(), [false, true]);
  const winner = b1.duplicate ? b2 : b1;
  assert.equal(winner.refunded, true);
  assert.equal(winner.subscriptionTerminated, true);
  assert.equal(winner.partial, false);
  assert.equal(env.DB._db.prepare('SELECT COUNT(*) AS n FROM processed_refunds WHERE refund_id = ?').get('waffo:REF_pro_1').n, 1);

  // Access revoked immediately for the refunded period
  const st = await (await handleCreditsStatus(
    new Request('https://photoanim.net/api/credits/status', { headers: { 'X-Credit-Code': code } }), env, { now: () => T0 }
  )).json();
  assert.equal(st.tier, 'credits_exhausted');
  assert.equal(st.subscriptionStatus, 'refunded');
  assert.equal((await convert(env, { code, images: 1, sift: fakeSift() })).status, 402);
  assert.equal((await orderStatus(env, co.body.orderId)).paid, false);
  assert.equal((await orderStatus(env, co.body.orderId)).status, 'refunded');

  // Because Waffo refunds do not cancel recurring billing, a subsequent paid renewal activates the new period
  const nextRenew = await webhook(env, evt('subscription.renewed', 'ORD_pro_ref1-renewed-2027-02-12', {
    orderId: 'ORD_pro_ref1', orderStatus: 'active', currency: 'USD', amount: '9.99', periodNumber: 2,
    currentPeriodStart: '2027-01-12', currentPeriodEnd: '2027-02-12',
  }), { now: Date.parse('2027-01-12T09:00:00Z') });
  assert.equal(nextRenew.status, 200);
  assert.equal((await nextRenew.json()).renewed, true);
  assert.equal(env.DB._db.prepare('SELECT subscription_status FROM credit_codes WHERE code = ?').get(code).subscription_status, 'active');

  // Incomplete or invalid refund payload returns 422 without revoking active Pro access
  const pro2 = await buyPro(env, { orderId: 'ORD_pro_ref2' });
  const incRes = await webhook(env, evt('refund.succeeded', 'REF_pro_2_inc', {
    orderId: 'ORD_pro_ref2', buyerEmail: 'buyer@example.com', currency: 'USD',
  }), { fetch: unexpectedFetch });
  assert.equal(incRes.status, 422);
  const incBody = await incRes.json();
  assert.equal(incBody.localTerminated, false);
  assert.equal(incBody.accountingPending, true);
  assert.equal(env.DB._db.prepare('SELECT subscription_status FROM credit_codes WHERE code = ?').get(pro2.code).subscription_status, 'active');

  // Partial refunds across two separate Pro billing periods are tracked per payment, never combined against one charge;
  // neither a historical partial refund nor a current-period partial refund revokes the whole Pro period until fully refunded.
  const pro3 = await buyPro(env, { orderId: 'ORD_pro_ref3' });
  await webhook(env, evt('subscription.payment_succeeded', 'PAY_pro3_p1', {
    orderId: 'ORD_pro_ref3', paymentId: 'PAY_pro3_p1', periodNumber: 1,
    currency: 'USD', amount: '9.99', chargedAmount: '9.99',
  }));
  await webhook(env, evt('subscription.payment_succeeded', 'PAY_pro3_p2', {
    orderId: 'ORD_pro_ref3', paymentId: 'PAY_pro3_p2', periodNumber: 2,
    currency: 'USD', amount: '9.99', chargedAmount: '9.99',
  }));
  await webhook(env, evt('subscription.renewed', 'ORD_pro_ref3-renewed-2027-02-12', {
    orderId: 'ORD_pro_ref3', orderStatus: 'active', currency: 'USD', amount: '9.99', periodNumber: 2,
    currentPeriodStart: '2027-01-12', currentPeriodEnd: '2027-02-12',
  }), { now: Date.parse('2027-01-12T09:00:00Z') });
  const p1Ref = await (await webhook(env, evt('refund.succeeded', 'REF_pro3_p1', {
    orderId: 'ORD_pro_ref3', paymentId: 'PAY_pro3_p1', periodNumber: 1,
    currency: 'USD', refundedAmount: '5.00', originalChargedAmount: '9.99',
  }), { fetch: unexpectedFetch })).json();
  assert.equal(p1Ref.refunded, true);
  assert.equal(p1Ref.partial, true);
  assert.equal(p1Ref.historicalPeriod, true);
  assert.equal(p1Ref.subscriptionTerminated, false);
  assert.equal(env.DB._db.prepare('SELECT subscription_status FROM credit_codes WHERE code = ?').get(pro3.code).subscription_status, 'active');

  // Partial refund ($5.00 / $9.99) on current period 2 keeps Pro active; remaining $4.99 full refund revokes period 2
  const p2Part = await (await webhook(env, evt('refund.succeeded', 'REF_pro3_p2_a', {
    orderId: 'ORD_pro_ref3', paymentId: 'PAY_pro3_p2', periodNumber: 2,
    currency: 'USD', refundedAmount: '5.00', originalChargedAmount: '9.99',
  }), { fetch: unexpectedFetch })).json();
  assert.equal(p2Part.refunded, true);
  assert.equal(p2Part.partial, true);
  assert.equal(p2Part.historicalPeriod, false);
  assert.equal(p2Part.subscriptionTerminated, false);
  assert.equal(env.DB._db.prepare('SELECT subscription_status FROM credit_codes WHERE code = ?').get(pro3.code).subscription_status, 'active');

  const sp1 = env.DB._db.prepare('SELECT status, refunded_amount_cents FROM subscription_payments WHERE dodo_payment_id = ?').get('waffo:PAY_pro3_p1');
  const sp2Mid = env.DB._db.prepare('SELECT status, refunded_amount_cents FROM subscription_payments WHERE dodo_payment_id = ?').get('waffo:PAY_pro3_p2');
  assert.deepEqual({ ...sp1 }, { status: 'partially_refunded', refunded_amount_cents: 500 });
  assert.deepEqual({ ...sp2Mid }, { status: 'partially_refunded', refunded_amount_cents: 500 });
  const ord3 = env.DB._db.prepare('SELECT status, refunded_amount_cents FROM orders WHERE id = ?').get(pro3.co.body.orderId);
  assert.deepEqual({ ...ord3 }, { status: 'partially_refunded', refunded_amount_cents: 500 });
  const sumRef = env.DB._db.prepare('SELECT SUM(amount_cents) AS total FROM processed_refunds WHERE order_id = ?').get(pro3.co.body.orderId);
  assert.equal(sumRef.total, 1000);

  const p2Rest = await (await webhook(env, evt('refund.succeeded', 'REF_pro3_p2_b', {
    orderId: 'ORD_pro_ref3', paymentId: 'PAY_pro3_p2', periodNumber: 2,
    currency: 'USD', refundedAmount: '4.99', originalChargedAmount: '9.99',
  }), { fetch: unexpectedFetch })).json();
  assert.equal(p2Rest.refunded, true);
  assert.equal(p2Rest.partial, false);
  assert.equal(p2Rest.subscriptionTerminated, true);
  assert.equal(env.DB._db.prepare('SELECT subscription_status FROM credit_codes WHERE code = ?').get(pro3.code).subscription_status, 'refunded');

  // Renewal webhook arriving before its payment receipt still marks prior-period refund as historical
  const pro4 = await buyPro(env, { orderId: 'ORD_pro_ref4' });
  await webhook(env, evt('subscription.renewed', 'ORD_pro_ref4-renewed-2027-02-12', {
    orderId: 'ORD_pro_ref4', orderStatus: 'active', currency: 'USD', amount: '9.99', periodNumber: 2,
    currentPeriodStart: '2027-01-12', currentPeriodEnd: '2027-02-12',
  }), { now: Date.parse('2027-01-12T09:00:00Z') });
  const p4Ref = await (await webhook(env, evt('refund.succeeded', 'REF_pro4_p1', {
    orderId: 'ORD_pro_ref4', paymentId: 'PAY_pro4_p1', periodNumber: 1,
    currency: 'USD', refundedAmount: '9.99', originalChargedAmount: '9.99',
  }), { fetch: unexpectedFetch })).json();
  assert.equal(p4Ref.historicalPeriod, true);
  assert.equal(p4Ref.subscriptionTerminated, false);
  assert.equal(env.DB._db.prepare('SELECT subscription_status FROM credit_codes WHERE code = ?').get(pro4.code).subscription_status, 'active');
  // Full refund of historical period 1 must not block recovering the active Pro code
  const recPro4 = await (await handleCreditsRecover(new Request('https://photoanim.net/api/credits/recover', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: 'buyer@example.com', orderId: pro4.co.body.orderId }),
  }), env)).json();
  assert.equal(recPro4.recovered, true);
  assert.equal(recPro4.creditCode, pro4.code);

  // Renewal payment receipt arriving when order.waffo_payment_id is still NULL must not claim the initial order slot
  const pro5 = await buyPro(env, { orderId: 'ORD_pro_ref5' });
  await webhook(env, evt('subscription.payment_succeeded', 'PAY_pro5_p2', {
    orderId: 'ORD_pro_ref5', paymentId: 'PAY_pro5_p2', periodNumber: 2,
    currency: 'USD', amount: '9.99', chargedAmount: '9.99',
  }));
  assert.equal(env.DB._db.prepare('SELECT waffo_payment_id FROM orders WHERE id = ?').get(pro5.co.body.orderId).waffo_payment_id, null);
  const p5Ref = await (await webhook(env, evt('refund.succeeded', 'REF_pro5_p2', {
    orderId: 'ORD_pro_ref5', paymentId: 'PAY_pro5_p2', periodNumber: 2,
    currency: 'USD', refundedAmount: '9.99', originalChargedAmount: '9.99',
  }), { fetch: unexpectedFetch })).json();
  assert.equal(p5Ref.refunded, true);
  // Period 2 was not activated by subscription.renewed yet, so active Period 1 must stay active
  assert.equal(p5Ref.subscriptionTerminated, false);
  assert.equal(env.DB._db.prepare('SELECT subscription_status FROM credit_codes WHERE code = ?').get(pro5.code).subscription_status, 'active');
  assert.equal(env.DB._db.prepare('SELECT refunded_amount_cents FROM orders WHERE id = ?').get(pro5.co.body.orderId).refunded_amount_cents, 0);

  // Delayed subscription.renewed for the SAME already-refunded period 2 must NOT open Period 2 access,
  // while a genuinely new paid period 3 renewal advances active Pro access.
  const delayedSame = await webhook(env, evt('subscription.renewed', 'ORD_pro_ref5-renewed-2027-02-12', {
    orderId: 'ORD_pro_ref5', orderStatus: 'active', currency: 'USD', amount: '9.99', periodNumber: 2,
    currentPeriodStart: '2027-01-12', currentPeriodEnd: '2027-02-12',
  }), { now: Date.parse('2027-01-12T09:00:00Z') });
  assert.equal(delayedSame.status, 200);
  assert.equal((await delayedSame.json()).ignored, 'period_already_refunded');
  assert.equal(env.DB._db.prepare('SELECT subscription_period_number FROM credit_codes WHERE code = ?').get(pro5.code).subscription_period_number, 1);

  const period3Renew = await webhook(env, evt('subscription.renewed', 'ORD_pro_ref5-renewed-2027-03-12', {
    orderId: 'ORD_pro_ref5', orderStatus: 'active', currency: 'USD', amount: '9.99', periodNumber: 3,
    currentPeriodStart: '2027-02-12', currentPeriodEnd: '2027-03-12',
  }), { now: Date.parse('2027-02-12T09:00:00Z') });
  assert.equal(period3Renew.status, 200);
  assert.equal((await period3Renew.json()).renewed, true);
  assert.equal(env.DB._db.prepare('SELECT subscription_status FROM credit_codes WHERE code = ?').get(pro5.code).subscription_status, 'active');

  // Currency-mismatched refund arriving before payment receipt returns 422 without seeding subscription_payments,
  // so the later authoritative USD 9.99 payment receipt records the exact principal.
  const wrongCur = await webhook(env, evt('refund.succeeded', 'REF_pro5_p3_eur', {
    orderId: 'ORD_pro_ref5', paymentId: 'PAY_pro5_p3', periodNumber: 3,
    currency: 'EUR', refundedAmount: '2.00', originalChargedAmount: '2.00',
  }), { fetch: unexpectedFetch });
  assert.equal(wrongCur.status, 422);
  assert.equal((await wrongCur.json()).code, 'REFUND_CURRENCY_MISMATCH');
  assert.equal(env.DB._db.prepare('SELECT * FROM subscription_payments WHERE dodo_payment_id = ?').get('waffo:PAY_pro5_p3'), undefined);
  await webhook(env, evt('subscription.payment_succeeded', 'PAY_pro5_p3', {
    orderId: 'ORD_pro_ref5', paymentId: 'PAY_pro5_p3', periodNumber: 3,
    currency: 'USD', amount: '9.99', chargedAmount: '9.99',
  }));
  const sp3 = env.DB._db.prepare('SELECT amount_cents, currency, status FROM subscription_payments WHERE dodo_payment_id = ?').get('waffo:PAY_pro5_p3');
  assert.deepEqual({ ...sp3 }, { amount_cents: 999, currency: 'USD', status: 'paid' });

  // Interleaving concurrency test 1: Period 2 renewal replay reads 'active', pauses before UPDATE credit_codes,
  // Period 2 full refund commits in between, then replay resumes -> atomic WHERE guard blocks reopening Pro.
  const pro6 = await buyPro(env, { orderId: 'ORD_pro_ref6' });
  const p6RenewEvt = evt('subscription.renewed', 'ORD_pro_ref6-renewed-2027-02-12', {
    orderId: 'ORD_pro_ref6', orderStatus: 'active', currency: 'USD', amount: '9.99', periodNumber: 2,
    currentPeriodStart: '2027-01-12', currentPeriodEnd: '2027-02-12',
  });
  await webhook(env, p6RenewEvt, { now: Date.parse('2027-01-12T09:00:00Z') });
  let releaseReplayUpdate;
  let replayPaused;
  const replayPausedPromise = new Promise(r => { replayPaused = r; });
  const replayGate = new Promise(r => { releaseReplayUpdate = r; });
  const pausedReplayDb = {
    _db: env.DB._db,
    batch: stmts => env.DB.batch(stmts),
    prepare(sql) {
      const stmt = env.DB.prepare(sql);
      if (/UPDATE credit_codes\s+SET subscription_status = 'active'/i.test(sql)) {
        const origBind = stmt.bind.bind(stmt);
        stmt.bind = (...args) => {
          const bound = origBind(...args);
          const origRun = bound.run.bind(bound);
          bound.run = async () => { replayPaused(); await replayGate; return origRun(); };
          return bound;
        };
      }
      return stmt;
    },
  };
  const replayPromise = webhook({ ...env, DB: pausedReplayDb }, p6RenewEvt, { now: Date.parse('2027-01-12T09:01:00Z') });
  await replayPausedPromise;
  const p6Ref = await (await webhook(env, evt('refund.succeeded', 'REF_pro6_p2', {
    orderId: 'ORD_pro_ref6', paymentId: 'PAY_pro6_p2', periodNumber: 2,
    currency: 'USD', refundedAmount: '9.99', originalChargedAmount: '9.99',
  }), { fetch: unexpectedFetch })).json();
  assert.equal(p6Ref.subscriptionTerminated, true);
  releaseReplayUpdate();
  const replayRes = await (await replayPromise).json();
  assert.equal(replayRes.ignored, 'period_already_refunded');
  assert.equal(env.DB._db.prepare('SELECT subscription_status FROM credit_codes WHERE code = ?').get(pro6.code).subscription_status, 'refunded');

  // Interleaving concurrency test 2: Period 2 refund evaluates as current period, pauses before DB.batch,
  // Period 3 renewal commits in between, then Period 2 refund resumes -> atomic WHERE guard preserves Period 3 Pro.
  const pro7 = await buyPro(env, { orderId: 'ORD_pro_ref7' });
  await webhook(env, evt('subscription.renewed', 'ORD_pro_ref7-renewed-2027-02-12', {
    orderId: 'ORD_pro_ref7', orderStatus: 'active', currency: 'USD', amount: '9.99', periodNumber: 2,
    currentPeriodStart: '2027-01-12', currentPeriodEnd: '2027-02-12',
  }), { now: Date.parse('2027-01-12T09:00:00Z') });
  let releaseRefundBatch;
  let refundPaused;
  const refundPausedPromise = new Promise(r => { refundPaused = r; });
  const refundGate = new Promise(r => { releaseRefundBatch = r; });
  const pausedRefundDb = {
    _db: env.DB._db,
    prepare: sql => env.DB.prepare(sql),
    async batch(stmts) {
      refundPaused();
      await refundGate;
      return env.DB.batch(stmts);
    },
  };
  const p7RefPromise = webhook({ ...env, DB: pausedRefundDb }, evt('refund.succeeded', 'REF_pro7_p2', {
    orderId: 'ORD_pro_ref7', paymentId: 'PAY_pro7_p2', periodNumber: 2,
    currency: 'USD', refundedAmount: '9.99', originalChargedAmount: '9.99',
  }), { fetch: unexpectedFetch });
  await refundPausedPromise;
  const p7Renew3 = await (await webhook(env, evt('subscription.renewed', 'ORD_pro_ref7-renewed-2027-03-12', {
    orderId: 'ORD_pro_ref7', orderStatus: 'active', currency: 'USD', amount: '9.99', periodNumber: 3,
    currentPeriodStart: '2027-02-12', currentPeriodEnd: '2027-03-12',
  }), { now: Date.parse('2027-02-12T09:00:00Z') })).json();
  assert.equal(p7Renew3.renewed, true);
  releaseRefundBatch();
  const p7RefRes = await (await p7RefPromise).json();
  assert.equal(p7RefRes.refunded, true);
  assert.equal(p7RefRes.subscriptionTerminated, false);
  assert.equal(p7RefRes.historicalPeriod, true);
  const p7Row = env.DB._db.prepare('SELECT subscription_status, subscription_expires_at FROM credit_codes WHERE code = ?').get(pro7.code);
  assert.equal(p7Row.subscription_status, 'active');
  assert.equal(p7Row.subscription_expires_at, '2027-03-13T00:00:00.000Z');

  // Interleaving concurrency test 3: Period 2 refund arrives before Period 2's first subscription.renewed,
  // pauses before DB.batch, Period 2's first subscription.renewed commits in between, then Period 2 refund resumes
  // -> must still revoke Period 2 (same period, not historical) rather than leaving Pro active.
  const pro8 = await buyPro(env, { orderId: 'ORD_pro_ref8' });
  let releaseSameBatch;
  let samePaused;
  const samePausedPromise = new Promise(r => { samePaused = r; });
  const sameGate = new Promise(r => { releaseSameBatch = r; });
  const pausedSameDb = {
    _db: env.DB._db,
    prepare: sql => env.DB.prepare(sql),
    async batch(stmts) {
      samePaused();
      await sameGate;
      return env.DB.batch(stmts);
    },
  };
  const p8RefPromise = webhook({ ...env, DB: pausedSameDb }, evt('refund.succeeded', 'REF_pro8_p2', {
    orderId: 'ORD_pro_ref8', paymentId: 'PAY_pro8_p2', periodNumber: 2,
    currency: 'USD', refundedAmount: '9.99', originalChargedAmount: '9.99',
  }), { fetch: unexpectedFetch });
  await samePausedPromise;
  const p8Renew2 = await (await webhook(env, evt('subscription.renewed', 'ORD_pro_ref8-renewed-2027-02-12', {
    orderId: 'ORD_pro_ref8', orderStatus: 'active', currency: 'USD', amount: '9.99', periodNumber: 2,
    currentPeriodStart: '2027-01-12', currentPeriodEnd: '2027-02-12',
  }), { now: Date.parse('2027-01-12T09:00:00Z') })).json();
  assert.equal(p8Renew2.renewed, true);
  releaseSameBatch();
  const p8RefRes = await (await p8RefPromise).json();
  assert.equal(p8RefRes.refunded, true);
  assert.equal(p8RefRes.subscriptionTerminated, true);
  assert.equal(p8RefRes.historicalPeriod, false);
  assert.equal(env.DB._db.prepare('SELECT subscription_status FROM credit_codes WHERE code = ?').get(pro8.code).subscription_status, 'refunded');

  // Interleaving concurrency test 4: Period 3 refund pauses before DB.batch while Period 4 renewal commits
  // -> atomic DB.batch period check sees period 4 in webhook_events and preserves Period 4 Pro.
  const pro9 = await buyPro(env, { orderId: 'ORD_pro_ref9' });
  await webhook(env, evt('subscription.renewed', 'ORD_pro_ref9-renewed-2027-03-12', {
    orderId: 'ORD_pro_ref9', orderStatus: 'active', currency: 'USD', amount: '9.99', periodNumber: 3,
    currentPeriodStart: '2027-02-12', currentPeriodEnd: '2027-03-12',
  }), { now: Date.parse('2027-02-12T09:00:00Z') });
  let releaseP9Batch;
  let p9Paused;
  const p9PausedPromise = new Promise(r => { p9Paused = r; });
  const p9Gate = new Promise(r => { releaseP9Batch = r; });
  const pausedP9Db = {
    _db: env.DB._db,
    prepare: sql => env.DB.prepare(sql),
    async batch(stmts) { p9Paused(); await p9Gate; return env.DB.batch(stmts); },
  };
  const p9RefPromise = webhook({ ...env, DB: pausedP9Db }, evt('refund.succeeded', 'REF_pro9_p3', {
    orderId: 'ORD_pro_ref9', paymentId: 'PAY_pro9_p3', periodNumber: 3,
    currency: 'USD', refundedAmount: '9.99', originalChargedAmount: '9.99',
  }), { fetch: unexpectedFetch });
  await p9PausedPromise;
  await webhook(env, evt('subscription.renewed', 'ORD_pro_ref9-renewed-2027-04-12', {
    orderId: 'ORD_pro_ref9', orderStatus: 'active', currency: 'USD', amount: '9.99', periodNumber: 4,
    currentPeriodStart: '2027-03-12', currentPeriodEnd: '2027-04-12',
  }), { now: Date.parse('2027-03-12T09:00:00Z') });
  releaseP9Batch();
  const p9RefRes = await (await p9RefPromise).json();
  assert.equal(p9RefRes.refunded, true);
  assert.equal(p9RefRes.subscriptionTerminated, false);
  assert.equal(p9RefRes.historicalPeriod, true);
  const p9Row = env.DB._db.prepare('SELECT subscription_status, subscription_expires_at FROM credit_codes WHERE code = ?').get(pro9.code);
  assert.equal(p9Row.subscription_status, 'active');
  assert.equal(p9Row.subscription_expires_at, '2027-04-13T00:00:00.000Z');

  // QA Case 1: Period 4 payment receipt arrives BEFORE Period 4 subscription.renewed while Period 3 is active.
  // A full refund of Period 3 MUST still revoke active Period 3 (receipt alone never activates Period 4).
  const pro10 = await buyPro(env, { orderId: 'ORD_pro_ref10' });
  await webhook(env, evt('subscription.renewed', 'ORD_pro_ref10-renewed-2027-03-12', {
    orderId: 'ORD_pro_ref10', orderStatus: 'active', currency: 'USD', amount: '9.99', periodNumber: 3,
    currentPeriodStart: '2027-02-12', currentPeriodEnd: '2027-03-12',
  }), { now: Date.parse('2027-02-12T09:00:00Z') });
  await webhook(env, evt('subscription.payment_succeeded', 'PAY_pro10_p4_evt', {
    orderId: 'ORD_pro_ref10', paymentId: 'PAY_pro10_p4', periodNumber: 4, currency: 'USD', amount: '9.99',
  }));
  const p10Ref3 = await (await webhook(env, evt('refund.succeeded', 'REF_pro10_p3', {
    orderId: 'ORD_pro_ref10', paymentId: 'PAY_pro10_p3', periodNumber: 3,
    currency: 'USD', refundedAmount: '9.99', originalChargedAmount: '9.99',
  }), { fetch: unexpectedFetch })).json();
  assert.equal(p10Ref3.refunded, true);
  assert.equal(p10Ref3.subscriptionTerminated, true);
  assert.equal(p10Ref3.historicalPeriod, false);
  assert.equal(env.DB._db.prepare('SELECT subscription_status FROM credit_codes WHERE code = ?').get(pro10.code).subscription_status, 'refunded');

  // QA Case 2: Period 4 payment receipt AND Period 4 full refund arrive BEFORE Period 4 subscription.renewed
  // while Period 3 is still active -> Period 3 MUST stay active, and late Period 4 renewal is blocked.
  const pro11 = await buyPro(env, { orderId: 'ORD_pro_ref11' });
  await webhook(env, evt('subscription.renewed', 'ORD_pro_ref11-renewed-2027-03-12', {
    orderId: 'ORD_pro_ref11', orderStatus: 'active', currency: 'USD', amount: '9.99', periodNumber: 3,
    currentPeriodStart: '2027-02-12', currentPeriodEnd: '2027-03-12',
  }), { now: Date.parse('2027-02-12T09:00:00Z') });
  await webhook(env, evt('subscription.payment_succeeded', 'PAY_pro11_p4_evt', {
    orderId: 'ORD_pro_ref11', paymentId: 'PAY_pro11_p4', periodNumber: 4, currency: 'USD', amount: '9.99',
  }));
  const p11Ref4 = await (await webhook(env, evt('refund.succeeded', 'REF_pro11_p4', {
    orderId: 'ORD_pro_ref11', paymentId: 'PAY_pro11_p4', periodNumber: 4,
    currency: 'USD', refundedAmount: '9.99', originalChargedAmount: '9.99',
  }), { fetch: unexpectedFetch })).json();
  assert.equal(p11Ref4.refunded, true);
  assert.equal(p11Ref4.subscriptionTerminated, false);
  assert.equal(p11Ref4.historicalPeriod, false);
  assert.equal(env.DB._db.prepare('SELECT subscription_status FROM credit_codes WHERE code = ?').get(pro11.code).subscription_status, 'active');
  // When Period 4's subscription.renewed eventually arrives, Period 4 was already refunded so it must not open.
  const p11LateRenew4 = await (await webhook(env, evt('subscription.renewed', 'ORD_pro_ref11-renewed-2027-04-12', {
    orderId: 'ORD_pro_ref11', orderStatus: 'active', currency: 'USD', amount: '9.99', periodNumber: 4,
    currentPeriodStart: '2027-03-12', currentPeriodEnd: '2027-04-12',
  }), { now: Date.parse('2027-03-12T09:00:00Z') })).json();
  assert.equal(p11LateRenew4.ignored, 'period_already_refunded');
  assert.equal(env.DB._db.prepare('SELECT subscription_status, subscription_expires_at FROM credit_codes WHERE code = ?').get(pro11.code).subscription_expires_at, '2027-03-13T00:00:00.000Z');

  // Mid-transaction failure atomicity test: inject a failing statement AFTER stmts[0] inside the SQLite
  // transaction so stmts[0] executes and rolls back -> neither subscription_payments (no paid/0 placeholder),
  // processed_refunds, webhook_events, nor credit_codes is committed, and Waffo's retry succeeds cleanly.
  const pro12 = await buyPro(env, { orderId: 'ORD_pro_ref12' });
  const midFailBatchDb = {
    _db: env.DB._db,
    prepare: sql => env.DB.prepare(sql),
    async batch(stmts) {
      return env.DB.batch([
        stmts[0],
        env.DB.prepare('SELECT nonexistent_column_to_trigger_mid_tx_rollback FROM credit_codes'),
        ...stmts.slice(1),
      ]);
    },
  };
  const p12Evt = evt('refund.succeeded', 'REF_pro12_p1', {
    orderId: 'ORD_pro_ref12', paymentId: 'PAY_pro12_p1', periodNumber: 1,
    currency: 'USD', refundedAmount: '9.99', originalChargedAmount: '9.99',
  });
  await assert.rejects(() => webhook({ ...env, DB: midFailBatchDb }, p12Evt, { fetch: unexpectedFetch }), /no such column/i);
  assert.equal(env.DB._db.prepare('SELECT 1 FROM subscription_payments WHERE dodo_payment_id = ?').get('waffo:PAY_pro12_p1'), undefined);
  assert.equal(env.DB._db.prepare('SELECT 1 FROM processed_refunds WHERE refund_id = ?').get('waffo:REF_pro12_p1'), undefined);
  assert.equal(env.DB._db.prepare('SELECT subscription_status FROM credit_codes WHERE code = ?').get(pro12.code).subscription_status, 'active');
  const p12Retry = await (await webhook(env, p12Evt, { fetch: unexpectedFetch })).json();
  assert.equal(p12Retry.duplicate, false);
  assert.equal(p12Retry.refunded, true);
  assert.equal(p12Retry.subscriptionTerminated, true);
  assert.equal(env.DB._db.prepare('SELECT subscription_status FROM credit_codes WHERE code = ?').get(pro12.code).subscription_status, 'refunded');

  // QA Round 8 Case 1: Period 4 full refund arrives BEFORE BOTH Period 4 payment_succeeded AND Period 4
  // subscription.renewed while Period 3 is active -> Period 3 stays active, and late Period 4 renewal
  // is atomically rejected (does NOT depend on payment_succeeded arriving first).
  const pro13 = await buyPro(env, { orderId: 'ORD_pro_ref13' });
  await webhook(env, evt('subscription.renewed', 'ORD_pro_ref13-renewed-2027-03-12', {
    orderId: 'ORD_pro_ref13', orderStatus: 'active', currency: 'USD', amount: '9.99', periodNumber: 3,
    currentPeriodStart: '2027-02-12', currentPeriodEnd: '2027-03-12',
  }), { now: Date.parse('2027-02-12T09:00:00Z') });
  const p13Ref4 = await (await webhook(env, evt('refund.succeeded', 'REF_pro13_p4', {
    orderId: 'ORD_pro_ref13', paymentId: 'PAY_pro13_p4', periodNumber: 4,
    currency: 'USD', refundedAmount: '9.99', originalChargedAmount: '9.99',
  }), { fetch: unexpectedFetch })).json();
  assert.equal(p13Ref4.refunded, true);
  assert.equal(p13Ref4.subscriptionTerminated, false);
  assert.equal(env.DB._db.prepare('SELECT subscription_status, subscription_period_number FROM credit_codes WHERE code = ?').get(pro13.code).subscription_status, 'active');
  const p13LateRenew4 = await (await webhook(env, evt('subscription.renewed', 'ORD_pro_ref13-renewed-2027-04-12', {
    orderId: 'ORD_pro_ref13', orderStatus: 'active', currency: 'USD', amount: '9.99', periodNumber: 4,
    currentPeriodStart: '2027-03-12', currentPeriodEnd: '2027-04-12',
  }), { now: Date.parse('2027-03-12T09:00:00Z') })).json();
  assert.equal(p13LateRenew4.ignored, 'period_already_refunded');
  assert.equal(env.DB._db.prepare('SELECT subscription_period_number, subscription_expires_at FROM credit_codes WHERE code = ?').get(pro13.code).subscription_period_number, 3);

  // QA Round 9 Case 1 + Devin Review #1/#2:
  // (a) A failed/unapplied Period 4 renewal webhook in webhook_events must NOT cause 0002 backfill or
  //     runtime lookup to mislabel an active Period 3 row as Period 4 (matched by usage_period_start).
  // (b) After an unnumbered Period 3 renewal, a replayed older Period 2 renewal must NOT overwrite
  //     subscription_period_number to 2 while usage_period_start stays at Period 3.
  const pro14 = await buyPro(env, { orderId: 'ORD_pro_ref14' });
  await webhook(env, evt('subscription.renewed', 'ORD_pro_ref14-p2', {
    orderId: 'ORD_pro_ref14', orderStatus: 'active', currency: 'USD', amount: '9.99', periodNumber: 2,
    currentPeriodStart: '2027-01-12', currentPeriodEnd: '2027-02-12',
  }), { now: Date.parse('2027-01-12T09:00:00Z') });
  await webhook(env, evt('subscription.renewed', 'ORD_pro_ref14-p3-nopn', {
    orderId: 'ORD_pro_ref14', orderStatus: 'active', currency: 'USD', amount: '9.99',
    currentPeriodStart: '2027-02-12', currentPeriodEnd: '2027-03-12',
  }), { now: Date.parse('2027-02-12T09:00:00Z') });
  assert.equal(env.DB._db.prepare('SELECT subscription_period_number FROM credit_codes WHERE code = ?').get(pro14.code).subscription_period_number, null);
  // Replayed older Period 2 renewal must NOT overwrite subscription_period_number to 2.
  await webhook(env, evt('subscription.renewed', 'ORD_pro_ref14-p2-replay', {
    orderId: 'ORD_pro_ref14', orderStatus: 'active', currency: 'USD', amount: '9.99', periodNumber: 2,
    currentPeriodStart: '2027-01-12', currentPeriodEnd: '2027-02-12',
  }), { now: Date.parse('2027-02-13T09:00:00Z') });
  assert.equal(env.DB._db.prepare('SELECT subscription_period_number FROM credit_codes WHERE code = ?').get(pro14.code).subscription_period_number, null);
  // QA Round 12/13: Same-start replay (even when currentPeriodEnd is 1 day later) with periodNumber: 4
  // may extend subscription_expires_at, but must NOT overwrite subscription_period_number from NULL to 4
  // or bypass pending_refund_reviews on a subsequent full refund.
  await webhook(env, evt('subscription.renewed', 'ORD_pro_ref14-p3-same-dates-pn4', {
    orderId: 'ORD_pro_ref14', orderStatus: 'active', currency: 'USD', amount: '9.99', periodNumber: 4,
    currentPeriodStart: '2027-02-12', currentPeriodEnd: '2027-03-13',
  }), { now: Date.parse('2027-02-14T09:00:00Z') });
  assert.equal(env.DB._db.prepare('SELECT subscription_period_number FROM credit_codes WHERE code = ?').get(pro14.code).subscription_period_number, null);
  assert.equal(env.DB._db.prepare('SELECT subscription_expires_at FROM credit_codes WHERE code = ?').get(pro14.code).subscription_expires_at, '2027-03-14T00:00:00.000Z');
  const p14FullAfterExt = await (await webhook(env, evt('refund.succeeded', 'REF_pro14_after_ext_p3', {
    orderId: 'ORD_pro_ref14', paymentId: 'PAY_pro14_p3_ext', periodNumber: 3,
    currency: 'USD', refundedAmount: '9.99', originalChargedAmount: '9.99',
  }, { timestamp: '2027-02-15T00:00:00Z' }), { fetch: unexpectedFetch })).json();
  assert.equal(p14FullAfterExt.manualReviewRequired, true);
  assert.equal(p14FullAfterExt.reason, 'subscription_period_unknown');
  assert.equal(p14FullAfterExt.subscriptionTerminated, false);
  assert.equal(env.DB._db.prepare('SELECT subscription_status FROM credit_codes WHERE code = ?').get(pro14.code).subscription_status, 'active');

  // QA Round 10 Case 1+2: Indeterminate Pro refunds (no periodNumber + no confirmed paymentId period
  // mapping, OR active subscription with NULL subscription_period_number for non-Period-1 refund)
  // MUST NOT guess or auto-revoke: persist atomically in pending_refund_reviews, return 200, keep Pro active.
  const p14Ref1 = await (await webhook(env, evt('refund.succeeded', 'REF_pro14_p1', {
    orderId: 'ORD_pro_ref14', paymentId: 'PAY_pro14_p1', periodNumber: 1,
    currency: 'USD', refundedAmount: '9.99', originalChargedAmount: '9.99',
  }, { timestamp: '2027-02-15T00:00:00Z' }), { fetch: unexpectedFetch })).json();
  assert.equal(p14Ref1.refunded, true);
  assert.equal(p14Ref1.historicalPeriod, true);
  assert.equal(p14Ref1.subscriptionTerminated, false);
  assert.equal(env.DB._db.prepare('SELECT subscription_status FROM credit_codes WHERE code = ?').get(pro14.code).subscription_status, 'active');

  const p14ManualEvt = evt('refund.succeeded', 'REF_pro14_manual', {
    orderId: 'ORD_pro_ref14', paymentId: 'PAY_pro14_p3',
    currency: 'USD', refundedAmount: '9.99', originalChargedAmount: '9.99',
  }, { timestamp: '2027-02-16T00:00:00Z' });
  const p14ManualRes = await webhook(env, p14ManualEvt, { fetch: unexpectedFetch });
  assert.equal(p14ManualRes.status, 200);
  const p14ManualBody = await p14ManualRes.json();
  assert.equal(p14ManualBody.manualReviewRequired, true);
  assert.equal(p14ManualBody.reason, 'refund_period_unknown');
  assert.equal(p14ManualBody.subscriptionTerminated, false);
  assert.equal(env.DB._db.prepare('SELECT subscription_status FROM credit_codes WHERE code = ?').get(pro14.code).subscription_status, 'active');
  const reviewRow = env.DB._db.prepare('SELECT * FROM pending_refund_reviews WHERE refund_id = ?').get('waffo:REF_pro14_manual');
  assert.equal(reviewRow.mode, 'test');
  assert.equal(reviewRow.waffo_order_id, 'ORD_pro_ref14');
  assert.equal(reviewRow.payment_id, 'PAY_pro14_p3');
  assert.equal(reviewRow.amount_cents, 999);
  assert.equal(reviewRow.currency, 'USD');
  assert.equal(reviewRow.event_timestamp, '2027-02-16T00:00:00.000Z');
  assert.equal(reviewRow.status, 'pending');
  // Duplicate delivery is idempotent and does not revoke Pro.
  const p14ManualDup = await (await webhook(env, p14ManualEvt, { fetch: unexpectedFetch })).json();
  assert.equal(p14ManualDup.duplicate, true);
  assert.equal(env.DB._db.prepare('SELECT subscription_status FROM credit_codes WHERE code = ?').get(pro14.code).subscription_status, 'active');

  // Active subscription with NULL period number + numbered Period 2 refund -> also queued for manual review.
  const p14SubUnk = await (await webhook(env, evt('refund.succeeded', 'REF_pro14_sub_unk', {
    orderId: 'ORD_pro_ref14', paymentId: 'PAY_pro14_p2', periodNumber: 2,
    currency: 'USD', refundedAmount: '9.99', originalChargedAmount: '9.99',
  }, { timestamp: '2027-02-17T00:00:00Z' }), { fetch: unexpectedFetch })).json();
  assert.equal(p14SubUnk.manualReviewRequired, true);
  assert.equal(p14SubUnk.reason, 'subscription_period_unknown');
  assert.equal(p14SubUnk.subscriptionTerminated, false);
  assert.equal(env.DB._db.prepare('SELECT status FROM pending_refund_reviews WHERE refund_id = ?').get('waffo:REF_pro14_sub_unk').status, 'pending');
  assert.equal(env.DB._db.prepare('SELECT subscription_status FROM credit_codes WHERE code = ?').get(pro14.code).subscription_status, 'active');

  // QA Round 11 Case 1: Partial refund for Period 4 queued in pending_refund_reviews (because active
  // subscription has NULL period number) records is_partial = 1 so Period 4 renewal still succeeds.
  const p14PartialP4 = await (await webhook(env, evt('refund.succeeded', 'REF_pro14_p4_partial', {
    orderId: 'ORD_pro_ref14', paymentId: 'PAY_pro14_p4', periodNumber: 4,
    currency: 'USD', refundedAmount: '3.00', originalChargedAmount: '9.99',
  }, { timestamp: '2027-02-18T00:00:00Z' }), { fetch: unexpectedFetch })).json();
  assert.equal(p14PartialP4.manualReviewRequired, true);
  assert.equal(env.DB._db.prepare('SELECT is_partial FROM processed_refunds WHERE refund_id = ?').get('waffo:REF_pro14_p4_partial').is_partial, 1);
  const p14Renew4 = await (await webhook(env, evt('subscription.renewed', 'ORD_pro_ref14-p4', {
    orderId: 'ORD_pro_ref14', orderStatus: 'active', currency: 'USD', amount: '9.99', periodNumber: 4,
    currentPeriodStart: '2027-03-12', currentPeriodEnd: '2027-04-12',
  }), { now: Date.parse('2027-03-12T09:00:00Z') })).json();
  assert.equal(p14Renew4.renewed, true);
  assert.equal(env.DB._db.prepare('SELECT subscription_period_number, subscription_status FROM credit_codes WHERE code = ?').get(pro14.code).subscription_period_number, 4);

  // QA Round 10/11 Case 3: 0002_waffo_refund_period.sql backfill & runtime lookup compare full UTC timestamps:
  // (a) Same-day 1-second-later failed Period 4 renewal ('2027-02-12T00:00:01Z') must NOT match active Period 3 ('2027-02-12T00:00:00.000Z').
  // (b) Timezone-offset timestamp crossing UTC day boundary ('2027-02-12T23:30:00-05:00' == '2027-02-13T04:30:00.000Z') MUST match.
  // (c) Two distinct period numbers with identical UTC currentPeriodStart leave subscription_period_number NULL (ambiguous -> manual review).
  const pro16Init = await buyPro(env, { orderId: 'ORD_pro_ref16_init' });
  const pro16Ren = await buyPro(env, { orderId: 'ORD_pro_ref16_ren' });
  const pro16Tz = await buyPro(env, { orderId: 'ORD_pro_ref16_tz' });
  const pro16DupTs = await buyPro(env, { orderId: 'ORD_pro_ref16_dupts' });
  await webhook(env, evt('subscription.renewed', 'ORD_pro_ref16_ren-p3', {
    orderId: 'ORD_pro_ref16_ren', orderStatus: 'active', currency: 'USD', amount: '9.99', periodNumber: 3,
    currentPeriodStart: '2027-02-12T00:00:00Z', currentPeriodEnd: '2027-03-12T00:00:00Z',
  }), { now: Date.parse('2027-02-12T09:00:00Z') });
  // Same-day 1-second-later unapplied Period 4 renewal webhook must NOT mislabel Period 3.
  env.DB._db.prepare(
    `INSERT INTO webhook_events (webhook_id, event_type, mode, order_ref, payload, received_at)
     VALUES (?, 'subscription.renewed', 'test', 'ORD_pro_ref16_ren', ?, ?)`
  ).run(
    'waffo:subscription.renewed:ORD_pro_ref16_ren-p4-same-day-1s',
    JSON.stringify({ data: { orderId: 'ORD_pro_ref16_ren', periodNumber: 4, currentPeriodStart: '2027-02-12T00:00:01Z', currentPeriodEnd: '2027-03-12T00:00:01Z' } }),
    '2027-02-12T00:00:01Z'
  );
  // Timezone-offset crossing UTC day boundary: 2027-02-12T23:30:00-05:00 === 2027-02-13T04:30:00.000Z.
  await webhook(env, evt('subscription.renewed', 'ORD_pro_ref16_tz-p3', {
    orderId: 'ORD_pro_ref16_tz', orderStatus: 'active', currency: 'USD', amount: '9.99', periodNumber: 3,
    currentPeriodStart: '2027-02-12T23:30:00-05:00', currentPeriodEnd: '2027-03-12T23:30:00-05:00',
  }), { now: Date.parse('2027-02-13T05:00:00Z') });
  assert.equal(env.DB._db.prepare('SELECT usage_period_start FROM credit_codes WHERE code = ?').get(pro16Tz.code).usage_period_start, '2027-02-13T04:30:00.000Z');
  // Two distinct period numbers sharing the exact same UTC currentPeriodStart -> backfill leaves NULL.
  await webhook(env, evt('subscription.renewed', 'ORD_pro_ref16_dupts-p3', {
    orderId: 'ORD_pro_ref16_dupts', orderStatus: 'active', currency: 'USD', amount: '9.99', periodNumber: 3,
    currentPeriodStart: '2027-02-12T00:00:00Z', currentPeriodEnd: '2027-03-12T00:00:00Z',
  }), { now: Date.parse('2027-02-12T09:00:00Z') });
  env.DB._db.prepare(
    `INSERT INTO webhook_events (webhook_id, event_type, mode, order_ref, payload, received_at)
     VALUES (?, 'subscription.renewed', 'test', 'ORD_pro_ref16_dupts', ?, ?)`
  ).run(
    'waffo:subscription.renewed:ORD_pro_ref16_dupts-p4-same-ts',
    JSON.stringify({ data: { orderId: 'ORD_pro_ref16_dupts', periodNumber: 4, currentPeriodStart: '2027-02-12T00:00:00Z', currentPeriodEnd: '2027-03-12T00:00:00Z' } }),
    '2027-02-12T09:00:01Z'
  );
  env.DB._db.prepare('UPDATE credit_codes SET subscription_period_number = NULL WHERE code IN (?, ?, ?, ?)').run(pro16Init.code, pro16Ren.code, pro16Tz.code, pro16DupTs.code);
  const migSql = readFileSync(new URL('../migrations/0002_waffo_refund_period.sql', import.meta.url), 'utf8')
    .replace(/ALTER TABLE credit_codes ADD COLUMN subscription_period_number INTEGER;/i, '');
  env.DB._db.exec(migSql);
  assert.equal(env.DB._db.prepare('SELECT subscription_period_number FROM credit_codes WHERE code = ?').get(pro16Init.code).subscription_period_number, 1);
  assert.equal(env.DB._db.prepare('SELECT subscription_period_number FROM credit_codes WHERE code = ?').get(pro16Ren.code).subscription_period_number, 3);
  assert.equal(env.DB._db.prepare('SELECT subscription_period_number FROM credit_codes WHERE code = ?').get(pro16Tz.code).subscription_period_number, 3);
  assert.equal(env.DB._db.prepare('SELECT subscription_period_number FROM credit_codes WHERE code = ?').get(pro16DupTs.code).subscription_period_number, null);
});

test('Waffo refund.succeeded isolates Test and Live orders, receipts, and entitlements in shared D1', async () => {
  const testEnv = makeEnv();
  const liveEnv = { ...testEnv, ...waffoLiveEnv(), WAFFO_MODE: 'live' };

  // Create one-time credit orders in both Test and Live sharing the exact same Waffo IDs
  const testCo = await checkout(testEnv, 'credits_200', T0, 'test');
  const liveCo = await checkout(liveEnv, 'credits_200', T0, 'live');
  await webhook(testEnv, evt('order.completed', 'PAY_iso_1', {
    orderId: 'ORD_iso_1', orderStatus: 'completed', buyerEmail: 'buyer@example.com', currency: 'USD',
    orderMerchantExternalId: testCo.body.orderId, chargedAmount: '4.99', amount: '4.99', paymentId: 'PAY_iso_1',
  }));
  const liveCompEvt = evt('order.completed', 'PAY_iso_1', {
    orderId: 'ORD_iso_1', orderStatus: 'completed', buyerEmail: 'buyer@example.com', currency: 'USD',
    orderMerchantExternalId: liveCo.body.orderId, chargedAmount: '4.99', amount: '4.99', paymentId: 'PAY_iso_1',
  }, { storeId: LIVE_STORE_ID, mode: 'prod' });
  await webhook(liveEnv, liveCompEvt, { sig: signWaffoWebhook(JSON.stringify(liveCompEvt), T0, 'live') });

  const testCode = (await orderStatus(testEnv, testCo.body.orderId)).creditCode;
  const liveCode = (await orderStatus(liveEnv, liveCo.body.orderId)).creditCode;

  // Refund in Test Mode with REF_iso_1 -> revokes ONLY Test credits; Live stays at 200
  const testRefRes = await webhook(testEnv, evt('refund.succeeded', 'REF_iso_1', {
    orderId: 'ORD_iso_1', buyerEmail: 'buyer@example.com', currency: 'USD',
    orderMerchantExternalId: testCo.body.orderId, paymentId: 'PAY_iso_1',
    refundedAmount: '4.99', originalChargedAmount: '4.99',
  }));
  assert.equal(testRefRes.status, 200);
  assert.equal((await testRefRes.json()).refunded, true);

  assert.equal(testEnv.DB._db.prepare('SELECT credits_balance FROM credit_codes WHERE code = ?').get(testCode).credits_balance, 0);
  assert.equal(testEnv.DB._db.prepare('SELECT credits_balance FROM credit_codes WHERE code = ?').get(liveCode).credits_balance, 200);

  // Cross-mode refund (test event sent to live env) is rejected with 401/403
  const crossEvt = evt('refund.succeeded', 'REF_iso_1', {
    orderId: 'ORD_iso_1', currency: 'USD', refundedAmount: '4.99',
  });
  const crossRes = await webhook(liveEnv, crossEvt, { sig: signWaffoWebhook(JSON.stringify(crossEvt), T0, 'live') });
  assert.equal(crossRes.status, 403);

  // Refund in Live Mode with the SAME refund ID REF_iso_1 succeeds independently (no processed_refunds collision)
  const liveRefEvt = evt('refund.succeeded', 'REF_iso_1', {
    orderId: 'ORD_iso_1', buyerEmail: 'buyer@example.com', currency: 'USD',
    orderMerchantExternalId: liveCo.body.orderId, paymentId: 'PAY_iso_1',
    refundedAmount: '4.99', originalChargedAmount: '4.99',
  }, { storeId: LIVE_STORE_ID, mode: 'prod' });
  const liveRefRes = await webhook(liveEnv, liveRefEvt, { sig: signWaffoWebhook(JSON.stringify(liveRefEvt), T0, 'live') });
  assert.equal(liveRefRes.status, 200);
  const liveRefBody = await liveRefRes.json();
  assert.equal(liveRefBody.refunded, true);
  assert.equal(liveRefBody.duplicate, false);
  assert.equal(testEnv.DB._db.prepare('SELECT credits_balance FROM credit_codes WHERE code = ?').get(liveCode).credits_balance, 0);
});

test('Waffo refund with a new event id but the same refundId does not revoke twice', async () => {
  const env = makeEnv();
  const co = await checkout(env, 'credits_200');
  await webhook(env, evt('order.completed', 'PAY_dup_refund', {
    orderId: 'ORD_dup_refund', orderStatus: 'completed', buyerEmail: 'buyer@example.com', currency: 'USD',
    orderMerchantExternalId: co.body.orderId, chargedAmount: '4.99', amount: '4.99', total: '4.99',
    paymentId: 'PAY_dup_refund', paymentStatus: 'succeeded',
  }));
  const st = await orderStatus(env, co.body.orderId);
  assert.equal(st.creditsBalance, 200);
  const first = await (await webhook(env, evt('refund.succeeded', 'EVT_dup_refund_1', {
    orderId: 'ORD_dup_refund', buyerEmail: 'buyer@example.com', currency: 'USD',
    orderMerchantExternalId: co.body.orderId, paymentId: 'PAY_dup_refund',
    refundId: 'RFD_dup_1', refundedAmount: '4.99', originalChargedAmount: '4.99',
  }))).json();
  assert.equal(first.refunded, true);
  assert.equal(first.duplicate, false);
  assert.equal(first.partial, false);

  const replay = await (await webhook(env, evt('refund.succeeded', 'EVT_dup_refund_2', {
    orderId: 'ORD_dup_refund', buyerEmail: 'buyer@example.com', currency: 'USD',
    orderMerchantExternalId: co.body.orderId, paymentId: 'PAY_dup_refund',
    refundId: 'RFD_dup_1', refundedAmount: '4.99', originalChargedAmount: '4.99',
  }))).json();
  assert.equal(replay.duplicate, true);
  assert.equal(replay.refunded, true);

  const other = await (await webhook(env, evt('refund.succeeded', 'EVT_dup_refund_3', {
    orderId: 'ORD_dup_refund', buyerEmail: 'buyer@example.com', currency: 'USD',
    orderMerchantExternalId: co.body.orderId, paymentId: 'PAY_dup_refund',
    refundId: 'RFD_dup_other', refundedAmount: '4.99', originalChargedAmount: '4.99',
  }))).json();
  assert.equal(other.duplicate, true);
  assert.equal(other.ignored, 'order_already_refunded');

  const after = await orderStatus(env, co.body.orderId);
  assert.equal(after.status, 'refunded');
  const cc = env.DB._db.prepare('SELECT id, credits_balance FROM credit_codes WHERE code = ?').get(st.creditCode);
  assert.equal(cc.credits_balance, 0);
  const revokes = env.DB._db.prepare(
    "SELECT ref_id, delta, balance_after FROM credit_ledger WHERE credit_code_id = ? AND reason = 'payment_refund_revoke'"
  ).all(cc.id);
  assert.equal(revokes.length, 1);
  assert.equal(revokes[0].ref_id, 'waffo:RFD_dup_1');
  assert.equal(revokes[0].balance_after, 0);
  const sum = env.DB._db.prepare(
    'SELECT COALESCE(SUM(delta), 0) AS s FROM credit_ledger WHERE credit_code_id = ?'
  ).get(cc.id).s;
  assert.equal(sum, 0);
});
