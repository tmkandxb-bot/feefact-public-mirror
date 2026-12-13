import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { d1 } from './d1-shim.js';
import {
  waffoEnv, fakeSift, assertSignedWaffoRequest, signWaffoWebhook, STORE_ID,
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

async function checkout(env, plan, now = T0) {
  const seen = [];
  const res = await handleCheckout(new Request('https://photoanim.net/api/checkout', {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ plan, email: 'Buyer@Example.com', token: TOKEN }),
  }), env, {
    now: () => now,
    fetch: async (url, init) => {
      const { path, body } = assertSignedWaffoRequest(url, init);
      seen.push({ path, body });
      return new Response(JSON.stringify({ data: {
        sessionId: 'cs_' + seen.length, checkoutUrl: `https://checkout.waffo.ai/photoanim/checkout/cs_${seen.length}`,
      } }), { status: 200, headers: { 'Content-Type': 'application/json' } });
    },
  });
  return { res, body: await res.json(), seen };
}

function webhook(env, event, { now = T0, raw, sig } = {}) {
  const body = raw ?? JSON.stringify(event);
  return handleWaffoWebhook(new Request('https://photoanim.net/api/waffo-webhook', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'X-Waffo-Signature': sig ?? signWaffoWebhook(body, now), 'X-Waffo-Event': event.eventType },
    body,
  }), env, { now: () => now });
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

  const prod = await checkout(makeEnv({ WAFFO_ENVIRONMENT: 'prod' }), 'credits_200');
  assert.equal(prod.res.status, 503);
  assert.equal(prod.seen.length, 0);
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
