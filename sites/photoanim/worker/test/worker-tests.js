import test from 'node:test';
import assert from 'node:assert/strict';
import { d1 } from './d1-shim.js';
import { waffoEnv } from './waffo-fake.js';
import { signDodoWebhook } from '../src/dodo.js';
import worker, {
  handleConvert,
  handleCheckout,
  handleDodoWebhook,
  handleOrderStatus,
  handleCreditsStatus,
  handleCreditsRecover,
  handleFreePass,
  handleVerifyCode,
  handleFreePassSendCode,
  purgeOldVerifications,
  processPendingQuotaRollbacks,
  handleQuota,
  handleHistoryList,
  handleHistoryDelete,
} from '../src/index.js';

const WEBHOOK_SECRET = 'whsec_' + Buffer.from('test-dodo-webhook-secret-key-32b').toString('base64');
const SAMPLE_PNG_B64 = 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==';
const BROWSER_TOKEN = 'tok_0123456789abcdef0123456789abcdef';

function makeEnv(overrides = {}) {
  return {
    DB: d1(),
    ...waffoEnv(),
    // These suites cover the Dodo flows; Waffo checkout is covered in waffo-tests.js.
    PAYMENT_PROVIDER: 'dodo',
    DODO_ENVIRONMENT: 'test',
    SITE_ORIGIN: 'https://photoanim.net',
    GEMINI_MODEL: 'gemini-3.5-flash-lite',
    GEMINI_API_KEY: 'fake-gemini-key',
    DODO_PAYMENTS_API_KEY: 'fake-dodo-api-key',
    DODO_PAYMENTS_WEBHOOK_KEY: WEBHOOK_SECRET,
    DODO_PRODUCT_ID_CREDITS_200: 'pdt_test_credits_200',
    DODO_PRODUCT_ID_PRO_MONTHLY: 'pdt_test_pro_monthly',
    RESEND_API_KEY: 'fake-resend-key',
    FREE_PASS_EMAIL_FROM: 'PhotoAnim <verify@photoanim.net>',
    ...overrides,
  };
}

// Stands in for the Resend API and keeps what was "delivered", so tests read the code from the mailbox like a user would.
function fakeMailbox() {
  const sent = [];
  const fetchFn = async (url, init) => {
    assert.equal(String(url), 'https://api.resend.com/emails');
    assert.equal(init.headers.Authorization, 'Bearer fake-resend-key');
    const body = JSON.parse(init.body);
    sent.push({ to: body.to[0], from: body.from, code: body.text.match(/\b(\d{6})\b/)[1], idempotencyKey: init.headers['Idempotency-Key'] });
    return new Response(JSON.stringify({ id: 'email_' + sent.length }), { status: 200, headers: { 'Content-Type': 'application/json' } });
  };
  return { sent, fetch: fetchFn, last: () => sent[sent.length - 1] };
}

function freePassRequest(path, body, ip) {
  return new Request('https://photoanim.net' + path, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...(ip ? { 'CF-Connecting-IP': ip } : {}) },
    body: JSON.stringify(body),
  });
}

function sendCode(env, email, { ip, now, mailbox } = {}) {
  return handleFreePassSendCode(
    freePassRequest('/api/send-code', { email }, ip), env,
    { ...(now ? { now } : {}), fetch: (mailbox || fakeMailbox()).fetch }
  );
}

function claim(env, body, { ip, now } = {}) {
  // A body carrying a code is a verification; without one it is a quota read for a verified token.
  const deps = now ? { now } : {};
  return body && body.code
    ? handleVerifyCode(freePassRequest('/api/verify-code', body, ip), env, deps)
    : handleFreePass(freePassRequest('/api/free-pass', body, ip), env, deps);
}

// Full verified claim: request a code, read it from the fake mailbox, submit it.
async function claimFreePass(env, email, { ip, now, token } = {}) {
  const mailbox = fakeMailbox();
  const sendRes = await sendCode(env, email, { ip, now, mailbox });
  assert.equal(sendRes.status, 200);
  return claim(env, { email, code: mailbox.last().code, ...(token ? { token } : {}) }, { ip, now });
}

function fakeGeminiFetch(formatsRequested) {
  return async (url, init) => {
    assert.match(String(url), /generativelanguage\.googleapis\.com\/v1beta\/models\/gemini-3\.5-flash-lite:generateContent$/);
    assert.equal(init.headers['x-goog-api-key'], 'fake-gemini-key');
    const prompts = {
      midjourney: 'cinematic portrait in golden hour, 85mm lens --ar 3:2 --v 6.1',
      flux: 'A natural-light cinematic portrait captured during golden hour with soft bokeh.',
      nano_banana: 'Golden hour portrait, warm sunlight, shallow depth of field, photorealistic.',
      general: 'A warm outdoor portrait photographed during sunset.',
    };
    const selected = {};
    for (const f of formatsRequested) selected[f] = prompts[f];
    return new Response(
      JSON.stringify({
        candidates: [{ content: { parts: [{ text: JSON.stringify(selected) }] } }],
      }),
      { status: 200, headers: { 'Content-Type': 'application/json' } }
    );
  };
}

async function sendSignedWebhook(env, eventObj, { webhookId = 'msg_1', nowMs = Date.now(), tsOffsetSec = 0, secret = WEBHOOK_SECRET, fetch: fetchFn } = {}) {
  const raw = JSON.stringify(eventObj);
  const ts = Math.floor(nowMs / 1000) + tsOffsetSec;
  const sig = await signDodoWebhook(raw, webhookId, ts, secret);
  const req = new Request('https://photoanim.net/api/dodo-webhook', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'webhook-id': webhookId,
      'webhook-timestamp': String(ts),
      'webhook-signature': sig,
    },
    body: raw,
  });
  return handleDodoWebhook(req, env, { now: () => nowMs, ...(fetchFn ? { fetch: fetchFn } : {}) });
}

test('health endpoint and CORS preflight', async () => {
  const env = makeEnv();
  const res = await worker.fetch(
    new Request('https://photoanim.net/api/health', { headers: { Origin: 'https://photoanim.net' } }),
    env
  );
  assert.equal(res.status, 200);
  assert.equal(res.headers.get('Access-Control-Allow-Origin'), 'https://photoanim.net');
  const body = await res.json();
  assert.equal(body.ok, true);
  assert.equal(body.mode, 'test');
  assert.equal(body.disclaimer, 'PhotoAnim does not generate images, videos or audio.');

  const pre = await worker.fetch(
    new Request('https://photoanim.net/api/convert', {
      method: 'OPTIONS',
      headers: { Origin: 'https://preview.photoanim.pages.dev' },
    }),
    env
  );
  assert.equal(pre.status, 204);
  assert.equal(pre.headers.get('Access-Control-Allow-Origin'), 'https://preview.photoanim.pages.dev');
});

test('guest gets 1 trial with general format only, blocked on 2nd attempt and paid features', async () => {
  const env = makeEnv();
  const baseHeaders = { 'Content-Type': 'application/json', 'CF-Connecting-IP': '203.0.113.10' };

  // Paid-only format blocked for guest
  const fmtBlocked = await handleConvert(
    new Request('https://photoanim.net/api/convert', {
      method: 'POST',
      headers: baseHeaders,
      body: JSON.stringify({
        images: [{ mimeType: 'image/png', data: SAMPLE_PNG_B64 }],
        formats: ['midjourney'],
      }),
    }),
    env,
    { fetch: fakeGeminiFetch(['midjourney']) }
  );
  assert.equal(fmtBlocked.status, 402);
  assert.equal((await fmtBlocked.json()).code, 'PAYWALL_FORMATS');

  // Batch > 1 blocked for guest
  const batchBlocked = await handleConvert(
    new Request('https://photoanim.net/api/convert', {
      method: 'POST',
      headers: baseHeaders,
      body: JSON.stringify({
        images: [
          { mimeType: 'image/png', data: SAMPLE_PNG_B64 },
          { mimeType: 'image/png', data: SAMPLE_PNG_B64 },
        ],
      }),
    }),
    env,
    { fetch: fakeGeminiFetch(['general']) }
  );
  assert.equal(batchBlocked.status, 402);
  assert.equal((await batchBlocked.json()).code, 'PAYWALL_BATCH');

  // 1st guest conversion succeeds with general format and lockedFormats list
  const okRes = await handleConvert(
    new Request('https://photoanim.net/api/convert', {
      method: 'POST',
      headers: baseHeaders,
      body: JSON.stringify({ images: [{ mimeType: 'image/png', data: SAMPLE_PNG_B64 }] }),
    }),
    env,
    { fetch: fakeGeminiFetch(['general']) }
  );
  assert.equal(okRes.status, 200);
  const okBody = await okRes.json();
  assert.equal(okBody.tier, 'guest');
  assert.equal(okBody.remaining, 0);
  assert.deepEqual(okBody.formats, ['general']);
  assert.deepEqual(okBody.lockedFormats, ['midjourney', 'flux', 'nano_banana']);
  assert.ok(okBody.results[0].prompts.general);

  // 2nd guest conversion is blocked (1/1 used)
  const second = await handleConvert(
    new Request('https://photoanim.net/api/convert', {
      method: 'POST',
      headers: baseHeaders,
      body: JSON.stringify({ images: [{ mimeType: 'image/png', data: SAMPLE_PNG_B64 }] }),
    }),
    env,
    { fetch: fakeGeminiFetch(['general']) }
  );
  assert.equal(second.status, 402);
  assert.equal((await second.json()).code, 'GUEST_QUOTA_EXCEEDED');
});

test('free pass gives 5 conversions per UTC day and resets next day', async () => {
  const env = makeEnv();
  const day1 = Date.parse('2026-11-29T10:00:00Z');
  const day2 = Date.parse('2026-11-30T01:00:00Z');

  const fpRes = await claimFreePass(env, 'user@gmail.com', { now: () => day1 });
  assert.equal(fpRes.status, 200);
  const fp = await fpRes.json();
  assert.equal(fp.dailyLimit, 5);
  assert.equal(fp.remaining, 5);

  for (let i = 0; i < 5; i++) {
    const r = await handleConvert(
      new Request('https://photoanim.net/api/convert', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'X-Client-Token': fp.token },
        body: JSON.stringify({ images: [{ mimeType: 'image/png', data: SAMPLE_PNG_B64 }] }),
      }),
      env,
      { fetch: fakeGeminiFetch(['general']), now: () => day1 }
    );
    assert.equal(r.status, 200);
    assert.equal((await r.json()).remaining, 4 - i);
  }

  // 6th call on day1 is blocked
  const sixth = await handleConvert(
    new Request('https://photoanim.net/api/convert', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-Client-Token': fp.token },
      body: JSON.stringify({ images: [{ mimeType: 'image/png', data: SAMPLE_PNG_B64 }] }),
    }),
    env,
    { fetch: fakeGeminiFetch(['general']), now: () => day1 }
  );
  assert.equal(sixth.status, 402);
  assert.equal((await sixth.json()).code, 'FREE_QUOTA_EXCEEDED');

  // Next UTC day resets to 5
  const nextDayQuota = await handleQuota(
    new Request('https://photoanim.net/api/quota', { headers: { 'X-Client-Token': fp.token } }),
    env,
    { now: () => day2 }
  );
  assert.equal((await nextDayQuota.json()).remaining, 5);
});

test('Dodo checkout ($4.99 / 200 credits) -> webhook -> order status -> batch 10 & all 4 formats -> history -> recovery -> refund', async () => {
  const env = makeEnv();
  const nowMs = Date.parse('2026-11-29T12:00:00Z');

  // 1. Checkout session creation (Dodo Test Mode)
  const fakeDodoFetch = async (url, init) => {
    assert.equal(url, 'https://test.dodopayments.com/checkouts');
    assert.equal(init.headers.Authorization, 'Bearer fake-dodo-api-key');
    const sent = JSON.parse(init.body);
    assert.equal(sent.product_cart[0].product_id, 'pdt_test_credits_200');
    assert.equal(sent.customer.email, 'buyer@example.com');
    assert.equal(sent.metadata.plan, 'credits_200');
    assert.match(sent.return_url, /^https:\/\/photoanim\.net\/payment-success\/\?order=pa_ord_/);
    return new Response(
      JSON.stringify({
        session_id: 'cks_test_123',
        checkout_url: 'https://test.checkout.dodopayments.com/session/cks_test_123',
      }),
      { status: 200, headers: { 'Content-Type': 'application/json' } }
    );
  };

  const coRes = await handleCheckout(
    new Request('https://photoanim.net/api/checkout', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ plan: 'credits_200', email: 'buyer@example.com', token: BROWSER_TOKEN }),
    }),
    env,
    { fetch: fakeDodoFetch, now: () => nowMs }
  );
  assert.equal(coRes.status, 200);
  const co = await coRes.json();
  assert.equal(co.amount, '4.99');
  assert.equal(co.credits, 200);
  assert.equal(co.checkoutUrl, 'https://test.checkout.dodopayments.com/session/cks_test_123');

  // Pending before webhook
  const pendingRes = await handleOrderStatus(
    new Request(`https://photoanim.net/api/order-status?order=${co.orderId}&token=${BROWSER_TOKEN}`),
    env
  );
  assert.equal((await pendingRes.json()).paid, false);

  // 2. Signed Dodo payment.succeeded webhook (with MoR tax included: 549 cents >= 499)
  const payEvent = {
    business_id: 'bus_test',
    type: 'payment.succeeded',
    timestamp: new Date(nowMs).toISOString(),
    data: {
      payment_id: 'pay_test_001',
      checkout_session_id: 'cks_test_123',
      total_amount: 549,
      currency: 'USD',
      customer: { customer_id: 'cus_1', email: 'buyer@example.com', name: 'Buyer' },
      product_cart: [{ product_id: 'pdt_test_credits_200', quantity: 1 }],
      metadata: { order_id: co.orderId, plan: 'credits_200' },
    },
  };
  const wh1 = await sendSignedWebhook(env, payEvent, { webhookId: 'msg_pay_1', nowMs });
  assert.equal(wh1.status, 200);
  assert.equal((await wh1.json()).fulfilled, true);

  // Duplicate webhook does NOT double-credit
  const whDup = await sendSignedWebhook(env, payEvent, { webhookId: 'msg_pay_1', nowMs });
  assert.equal(whDup.status, 200);
  assert.equal((await whDup.json()).duplicate, true);

  // 3. /api/order-status returns issued credit code with 200 credits
  const paidRes = await handleOrderStatus(
    new Request(`https://photoanim.net/api/order-status?order=${co.orderId}&token=${BROWSER_TOKEN}`),
    env
  );
  const paid = await paidRes.json();
  assert.equal(paid.paid, true);
  assert.equal(paid.creditsBalance, 200);
  assert.match(paid.creditCode, /^PA-[A-Z0-9]{4}-[A-Z0-9]{4}-[A-Z0-9]{4}$/);

  // 4. Credit code status check
  const stRes = await handleCreditsStatus(
    new Request('https://photoanim.net/api/credits/status', {
      headers: { 'X-Credit-Code': paid.creditCode },
    }),
    env
  );
  const st = await stRes.json();
  assert.equal(st.valid, true);
  assert.equal(st.creditsBalance, 200);
  assert.equal(st.features.batchMax, 10);
  assert.equal(st.features.allFormats, true);
  assert.equal(st.features.history, true);

  // 5. Batch 10 images with all 4 formats succeeds and deducts 10 credits (200 -> 190)
  const tenImages = Array.from({ length: 10 }, () => ({ mimeType: 'image/png', data: SAMPLE_PNG_B64 }));
  const convRes = await handleConvert(
    new Request('https://photoanim.net/api/convert', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-Credit-Code': paid.creditCode },
      body: JSON.stringify({ images: tenImages }),
    }),
    env,
    { fetch: fakeGeminiFetch(['midjourney', 'flux', 'nano_banana', 'general']), now: () => nowMs }
  );
  assert.equal(convRes.status, 200);
  const conv = await convRes.json();
  assert.equal(conv.results.length, 10);
  assert.deepEqual(conv.formats, ['midjourney', 'flux', 'nano_banana', 'general']);
  assert.deepEqual(conv.lockedFormats, []);
  assert.equal(conv.remaining, 190);
  assert.ok(conv.historyId);

  // 6. Verify prompt history stores ONLY text prompts (zero image base64 in D1)
  const histRes = await handleHistoryList(
    new Request('https://photoanim.net/api/history', { headers: { 'X-Credit-Code': paid.creditCode } }),
    env
  );
  assert.equal(histRes.status, 200);
  const hist = await histRes.json();
  assert.equal(hist.items.length, 1);
  assert.equal(hist.items[0].imageCount, 10);
  assert.equal(JSON.stringify(hist.items).includes(SAMPLE_PNG_B64), false);

  // Delete history entry
  const delRes = await handleHistoryDelete(
    new Request(`https://photoanim.net/api/history/${conv.historyId}`, {
      method: 'DELETE',
      headers: { 'X-Credit-Code': paid.creditCode },
    }),
    env,
    conv.historyId
  );
  assert.equal(delRes.status, 200);

  // 7. Credit code recovery by email + paymentId
  const recRes = await handleCreditsRecover(
    new Request('https://photoanim.net/api/credits/recover', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'buyer@example.com', paymentId: 'pay_test_001' }),
    }),
    env
  );
  assert.equal(recRes.status, 200);
  const rec = await recRes.json();
  assert.equal(rec.recovered, true);
  assert.equal(rec.creditCode, paid.creditCode);
  assert.equal(rec.creditsBalance, 190);

  // Recovery without proof is rejected (prevents unauthenticated email enumeration)
  const recNoProof = await handleCreditsRecover(
    new Request('https://photoanim.net/api/credits/recover', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'buyer@example.com' }),
    }),
    env
  );
  assert.equal(recNoProof.status, 400);

  // 8. Gemini upstream 500 rolls back deducted credits (remains 190)
  const failRes = await handleConvert(
    new Request('https://photoanim.net/api/convert', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-Credit-Code': paid.creditCode },
      body: JSON.stringify({ images: [{ mimeType: 'image/png', data: SAMPLE_PNG_B64 }] }),
    }),
    env,
    {
      fetch: async () => new Response('upstream error', { status: 500 }),
      now: () => nowMs,
    }
  );
  assert.equal(failRes.status, 502);
  const afterFail = await handleCreditsStatus(
    new Request('https://photoanim.net/api/credits/status', { headers: { 'X-Credit-Code': paid.creditCode } }),
    env
  );
  assert.equal((await afterFail.json()).creditsBalance, 190);

  // 9. Refund webhook revokes remaining credits (clamped at 0)
  const refundRes = await sendSignedWebhook(
    env,
    {
      type: 'refund.succeeded',
      timestamp: new Date(nowMs).toISOString(),
      data: { payment_id: 'pay_test_001', is_partial: false, metadata: { order_id: co.orderId } },
    },
    { webhookId: 'msg_ref_1', nowMs }
  );
  assert.equal(refundRes.status, 200);
  assert.equal((await refundRes.json()).refunded, true);
  const afterRefund = await handleCreditsStatus(
    new Request('https://photoanim.net/api/credits/status', { headers: { 'X-Credit-Code': paid.creditCode } }),
    env
  );
  assert.equal((await afterRefund.json()).creditsBalance, 0);
});

test('Pro monthly ($9.99/mo) subscription lifecycle: active -> cancelled (grace period) -> expired', async () => {
  const env = makeEnv();
  const t0 = Date.parse('2026-11-29T12:00:00Z');
  const nextBilling = '2026-12-29T12:00:00Z';

  // Checkout Pro Monthly
  const coRes = await handleCheckout(
    new Request('https://photoanim.net/api/checkout', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ plan: 'pro_monthly', email: 'pro@example.com', token: BROWSER_TOKEN }),
    }),
    env,
    {
      fetch: async () => new Response(JSON.stringify({
        session_id: 'cks_sub_1',
        checkout_url: 'https://test.checkout.dodopayments.com/session/cks_sub_1',
      }), { status: 200 }),
      now: () => t0,
    }
  );
  const co = await coRes.json();
  assert.equal(co.amount, '9.99');

  // Activate via subscription.active webhook
  const whAct = await sendSignedWebhook(
    env,
    {
      type: 'subscription.active',
      timestamp: new Date(t0).toISOString(),
      data: {
        subscription_id: 'sub_test_001',
        product_id: 'pdt_test_pro_monthly',
        status: 'active',
        recurring_pre_tax_amount: 999,
        currency: 'USD',
        next_billing_date: nextBilling,
        customer: { customer_id: 'cus_pro', email: 'pro@example.com', name: 'Pro User' },
        metadata: { order_id: co.orderId, plan: 'pro_monthly' },
      },
    },
    { webhookId: 'msg_sub_act_1', nowMs: t0 }
  );
  assert.equal(whAct.status, 200);
  assert.equal((await whAct.json()).fulfilled, true);

  const paid = await (await handleOrderStatus(
    new Request(`https://photoanim.net/api/order-status?order=${co.orderId}&token=${BROWSER_TOKEN}`),
    env
  )).json();
  assert.equal(paid.paid, true);
  assert.equal(paid.subscriptionStatus, 'active');

  // Active Pro converts all 4 formats without depleting credits
  const conv = await handleConvert(
    new Request('https://photoanim.net/api/convert', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-Credit-Code': paid.creditCode },
      body: JSON.stringify({ images: [{ mimeType: 'image/png', data: SAMPLE_PNG_B64 }] }),
    }),
    env,
    { fetch: fakeGeminiFetch(['midjourney', 'flux', 'nano_banana', 'general']), now: () => t0 }
  );
  assert.equal(conv.status, 200);
  assert.equal((await conv.json()).tier, 'pro_monthly');

  // Cancel subscription: remains active until next_billing_date
  await sendSignedWebhook(
    env,
    {
      type: 'subscription.cancelled',
      timestamp: new Date(t0 + 1000).toISOString(),
      data: { subscription_id: 'sub_test_001', cancelled_at: new Date(t0 + 1000).toISOString() },
    },
    { webhookId: 'msg_sub_cancel_1', nowMs: t0 }
  );
  const duringGrace = await (await handleCreditsStatus(
    new Request('https://photoanim.net/api/credits/status', { headers: { 'X-Credit-Code': paid.creditCode } }),
    env,
    { now: () => Date.parse('2026-12-10T00:00:00Z') }
  )).json();
  assert.equal(duringGrace.tier, 'pro_monthly');
  assert.equal(duringGrace.isPaid, true);

  // Expire subscription: no longer paid
  await sendSignedWebhook(
    env,
    {
      type: 'subscription.expired',
      timestamp: new Date(t0 + 2000).toISOString(),
      data: { subscription_id: 'sub_test_001' },
    },
    { webhookId: 'msg_sub_exp_1', nowMs: t0 }
  );
  const expired = await (await handleCreditsStatus(
    new Request('https://photoanim.net/api/credits/status', { headers: { 'X-Credit-Code': paid.creditCode } }),
    env,
    { now: () => t0 }
  )).json();
  assert.equal(expired.isPaid, false);
});

test('webhook rejects invalid signature, stale timestamp, and underpayment', async () => {
  const env = makeEnv();
  const nowMs = Date.parse('2026-11-29T12:00:00Z');

  // Bad signature
  const badSig = await sendSignedWebhook(
    env,
    { type: 'payment.succeeded', data: {} },
    { webhookId: 'msg_bad', nowMs, secret: 'whsec_' + Buffer.from('wrong-secret').toString('base64') }
  );
  assert.equal(badSig.status, 401);

  // Stale timestamp (> 5 min skew)
  const stale = await sendSignedWebhook(
    env,
    { type: 'payment.succeeded', data: {} },
    { webhookId: 'msg_stale', nowMs, tsOffsetSec: -600 }
  );
  assert.equal(stale.status, 401);
  assert.equal((await stale.json()).reason, 'stale_timestamp');

  // Underpayment ($1.00 instead of $4.99) is NOT fulfilled
  const co = await (await handleCheckout(
    new Request('https://photoanim.net/api/checkout', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ plan: 'credits_200', email: 'under@example.com', token: BROWSER_TOKEN }),
    }),
    env,
    {
      fetch: async () => new Response(JSON.stringify({
        session_id: 'cks_under',
        checkout_url: 'https://test.checkout.dodopayments.com/session/cks_under',
      }), { status: 200 }),
      now: () => nowMs,
    }
  )).json();

  const underRes = await sendSignedWebhook(
    env,
    {
      type: 'payment.succeeded',
      timestamp: new Date(nowMs).toISOString(),
      data: {
        payment_id: 'pay_under',
        total_amount: 100,
        currency: 'USD',
        customer: { email: 'under@example.com' },
        product_cart: [{ product_id: 'pdt_test_credits_200', quantity: 1 }],
        metadata: { order_id: co.orderId },
      },
    },
    { webhookId: 'msg_under_1', nowMs }
  );
  assert.equal(underRes.status, 200);
  assert.equal((await underRes.json()).fulfilled, false);
  const st = await (await handleOrderStatus(
    new Request(`https://photoanim.net/api/order-status?order=${co.orderId}&token=${BROWSER_TOKEN}`),
    env
  )).json();
  assert.equal(st.paid, false);
});

test('multipart/form-data upload works in memory and history blocks guest/free users', async () => {
  const env = makeEnv();
  const form = new FormData();
  const pngBytes = Buffer.from(SAMPLE_PNG_B64, 'base64');
  form.append('image', new Blob([pngBytes], { type: 'image/png' }), 'sample.png');

  const res = await handleConvert(
    new Request('https://photoanim.net/api/convert', {
      method: 'POST',
      headers: { 'CF-Connecting-IP': '198.51.100.7' },
      body: form,
    }),
    env,
    { fetch: fakeGeminiFetch(['general']) }
  );
  assert.equal(res.status, 200);
  const body = await res.json();
  assert.equal(body.results.length, 1);
  assert.ok(body.results[0].prompts.general);

  // Guest cannot access /api/history
  const histBlocked = await handleHistoryList(
    new Request('https://photoanim.net/api/history', { headers: { 'CF-Connecting-IP': '198.51.100.7' } }),
    env
  );
  assert.equal(histBlocked.status, 402);
  assert.equal((await histBlocked.json()).code, 'PAYWALL_HISTORY');
});

test('review regressions: isolated codes, IP cap, partial refund, stale sub, adaptive currency, oversized body, history failure', async () => {
  const env = makeEnv();
  const t0 = Date.parse('2026-11-29T12:00:00Z');

  // 1. Two orders for same email get distinct isolated credit codes (SEC_0001 + BUG_0002)
  const makeOrder = async (email, sessionId) => {
    const co = await (await handleCheckout(
      new Request('https://photoanim.net/api/checkout', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ plan: 'credits_200', email, token: BROWSER_TOKEN }),
      }),
      env,
      {
        fetch: async () => new Response(JSON.stringify({
          session_id: sessionId,
          checkout_url: `https://test.checkout.dodopayments.com/session/${sessionId}`,
        }), { status: 200 }),
        now: () => t0,
      }
    )).json();
    return co.orderId;
  };

  const ord1 = await makeOrder('dup@example.com', 'cks_dup_1');
  const ord2 = await makeOrder('dup@example.com', 'cks_dup_2');

  // Fulfill ord1 with localized EUR payment settled in USD (BUG_0007)
  const wh1 = await sendSignedWebhook(env, {
    type: 'payment.succeeded',
    timestamp: new Date(t0).toISOString(),
    data: {
      payment_id: 'pay_dup_1',
      total_amount: 460,
      currency: 'EUR',
      settlement_amount: 499,
      settlement_currency: 'USD',
      customer: { email: 'dup@example.com' },
      product_cart: [{ product_id: 'pdt_test_credits_200', quantity: 1 }],
      metadata: { order_id: ord1 },
    },
  }, { webhookId: 'msg_dup_1', nowMs: t0 });
  assert.equal((await wh1.json()).fulfilled, true);

  const wh2 = await sendSignedWebhook(env, {
    type: 'payment.succeeded',
    timestamp: new Date(t0).toISOString(),
    data: {
      payment_id: 'pay_dup_2',
      total_amount: 499,
      currency: 'USD',
      customer: { email: 'dup@example.com' },
      product_cart: [{ product_id: 'pdt_test_credits_200', quantity: 1 }],
      metadata: { order_id: ord2 },
    },
  }, { webhookId: 'msg_dup_2', nowMs: t0 });
  assert.equal((await wh2.json()).fulfilled, true);

  const st1 = await (await handleOrderStatus(
    new Request(`https://photoanim.net/api/order-status?order=${ord1}&token=${BROWSER_TOKEN}`),
    env
  )).json();
  const st2 = await (await handleOrderStatus(
    new Request(`https://photoanim.net/api/order-status?order=${ord2}&token=${BROWSER_TOKEN}`),
    env
  )).json();
  assert.notEqual(st1.creditCode, st2.creditCode);

  // 2. Partial refund on ord1 (460 EUR cents billed) revokes proportional credits only, and never touches ord2 (BUG_0004 + BUG_0002)
  const partRef = await sendSignedWebhook(env, {
    type: 'refund.succeeded',
    timestamp: new Date(t0).toISOString(),
    data: { refund_id: 'ref_part_1', payment_id: 'pay_dup_1', amount: 250, currency: 'EUR', is_partial: true, metadata: { order_id: ord1 } },
  }, { webhookId: 'msg_part_ref', nowMs: t0 });
  const partBody = await partRef.json();
  assert.equal(partBody.partial, true);
  assert.equal(partBody.creditsRevoked, 109); // ceil(200 * 250 / 460) = 109 (EUR billing denominator)

  const cc1After = await (await handleCreditsStatus(
    new Request('https://photoanim.net/api/credits/status', { headers: { 'X-Credit-Code': st1.creditCode } }),
    env
  )).json();
  const cc2After = await (await handleCreditsStatus(
    new Request('https://photoanim.net/api/credits/status', { headers: { 'X-Credit-Code': st2.creditCode } }),
    env
  )).json();
  assert.equal(cc1After.creditsBalance, 91);
  assert.equal(cc2After.creditsBalance, 200);

  // 3. Stale subscription.on_hold after newer subscription.renewed is ignored (BUG_0003)
  await sendSignedWebhook(env, {
    type: 'subscription.renewed',
    timestamp: '2026-11-29T12:05:00Z',
    data: {
      subscription_id: 'sub_order_test',
      product_id: 'pdt_test_pro_monthly',
      recurring_pre_tax_amount: 999,
      currency: 'USD',
      next_billing_date: '2026-12-29T12:05:00Z',
      customer: { email: 'sub@example.com' },
    },
  }, { webhookId: 'msg_sub_new', nowMs: t0 });

  const staleHold = await sendSignedWebhook(env, {
    type: 'subscription.on_hold',
    timestamp: '2026-11-29T12:01:00Z',
    data: { subscription_id: 'sub_order_test' },
  }, { webhookId: 'msg_sub_old_hold', nowMs: t0 });
  assert.equal((await staleHold.json()).ignored, 'stale_subscription_event');

  // 4. Per-IP daily cap stops free-pass email rotation from same IP (SEC_0002)
  const ip = '198.51.100.99';
  const fpA = await (await claimFreePass(env, 'a@gmail.com', { ip: ip, now: () => t0 })).json();
  for (let i = 0; i < 5; i++) {
    const r = await handleConvert(
      new Request('https://photoanim.net/api/convert', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'CF-Connecting-IP': ip, 'X-Client-Token': fpA.token },
        body: JSON.stringify({ images: [{ mimeType: 'image/png', data: SAMPLE_PNG_B64 }] }),
      }),
      env,
      { fetch: fakeGeminiFetch(['general']), now: () => t0 }
    );
    assert.equal(r.status, 200);
  }
  const fpB = await (await claimFreePass(env, 'b@gmail.com', { ip: ip, now: () => t0 })).json();
  const blockedB = await handleConvert(
    new Request('https://photoanim.net/api/convert', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'CF-Connecting-IP': ip, 'X-Client-Token': fpB.token },
      body: JSON.stringify({ images: [{ mimeType: 'image/png', data: SAMPLE_PNG_B64 }] }),
    }),
    env,
    { fetch: fakeGeminiFetch(['general']), now: () => t0 }
  );
  assert.equal(blockedB.status, 402);
  assert.equal((await blockedB.json()).code, 'FREE_QUOTA_EXCEEDED');

  // 5. Oversized Content-Length rejected with 413 before buffering (SEC_0003)
  const tooBig = await handleConvert(
    new Request('https://photoanim.net/api/convert', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Content-Length': String(80 * 1024 * 1024) },
      body: '{}',
    }),
    env,
    { fetch: fakeGeminiFetch(['general']) }
  );
  assert.equal(tooBig.status, 413);

  // 6. Best-effort history: prompts still returned if prompt_history table write fails (BUG_0005)
  env.DB._db.exec('DROP TABLE prompt_history');
  const convNoHist = await handleConvert(
    new Request('https://photoanim.net/api/convert', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-Credit-Code': st2.creditCode },
      body: JSON.stringify({ images: [{ mimeType: 'image/png', data: SAMPLE_PNG_B64 }] }),
    }),
    env,
    { fetch: fakeGeminiFetch(['midjourney', 'flux', 'nano_banana', 'general']), now: () => t0 }
  );
  assert.equal(convNoHist.status, 200);
  const convNoHistBody = await convNoHist.json();
  assert.equal(convNoHistBody.historySaved, false);
  assert.ok(convNoHistBody.results[0].prompts.midjourney);
});

test('refund regressions: partial status/recovery, split rounding, failed batch retry, overlapping CAS', async () => {
  const env = makeEnv();
  const t0 = Date.parse('2026-11-29T12:00:00Z');

  // Create and pay a $4.99 (200 credits) order
  const co = await (await handleCheckout(
    new Request('https://photoanim.net/api/checkout', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ plan: 'credits_200', email: 'refund@example.com', token: BROWSER_TOKEN }),
    }),
    env,
    {
      fetch: async () => new Response(JSON.stringify({
        session_id: 'cks_ref_1',
        checkout_url: 'https://test.checkout.dodopayments.com/session/cks_ref_1',
      }), { status: 200 }),
      now: () => t0,
    }
  )).json();

  await sendSignedWebhook(
    env,
    {
      type: 'payment.succeeded',
      timestamp: new Date(t0).toISOString(),
      data: {
        payment_id: 'pay_ref_1',
        total_amount: 499,
        currency: 'USD',
        customer: { email: 'refund@example.com' },
        product_cart: [{ product_id: 'pdt_test_credits_200', quantity: 1 }],
        metadata: { order_id: co.orderId },
      },
    },
    { webhookId: 'msg_pay_ref_1', nowMs: t0 }
  );

  // 1. Failed refund batch does NOT commit webhook_events, so retry succeeds (BUG_0002)
  const origBatch = env.DB.batch.bind(env.DB);
  let failOnce = true;
  env.DB.batch = async (stmts) => {
    if (failOnce) {
      failOnce = false;
      throw new Error('transient D1 error');
    }
    return origBatch(stmts);
  };

  await assert.rejects(
    () => sendSignedWebhook(
      env,
      {
        type: 'refund.succeeded',
        timestamp: new Date(t0).toISOString(),
        data: { payment_id: 'pay_ref_1', amount: 100, currency: 'USD' },
      },
      { webhookId: 'msg_ref_split_1', nowMs: t0 }
    ),
    /transient D1 error/
  );
  // Receipt must NOT have been committed
  const receiptAfterFail = await env.DB.prepare(
    'SELECT 1 FROM webhook_events WHERE webhook_id = ?1'
  ).bind('msg_ref_split_1').first();
  assert.equal(receiptAfterFail, null);

  // Retry same webhook-id succeeds and revokes 41 credits (ceil(200 * 100 / 499))
  const ref1 = await (await sendSignedWebhook(
    env,
    {
      type: 'refund.succeeded',
      timestamp: new Date(t0).toISOString(),
      data: { payment_id: 'pay_ref_1', amount: 100, currency: 'USD' },
    },
    { webhookId: 'msg_ref_split_1', nowMs: t0 }
  )).json();
  assert.equal(ref1.refunded, true);
  assert.equal(ref1.partial, true);
  assert.equal(ref1.creditsRevoked, 41);

  // 2. Partially refunded order still accessible via /api/order-status and /api/credits/recover (BUG_0001)
  const stPartial = await (await handleOrderStatus(
    new Request(`https://photoanim.net/api/order-status?order=${co.orderId}&token=${BROWSER_TOKEN}`),
    env
  )).json();
  assert.equal(stPartial.paid, true);
  assert.equal(stPartial.status, 'partially_refunded');
  assert.equal(stPartial.creditsBalance, 159);

  const recPartial = await (await handleCreditsRecover(
    new Request('https://photoanim.net/api/credits/recover', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'refund@example.com', orderId: co.orderId }),
    }),
    env
  )).json();
  assert.equal(recPartial.recovered, true);
  assert.equal(recPartial.creditCode, stPartial.creditCode);
  assert.equal(recPartial.creditsBalance, 159);

  // 3 & 4. Overlapping refund CAS retry + cumulative split rounding (BUG_0003 & BUG_0004)
  // Simulate a concurrent $1.00 refund committing after the outer refund reads the order
  let injectOverlap = true;
  env.DB.batch = async (stmts) => {
    if (injectOverlap) {
      injectOverlap = false;
      // Concurrent refund ($1.00, msg_ref_split_2) commits first while msg_ref_split_3 is mid-flight
      env.DB.batch = origBatch;
      const conc = await (await sendSignedWebhook(
        env,
        {
          type: 'refund.succeeded',
          timestamp: new Date(t0).toISOString(),
          data: { payment_id: 'pay_ref_1', amount: 100, currency: 'USD' },
        },
        { webhookId: 'msg_ref_split_2', nowMs: t0 }
      )).json();
      assert.equal(conc.refunded, true);
      // Cumulative 200 cents -> ceil(200 * 200 / 499) = 81; delta = 81 - 41 = 40 (not 41!)
      assert.equal(conc.creditsRevoked, 40);
    }
    return origBatch(stmts);
  };

  // Outer refund ($1.00, msg_ref_split_3) hits CAS mismatch, retries, and applies on top of 200 cents -> 300 cents
  const ref3 = await (await sendSignedWebhook(
    env,
    {
      type: 'refund.succeeded',
      timestamp: new Date(t0).toISOString(),
      data: { payment_id: 'pay_ref_1', amount: 100, currency: 'USD' },
    },
    { webhookId: 'msg_ref_split_3', nowMs: t0 }
  )).json();
  assert.equal(ref3.refunded, true);
  assert.equal(ref3.partial, true);
  // Cumulative 300 cents -> ceil(200 * 300 / 499) = 121; delta = 121 - 81 = 40
  assert.equal(ref3.creditsRevoked, 40);

  const ordAfter = await env.DB.prepare('SELECT status, refunded_amount_cents FROM orders WHERE id = ?1')
    .bind(co.orderId).first();
  assert.equal(ordAfter.status, 'partially_refunded');
  assert.equal(ordAfter.refunded_amount_cents, 300);

  const ccAfter = await env.DB.prepare('SELECT credits_balance FROM credit_codes WHERE code = ?1')
    .bind(stPartial.creditCode).first();
  // 200 - 121 = 79 remaining (exact match with a single $3.00 refund)
  assert.equal(ccAfter.credits_balance, 79);

  // 5. Partial refund hitting floor during a failing conversion + final refund must leave 0 credits
  // Simulate a 10-image conversion whose Gemini call triggers a $1.90 partial refund (flooring balance to 0)
  // before failing and rolling back the 10 reserved credits.
  const tenImages = Array.from({ length: 10 }, () => ({ mimeType: 'image/png', data: SAMPLE_PNG_B64 }));
  const convFail = await handleConvert(
    new Request('https://photoanim.net/api/convert', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-Credit-Code': stPartial.creditCode },
      body: JSON.stringify({ images: tenImages }),
    }),
    env,
    {
      fetch: async () => {
        // $1.90 partial refund arrives mid-flight -> cumulative 490/499 -> revokes 76 (69 -> 0 floor)
        await sendSignedWebhook(
          env,
          {
            type: 'refund.succeeded',
            timestamp: new Date(t0).toISOString(),
            data: { payment_id: 'pay_ref_1', amount: 190, currency: 'USD' },
          },
          { webhookId: 'msg_ref_split_4', nowMs: t0 }
        );
        return new Response('upstream failure', { status: 500 });
      },
      now: () => t0,
    }
  );
  assert.equal(convFail.status, 502);
  // Rollback MUST be capped by cumulative refund (490/499 -> 197 revoked -> max 3 credits remaining, never 10)
  const ccMid = await env.DB.prepare('SELECT credits_balance FROM credit_codes WHERE code = ?1')
    .bind(stPartial.creditCode).first();
  assert.equal(ccMid.credits_balance, 3);

  // Final $0.09 refund completes the full refund: must zero the entire balance
  const refFinal = await (await sendSignedWebhook(
    env,
    {
      type: 'refund.succeeded',
      timestamp: new Date(t0).toISOString(),
      data: { payment_id: 'pay_ref_1', amount: 9, currency: 'USD' },
    },
    { webhookId: 'msg_ref_split_5', nowMs: t0 }
  )).json();
  assert.equal(refFinal.refunded, true);
  assert.equal(refFinal.partial, false);
  const ccZero = await env.DB.prepare('SELECT credits_balance FROM credit_codes WHERE code = ?1')
    .bind(stPartial.creditCode).first();
  assert.equal(ccZero.credits_balance, 0);
});

test('QA fixes: test-mode lock, refund currency/is_partial/refund_id/409, sub tombstones & concurrency, streaming cap, log privacy, free-pass IP remaining, recovery negative', async () => {
  const env = makeEnv();
  const t0 = Date.parse('2026-11-29T12:00:00Z');

  // QA #1: Non-test DODO_ENVIRONMENT is blocked with 503 and NEVER calls fetch
  let fetchCalled = false;
  const liveEnv = makeEnv({ DODO_ENVIRONMENT: 'live' });
  const liveCo = await handleCheckout(
    new Request('https://photoanim.net/api/checkout', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ plan: 'credits_200', email: 'live@example.com', token: BROWSER_TOKEN }),
    }),
    liveEnv,
    {
      fetch: async () => {
        fetchCalled = true;
        return new Response('{}', { status: 200 });
      },
      now: () => t0,
    }
  );
  assert.equal(liveCo.status, 503);
  assert.equal(fetchCalled, false);
  const liveWh = await sendSignedWebhook(
    liveEnv,
    { type: 'payment.succeeded', data: {} },
    { webhookId: 'msg_live_block', nowMs: t0 }
  );
  assert.equal(liveWh.status, 503);

  // QA #2 & #3: Adaptive Currency (EUR charge settled in USD) -> refund in EUR uses EUR denominator,
  // mismatched currency is rejected with 422, duplicate refund_id across different webhook-id is deduplicated,
  // and out-of-order refund before payment.succeeded returns 409 for retry.
  const coEur = await (await handleCheckout(
    new Request('https://photoanim.net/api/checkout', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ plan: 'credits_200', email: 'eur@example.com', token: BROWSER_TOKEN }),
    }),
    env,
    {
      fetch: async () => new Response(JSON.stringify({
        session_id: 'cks_eur_ref',
        checkout_url: 'https://test.checkout.dodopayments.com/session/cks_eur_ref',
      }), { status: 200 }),
      now: () => t0,
    }
  )).json();

  // Out-of-order refund arriving while order is still pending -> HTTP 409 (not silently 200)
  const oooRef = await sendSignedWebhook(
    env,
    {
      type: 'refund.succeeded',
      timestamp: new Date(t0).toISOString(),
      data: { refund_id: 'ref_eur_1', payment_id: 'pay_eur_ref', amount: 230, currency: 'EUR', is_partial: true },
    },
    { webhookId: 'msg_eur_ooo_1', nowMs: t0 }
  );
  assert.equal(oooRef.status, 409);

  // Now payment.succeeded arrives (460 EUR cents billed, 499 USD cents settled)
  await sendSignedWebhook(
    env,
    {
      type: 'payment.succeeded',
      timestamp: new Date(t0).toISOString(),
      data: {
        payment_id: 'pay_eur_ref',
        total_amount: 460,
        currency: 'EUR',
        settlement_amount: 499,
        settlement_currency: 'USD',
        customer: { email: 'eur@example.com' },
        product_cart: [{ product_id: 'pdt_test_credits_200', quantity: 1 }],
        metadata: { order_id: coEur.orderId },
      },
    },
    { webhookId: 'msg_eur_pay_1', nowMs: t0 }
  );

  // Incomplete refund payloads rejected with 422 (never guess full refund or currency)
  const missingAmtRef = await sendSignedWebhook(
    env,
    {
      type: 'refund.succeeded',
      timestamp: new Date(t0).toISOString(),
      data: { refund_id: 'ref_eur_noamt', payment_id: 'pay_eur_ref', currency: 'EUR', is_partial: true },
    },
    { webhookId: 'msg_eur_noamt', nowMs: t0 }
  );
  assert.equal(missingAmtRef.status, 422);
  const missingCurrRef = await sendSignedWebhook(
    env,
    {
      type: 'refund.succeeded',
      timestamp: new Date(t0).toISOString(),
      data: { refund_id: 'ref_eur_nocurr', payment_id: 'pay_eur_ref', amount: 100, is_partial: true },
    },
    { webhookId: 'msg_eur_nocurr', nowMs: t0 }
  );
  assert.equal(missingCurrRef.status, 422);

  // Mismatched currency partial refund (GBP on EUR-billed/USD-settled order) -> 422
  const badCurrRef = await sendSignedWebhook(
    env,
    {
      type: 'refund.succeeded',
      timestamp: new Date(t0).toISOString(),
      data: { refund_id: 'ref_eur_badcurr', payment_id: 'pay_eur_ref', amount: 100, currency: 'GBP', is_partial: true },
    },
    { webhookId: 'msg_eur_badcurr', nowMs: t0 }
  );
  assert.equal(badCurrRef.status, 422);

  // Settlement-currency (USD) partial refund on EUR-billed/USD-settled order succeeds using settlement denominator
  const coSettle = await (await handleCheckout(
    new Request('https://photoanim.net/api/checkout', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ plan: 'credits_200', email: 'settle@example.com', token: BROWSER_TOKEN }),
    }),
    env,
    {
      fetch: async () => new Response(JSON.stringify({
        session_id: 'cks_settle_usd',
        checkout_url: 'https://test.checkout.dodopayments.com/session/cks_settle_usd',
      }), { status: 200 }),
      now: () => t0,
    }
  )).json();
  await sendSignedWebhook(
    env,
    {
      type: 'payment.succeeded',
      timestamp: new Date(t0).toISOString(),
      data: {
        payment_id: 'pay_settle_usd',
        total_amount: 460,
        currency: 'EUR',
        settlement_amount: 499,
        settlement_currency: 'USD',
        customer: { email: 'settle@example.com' },
        product_cart: [{ product_id: 'pdt_test_credits_200', quantity: 1 }],
        metadata: { order_id: coSettle.orderId },
      },
    },
    { webhookId: 'msg_settle_pay_1', nowMs: t0 }
  );
  const settleRef = await (await sendSignedWebhook(
    env,
    {
      type: 'refund.succeeded',
      timestamp: new Date(t0).toISOString(),
      data: { refund_id: 'ref_settle_usd_1', payment_id: 'pay_settle_usd', amount: 250, currency: 'USD', is_partial: true },
    },
    { webhookId: 'msg_settle_ref_1', nowMs: t0 }
  )).json();
  assert.equal(settleRef.refunded, true);
  assert.equal(settleRef.partial, true);
  assert.equal(settleRef.creditsRevoked, 101); // ceil(200 * 250 / 499) = 101 (USD settlement denominator)

  // Explicit full refund after a USD settlement partial refund keeps USD units (499, not 460 EUR)
  const settleFullRef = await (await sendSignedWebhook(
    env,
    {
      type: 'refund.succeeded',
      timestamp: new Date(t0 + 100).toISOString(),
      data: { refund_id: 'ref_settle_usd_full', payment_id: 'pay_settle_usd', is_partial: false },
    },
    { webhookId: 'msg_settle_ref_full', nowMs: t0 }
  )).json();
  assert.equal(settleFullRef.refunded, true);
  assert.equal(settleFullRef.partial, false);
  const settleOrd = await env.DB.prepare('SELECT refunded_amount_cents, refunded_currency FROM orders WHERE id = ?1')
    .bind(coSettle.orderId).first();
  assert.equal(settleOrd.refunded_amount_cents, 499);
  assert.equal(settleOrd.refunded_currency, 'USD');

  // Same-currency EUR partial refund (230 / 460 = 50% -> 100 credits revoked)
  const okEurRef = await (await sendSignedWebhook(
    env,
    {
      type: 'refund.succeeded',
      timestamp: new Date(t0).toISOString(),
      data: { refund_id: 'ref_eur_1', payment_id: 'pay_eur_ref', amount: 230, currency: 'EUR', is_partial: true },
    },
    { webhookId: 'msg_eur_ref_retry', nowMs: t0 }
  )).json();
  assert.equal(okEurRef.refunded, true);
  assert.equal(okEurRef.partial, true);
  assert.equal(okEurRef.creditsRevoked, 100);

  // Same refund_id delivered under a DIFFERENT webhook-id -> deduplicated (no double revoke)
  const dupRefundId = await (await sendSignedWebhook(
    env,
    {
      type: 'refund.succeeded',
      timestamp: new Date(t0).toISOString(),
      data: { refund_id: 'ref_eur_1', payment_id: 'pay_eur_ref', amount: 230, currency: 'EUR', is_partial: true },
    },
    { webhookId: 'msg_eur_ref_diff_wh', nowMs: t0 }
  )).json();
  assert.equal(dupRefundId.duplicate, true);

  // Recovery negative tests: wrong email or wrong orderId rejected with 404
  const badEmailRec = await handleCreditsRecover(
    new Request('https://photoanim.net/api/credits/recover', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'wrong@example.com', orderId: coEur.orderId }),
    }),
    env
  );
  assert.equal(badEmailRec.status, 404);
  const badOrdRec = await handleCreditsRecover(
    new Request('https://photoanim.net/api/credits/recover', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'eur@example.com', orderId: 'pa_ord_000000000000000000000000' }),
    }),
    env
  );
  assert.equal(badOrdRec.status, 404);

  // Dodo explicit is_partial: false forces full refund even if amount < total
  const explicitFull = await (await sendSignedWebhook(
    env,
    {
      type: 'refund.succeeded',
      timestamp: new Date(t0).toISOString(),
      data: { refund_id: 'ref_eur_full', payment_id: 'pay_eur_ref', amount: 10, currency: 'EUR', is_partial: false },
    },
    { webhookId: 'msg_eur_ref_full', nowMs: t0 }
  )).json();
  assert.equal(explicitFull.refunded, true);
  assert.equal(explicitFull.partial, false);

  // QA #4: Pre-arrival subscription termination tombstone prevents older subscription.active from activating
  await sendSignedWebhook(
    env,
    {
      type: 'subscription.expired',
      timestamp: '2026-11-29T12:10:00Z',
      data: { subscription_id: 'sub_tombstone_1' },
    },
    { webhookId: 'msg_sub_tomb_1', nowMs: t0 }
  );
  const staleAct = await (await sendSignedWebhook(
    env,
    {
      type: 'subscription.active',
      timestamp: '2026-11-29T12:00:00Z',
      data: {
        subscription_id: 'sub_tombstone_1',
        product_id: 'pdt_test_pro_monthly',
        recurring_pre_tax_amount: 999,
        currency: 'USD',
        next_billing_date: '2026-12-29T12:00:00Z',
        customer: { email: 'tomb@example.com' },
      },
    },
    { webhookId: 'msg_sub_tomb_old_act', nowMs: t0 }
  )).json();
  assert.equal(staleAct.ignored, 'stale_subscription_event');
  const tombSub = await env.DB.prepare('SELECT status FROM subscriptions WHERE dodo_subscription_id = ?1')
    .bind('sub_tombstone_1').first();
  assert.equal(tombSub.status, 'expired');

  // Pre-arrival subscription.cancelled tombstone hydrated by older subscription.active preserves grace-period access
  const coCancelRace = await (await handleCheckout(
    new Request('https://photoanim.net/api/checkout', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ plan: 'pro_monthly', email: 'cancelrace@example.com', token: BROWSER_TOKEN }),
    }),
    env,
    {
      fetch: async () => new Response(JSON.stringify({
        session_id: 'cks_cancel_race',
        checkout_url: 'https://test.checkout.dodopayments.com/session/cks_cancel_race',
      }), { status: 200 }),
      now: () => t0,
    }
  )).json();
  await sendSignedWebhook(
    env,
    {
      type: 'subscription.cancelled',
      timestamp: '2026-11-29T12:10:00Z',
      data: { subscription_id: 'sub_cancel_race_1' },
    },
    { webhookId: 'msg_sub_cancel_race_1', nowMs: t0 }
  );
  const hydrated = await (await sendSignedWebhook(
    env,
    {
      type: 'subscription.active',
      timestamp: '2026-11-29T12:00:00Z',
      data: {
        subscription_id: 'sub_cancel_race_1',
        product_id: 'pdt_test_pro_monthly',
        recurring_pre_tax_amount: 999,
        currency: 'USD',
        next_billing_date: '2026-12-29T12:00:00Z',
        customer: { email: 'cancelrace@example.com' },
        metadata: { order_id: coCancelRace.orderId },
      },
    },
    { webhookId: 'msg_sub_cancel_race_act', nowMs: t0 }
  )).json();
  assert.equal(hydrated.tombstoneHydrated, true);
  const raceOrderStatus = await (await handleOrderStatus(
    new Request(`https://photoanim.net/api/order-status?order=${coCancelRace.orderId}&token=${BROWSER_TOKEN}`),
    env
  )).json();
  assert.equal(raceOrderStatus.status, 'paid');
  assert.ok(raceOrderStatus.creditCode);
  const raceQuota = await (await handleQuota(
    new Request('https://photoanim.net/api/quota', {
      headers: { 'X-Credit-Code': raceOrderStatus.creditCode },
    }),
    env,
    { now: () => t0 }
  )).json();
  assert.equal(raceQuota.tier, 'pro_monthly');
  assert.equal(raceQuota.subscriptionStatus, 'cancelled');

  // Subscription refund (matched via payment_id saved by deferred payment.succeeded) immediately terminates
  // locally AND calls Dodo Test Mode PATCH /subscriptions/{id} to stop renewals
  const coSub = await (await handleCheckout(
    new Request('https://photoanim.net/api/checkout', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ plan: 'pro_monthly', email: 'subref@example.com', token: BROWSER_TOKEN }),
    }),
    env,
    {
      fetch: async () => new Response(JSON.stringify({
        session_id: 'cks_sub_ref',
        checkout_url: 'https://test.checkout.dodopayments.com/session/cks_sub_ref',
      }), { status: 200 }),
      now: () => t0,
    }
  )).json();
  await sendSignedWebhook(
    env,
    {
      type: 'payment.succeeded',
      timestamp: new Date(t0).toISOString(),
      data: {
        payment_id: 'pay_sub_ref_only_1',
        subscription_id: 'sub_ref_term_1',
        metadata: { order_id: coSub.orderId },
      },
    },
    { webhookId: 'msg_sub_ref_pay', nowMs: t0 }
  );
  await sendSignedWebhook(
    env,
    {
      type: 'subscription.active',
      timestamp: new Date(t0).toISOString(),
      data: {
        subscription_id: 'sub_ref_term_1',
        product_id: 'pdt_test_pro_monthly',
        recurring_pre_tax_amount: 999,
        currency: 'USD',
        next_billing_date: '2026-12-29T12:00:00Z',
        customer: { email: 'subref@example.com' },
        metadata: { order_id: coSub.orderId },
      },
    },
    { webhookId: 'msg_sub_ref_act', nowMs: t0 }
  );
  const dodoCancelCalls = [];
  const subRefRes = await (await sendSignedWebhook(
    env,
    {
      type: 'refund.succeeded',
      timestamp: new Date(t0 + 1000).toISOString(),
      data: {
        refund_id: 'ref_sub_1',
        payment_id: 'pay_sub_ref_only_1',
        amount: 999,
        currency: 'USD',
        is_partial: false,
      },
    },
    {
      webhookId: 'msg_sub_ref_refund',
      nowMs: t0,
      fetch: async (url, init) => {
        dodoCancelCalls.push({ url, method: init.method, body: init.body });
        return new Response(JSON.stringify({ status: 'cancelled' }), { status: 200 });
      },
    }
  )).json();
  assert.equal(subRefRes.subscriptionTerminated, true);
  assert.equal(subRefRes.dodoCancelled, true);
  assert.equal(dodoCancelCalls.length, 1);
  assert.equal(dodoCancelCalls[0].method, 'PATCH');
  assert.ok(dodoCancelCalls[0].url.endsWith('/subscriptions/sub_ref_term_1'));
  const subAfterRef = await env.DB.prepare('SELECT status FROM subscriptions WHERE dodo_subscription_id = ?1')
    .bind('sub_ref_term_1').first();
  assert.equal(subAfterRef.status, 'refunded');

  // QA #4: `refunded` is strictly terminal — same-timestamp renewal, later renewal, and later cancel cannot overwrite it
  const sameTsRenew = await (await sendSignedWebhook(
    env,
    {
      type: 'subscription.renewed',
      timestamp: new Date(t0 + 1000).toISOString(),
      data: {
        subscription_id: 'sub_ref_term_1',
        product_id: 'pdt_test_pro_monthly',
        recurring_pre_tax_amount: 999,
        currency: 'USD',
        next_billing_date: '2027-01-29T12:00:00Z',
        customer: { email: 'subref@example.com' },
      },
    },
    { webhookId: 'msg_sub_ref_same_ts_renew', nowMs: t0 }
  )).json();
  assert.equal(sameTsRenew.ignored, 'subscription_refunded_terminal');
  const laterRenew = await (await sendSignedWebhook(
    env,
    {
      type: 'subscription.renewed',
      timestamp: new Date(t0 + 60000).toISOString(),
      data: {
        subscription_id: 'sub_ref_term_1',
        product_id: 'pdt_test_pro_monthly',
        recurring_pre_tax_amount: 999,
        currency: 'USD',
        next_billing_date: '2027-01-29T12:00:00Z',
        customer: { email: 'subref@example.com' },
      },
    },
    { webhookId: 'msg_sub_ref_later_renew', nowMs: t0 }
  )).json();
  assert.equal(laterRenew.ignored, 'subscription_refunded_terminal');
  const laterCancel = await (await sendSignedWebhook(
    env,
    {
      type: 'subscription.cancelled',
      timestamp: new Date(t0 + 120000).toISOString(),
      data: { subscription_id: 'sub_ref_term_1', cancelled_at: new Date(t0 + 120000).toISOString() },
    },
    { webhookId: 'msg_sub_ref_later_cancel', nowMs: t0 }
  )).json();
  assert.equal(laterCancel.ignored, 'stale_subscription_event');
  const subStillRefunded = await env.DB.prepare('SELECT status FROM subscriptions WHERE dodo_subscription_id = ?1')
    .bind('sub_ref_term_1').first();
  assert.equal(subStillRefunded.status, 'refunded');

  // QA New Blockers #1 & #2: Renewal payment refund (payment_id-only), Dodo cancel 500 -> HTTP 502 retry -> 200 success -> duplicate idempotency,
  // and unrelated one-time credit pack for the same email remains untouched
  const coOneTimeSameEmail = await (await handleCheckout(
    new Request('https://photoanim.net/api/checkout', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ plan: 'credits_200', email: 'renewref@example.com', token: BROWSER_TOKEN }),
    }),
    env,
    {
      fetch: async () => new Response(JSON.stringify({
        session_id: 'cks_same_email_ot',
        checkout_url: 'https://test.checkout.dodopayments.com/session/cks_same_email_ot',
      }), { status: 200 }),
      now: () => t0,
    }
  )).json();
  await sendSignedWebhook(
    env,
    {
      type: 'payment.succeeded',
      timestamp: new Date(t0).toISOString(),
      data: {
        payment_id: 'pay_same_email_ot',
        total_amount: 499,
        currency: 'USD',
        customer: { email: 'renewref@example.com' },
        product_cart: [{ product_id: 'pdt_test_credits_200', quantity: 1 }],
        metadata: { order_id: coOneTimeSameEmail.orderId },
      },
    },
    { webhookId: 'msg_same_email_ot_pay', nowMs: t0 }
  );
  const otStatusBefore = await (await handleOrderStatus(
    new Request(`https://photoanim.net/api/order-status?order=${coOneTimeSameEmail.orderId}&token=${BROWSER_TOKEN}`),
    env
  )).json();
  assert.equal(otStatusBefore.creditsBalance, 200);

  // Activate subscription + record a RENEWAL payment.succeeded (no order metadata)
  await sendSignedWebhook(
    env,
    {
      type: 'subscription.active',
      timestamp: new Date(t0).toISOString(),
      data: {
        subscription_id: 'sub_renew_retry_1',
        product_id: 'pdt_test_pro_monthly',
        recurring_pre_tax_amount: 999,
        currency: 'USD',
        next_billing_date: '2026-12-29T12:00:00Z',
        customer: { email: 'renewref@example.com' },
      },
    },
    { webhookId: 'msg_sub_renew_act', nowMs: t0 }
  );
  await sendSignedWebhook(
    env,
    {
      type: 'payment.succeeded',
      timestamp: new Date(t0 + 500).toISOString(),
      data: {
        payment_id: 'pay_sub_renewal_cycle2',
        subscription_id: 'sub_renew_retry_1',
        total_amount: 999,
        currency: 'USD',
      },
    },
    { webhookId: 'msg_sub_renew_pay2', nowMs: t0 }
  );
  // Attempt #1: official payment_id-only refund payload, Dodo PATCH /subscriptions fails with 500 -> Worker returns 502 (local terminated, no receipt)
  const renewRefEvent = {
    type: 'refund.succeeded',
    timestamp: new Date(t0 + 2000).toISOString(),
    data: { refund_id: 'ref_renew_cycle2', payment_id: 'pay_sub_renewal_cycle2', amount: 999, currency: 'USD', is_partial: false },
  };
  const renewRefFail = await sendSignedWebhook(env, renewRefEvent, {
    webhookId: 'msg_sub_renew_ref',
    nowMs: t0,
    fetch: async () => new Response('dodo down', { status: 500 }),
  });
  assert.equal(renewRefFail.status, 502);
  // Attempt #2: Dodo retries same webhook -> PATCH succeeds -> 200 dodoCancelled: true
  let renewCancelCalls = 0;
  const renewRefOk = await sendSignedWebhook(env, renewRefEvent, {
    webhookId: 'msg_sub_renew_ref',
    nowMs: t0,
    fetch: async () => {
      renewCancelCalls++;
      return new Response(JSON.stringify({ status: 'cancelled' }), { status: 200 });
    },
  });
  assert.equal(renewRefOk.status, 200);
  assert.equal((await renewRefOk.json()).dodoCancelled, true);
  assert.equal(renewCancelCalls, 1);
  // Attempt #3: duplicate webhook returns duplicate: true without calling Dodo again
  const renewRefDup = await sendSignedWebhook(env, renewRefEvent, {
    webhookId: 'msg_sub_renew_ref',
    nowMs: t0,
    fetch: async () => {
      renewCancelCalls++;
      return new Response(JSON.stringify({ status: 'cancelled' }), { status: 200 });
    },
  });
  assert.equal((await renewRefDup.json()).duplicate, true);
  assert.equal(renewCancelCalls, 1);
  // Unrelated one-time credit pack for the same email is completely untouched (still 200 credits)
  const otStatusAfter = await (await handleOrderStatus(
    new Request(`https://photoanim.net/api/order-status?order=${coOneTimeSameEmail.orderId}&token=${BROWSER_TOKEN}`),
    env
  )).json();
  assert.equal(otStatusAfter.creditsBalance, 200);

  // QA #5: Valid maximum 10-image JSON batch succeeds with 200 and returns all 10 prompt sets
  const validTenBatch = await handleConvert(
    new Request('https://photoanim.net/api/convert', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-Credit-Code': otStatusAfter.creditCode },
      body: JSON.stringify({
        images: Array.from({ length: 10 }, () => ({ mimeType: 'image/png', data: SAMPLE_PNG_B64 })),
        formats: ['midjourney', 'flux', 'nano_banana', 'general'],
      }),
    }),
    env,
    { fetch: fakeGeminiFetch(['midjourney', 'flux', 'nano_banana', 'general']), now: () => t0 }
  );
  assert.equal(validTenBatch.status, 200);
  const validTenBody = await validTenBatch.json();
  assert.equal(validTenBody.results.length, 10);

  // QA #6: Gemini failure logs fixed diagnostic code/status only, never raw upstream body
  const secretLeakMarker = 'SENSITIVE_IMAGE_ECHO_MARKER_XYZ';
  const loggedArgs = [];
  const origConsoleError = console.error;
  console.error = (...args) => loggedArgs.push(JSON.stringify(args));
  try {
    const errRes = await handleConvert(
      new Request('https://photoanim.net/api/convert', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'CF-Connecting-IP': '203.0.113.55' },
        body: JSON.stringify({ images: [{ mimeType: 'image/png', data: SAMPLE_PNG_B64 }] }),
      }),
      env,
      {
        fetch: async () => new Response(`echo: ${secretLeakMarker}`, { status: 500 }),
        now: () => t0,
      }
    );
    assert.equal(errRes.status, 502);
  } finally {
    console.error = origConsoleError;
  }
  assert.equal(loggedArgs.some(line => line.includes(secretLeakMarker)), false);
  assert.equal(loggedArgs.some(line => line.includes('GEMINI_UPSTREAM_HTTP_ERROR')), true);

  // QA #7: handleFreePass returns remaining consistent with per-IP daily cap
  const sharedIp = '198.51.100.200';
  const fpFirst = await (await claimFreePass(env, 'ip1@gmail.com', { ip: sharedIp, now: () => t0 })).json();
  assert.equal(fpFirst.remaining, 5);
  for (let i = 0; i < 5; i++) {
    const r = await handleConvert(
      new Request('https://photoanim.net/api/convert', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'CF-Connecting-IP': sharedIp, 'X-Client-Token': fpFirst.token },
        body: JSON.stringify({ images: [{ mimeType: 'image/png', data: SAMPLE_PNG_B64 }] }),
      }),
      env,
      { fetch: fakeGeminiFetch(['general']), now: () => t0 }
    );
    assert.equal(r.status, 200);
  }
  const fpSecond = await (await claimFreePass(env, 'ip2@gmail.com', { ip: sharedIp, now: () => t0 })).json();
  assert.equal(fpSecond.remaining, 0);

  // QA #4b: Concurrent first subscription.active deliveries bind only a single active credit code
  const [concSub1, concSub2] = await Promise.all([
    sendSignedWebhook(
      env,
      {
        type: 'subscription.active',
        timestamp: new Date(t0).toISOString(),
        data: {
          subscription_id: 'sub_conc_single_code',
          product_id: 'pdt_test_pro_monthly',
          recurring_pre_tax_amount: 999,
          currency: 'USD',
          next_billing_date: '2026-12-29T12:00:00Z',
          customer: { email: 'concsub@example.com' },
        },
      },
      { webhookId: 'msg_conc_sub_1', nowMs: t0 }
    ),
    sendSignedWebhook(
      env,
      {
        type: 'subscription.active',
        timestamp: new Date(t0).toISOString(),
        data: {
          subscription_id: 'sub_conc_single_code',
          product_id: 'pdt_test_pro_monthly',
          recurring_pre_tax_amount: 999,
          currency: 'USD',
          next_billing_date: '2026-12-29T12:00:00Z',
          customer: { email: 'concsub@example.com' },
        },
      },
      { webhookId: 'msg_conc_sub_2', nowMs: t0 }
    ),
  ]);
  assert.equal(concSub1.status, 200);
  assert.equal(concSub2.status, 200);
  const activeCodes = await env.DB.prepare(
    `SELECT id FROM credit_codes WHERE email = 'concsub@example.com' AND subscription_status = 'active'`
  ).all();
  assert.equal(activeCodes.results.length, 1);

  // QA #5: Streaming byte cap rejects oversized body even when Content-Length header is omitted
  const oversizedStream = new ReadableStream({
    start(controller) {
      const chunk = new Uint8Array(10 * 1024 * 1024);
      for (let i = 0; i < 4; i++) controller.enqueue(chunk); // 40 MB > 28 MB cap
      controller.close();
    },
  });
  const streamRes = await handleConvert(
    new Request('https://photoanim.net/api/convert', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: oversizedStream,
      duplex: 'half',
    }),
    env,
    { fetch: fakeGeminiFetch(['general']), now: () => t0 }
  );
  assert.equal(streamRes.status, 413);
});

test('QA round 3 numeric regressions: incremental refund receipts, rollback with prior use (balance=5), 409 GET check, sub partial refund & renewal isolation', async () => {
  const env = makeEnv();
  const t0 = Date.UTC(2026, 10, 29, 14, 0, 0);

  // 1. Cross-currency order (460 EUR billed, 499 USD settled):
  //    250 USD partial refund + explicit full refund with no amount/currency
  //    -> order refunded_amount_cents = 499 USD, receipts = [250 USD, 249 USD] (sum 499, NOT 749).
  const coCross = await (await handleCheckout(
    new Request('https://photoanim.net/api/checkout', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ plan: 'credits_200', email: 'qa3-cross@example.com', token: BROWSER_TOKEN }),
    }),
    env,
    {
      fetch: async () => new Response(JSON.stringify({
        session_id: 'cks_qa3_cross',
        checkout_url: 'https://test.checkout.dodopayments.com/session/cks_qa3_cross',
      }), { status: 200 }),
      now: () => t0,
    }
  )).json();
  await sendSignedWebhook(
    env,
    {
      type: 'payment.succeeded',
      timestamp: new Date(t0).toISOString(),
      data: {
        payment_id: 'pay_qa3_cross',
        total_amount: 460,
        currency: 'EUR',
        settlement_amount: 499,
        settlement_currency: 'USD',
        product_cart: [{ product_id: 'pdt_test_credits_200', quantity: 1 }],
        metadata: { order_id: coCross.orderId, plan: 'credits_200' },
        customer: { email: 'qa3-cross@example.com' },
      },
    },
    { webhookId: 'msg_qa3_cross_pay', nowMs: t0 }
  );
  const crossP1 = await (await sendSignedWebhook(
    env,
    {
      type: 'refund.succeeded',
      timestamp: new Date(t0 + 1000).toISOString(),
      data: { refund_id: 'ref_qa3_cross_1', payment_id: 'pay_qa3_cross', amount: 250, currency: 'USD', is_partial: true },
    },
    { webhookId: 'msg_qa3_cross_r1', nowMs: t0 }
  )).json();
  assert.equal(crossP1.refunded, true);
  assert.equal(crossP1.partial, true);

  const crossFull = await (await sendSignedWebhook(
    env,
    {
      type: 'refund.succeeded',
      timestamp: new Date(t0 + 2000).toISOString(),
      data: { refund_id: 'ref_qa3_cross_2', payment_id: 'pay_qa3_cross', is_partial: false },
    },
    { webhookId: 'msg_qa3_cross_r2', nowMs: t0 }
  )).json();
  assert.equal(crossFull.refunded, true);
  assert.equal(crossFull.partial, false);

  const crossOrd = await env.DB.prepare('SELECT status, refunded_amount_cents, refunded_currency FROM orders WHERE id = ?1')
    .bind(coCross.orderId).first();
  assert.equal(crossOrd.status, 'refunded');
  assert.equal(crossOrd.refunded_amount_cents, 499);
  assert.equal(crossOrd.refunded_currency, 'USD');

  const crossReceipts = (await env.DB.prepare(
    'SELECT refund_id, amount_cents, currency, is_partial FROM processed_refunds WHERE order_id = ?1 ORDER BY created_at, refund_id'
  ).bind(coCross.orderId).all()).results;
  assert.equal(crossReceipts.length, 2);
  assert.equal(crossReceipts[0].amount_cents, 250);
  assert.equal(crossReceipts[0].currency, 'USD');
  assert.equal(crossReceipts[0].is_partial, 1);
  assert.equal(crossReceipts[1].amount_cents, 249);
  assert.equal(crossReceipts[1].currency, 'USD');
  assert.equal(crossReceipts[1].is_partial, 0);
  assert.equal(crossReceipts.reduce((s, r) => s + r.amount_cents, 0), 499);

  // Same-currency order (599 USD paid with tax, 499 USD settlement): explicit full refund records 599 USD
  const coSameCur = await (await handleCheckout(
    new Request('https://photoanim.net/api/checkout', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ plan: 'credits_200', email: 'qa3-samecur@example.com', token: BROWSER_TOKEN }),
    }),
    env,
    {
      fetch: async () => new Response(JSON.stringify({
        session_id: 'cks_qa3_samecur',
        checkout_url: 'https://test.checkout.dodopayments.com/session/cks_qa3_samecur',
      }), { status: 200 }),
      now: () => t0,
    }
  )).json();
  await sendSignedWebhook(
    env,
    {
      type: 'payment.succeeded',
      timestamp: new Date(t0).toISOString(),
      data: {
        payment_id: 'pay_qa3_samecur',
        total_amount: 599,
        currency: 'USD',
        settlement_amount: 499,
        settlement_currency: 'USD',
        product_cart: [{ product_id: 'pdt_test_credits_200', quantity: 1 }],
        metadata: { order_id: coSameCur.orderId, plan: 'credits_200' },
        customer: { email: 'qa3-samecur@example.com' },
      },
    },
    { webhookId: 'msg_qa3_samecur_pay', nowMs: t0 }
  );
  await sendSignedWebhook(
    env,
    {
      type: 'refund.succeeded',
      timestamp: new Date(t0 + 1000).toISOString(),
      data: { refund_id: 'ref_qa3_samecur_full', payment_id: 'pay_qa3_samecur', is_partial: false },
    },
    { webhookId: 'msg_qa3_samecur_ref', nowMs: t0 }
  );
  const sameCurOrd = await env.DB.prepare('SELECT refunded_amount_cents, refunded_currency FROM orders WHERE id = ?1')
    .bind(coSameCur.orderId).first();
  assert.equal(sameCurOrd.refunded_amount_cents, 599);
  assert.equal(sameCurOrd.refunded_currency, 'USD');

  // 2. Rollback with prior consumption:
  //    200 granted -> 100 used -> 10 reserved in-flight -> refund revokes 95 -> Gemini fails (502)
  //    -> final balance MUST be 5 (NOT 10).
  const coRoll = await (await handleCheckout(
    new Request('https://photoanim.net/api/checkout', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ plan: 'credits_200', email: 'qa3-roll@example.com', token: BROWSER_TOKEN }),
    }),
    env,
    {
      fetch: async () => new Response(JSON.stringify({
        session_id: 'cks_qa3_roll',
        checkout_url: 'https://test.checkout.dodopayments.com/session/cks_qa3_roll',
      }), { status: 200 }),
      now: () => t0,
    }
  )).json();
  await sendSignedWebhook(
    env,
    {
      type: 'payment.succeeded',
      timestamp: new Date(t0).toISOString(),
      data: {
        payment_id: 'pay_qa3_roll',
        total_amount: 499,
        currency: 'USD',
        product_cart: [{ product_id: 'pdt_test_credits_200', quantity: 1 }],
        metadata: { order_id: coRoll.orderId, plan: 'credits_200' },
        customer: { email: 'qa3-roll@example.com' },
      },
    },
    { webhookId: 'msg_qa3_roll_pay', nowMs: t0 }
  );
  const rollOrderSt = await (await handleOrderStatus(
    new Request(`https://photoanim.net/api/order-status?order=${coRoll.orderId}&token=${BROWSER_TOKEN}`),
    env
  )).json();
  const rollCode = rollOrderSt.creditCode;
  // Consume 100 credits via 10 successful 10-image batches (200 -> 100)
  for (let b = 0; b < 10; b++) {
    const okBatch = await handleConvert(
      new Request('https://photoanim.net/api/convert', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'X-Credit-Code': rollCode },
        body: JSON.stringify({
          images: Array.from({ length: 10 }, () => ({ mimeType: 'image/png', data: SAMPLE_PNG_B64 })),
          formats: ['general'],
        }),
      }),
      env,
      { fetch: fakeGeminiFetch(['general']), now: () => t0 }
    );
    assert.equal(okBatch.status, 200);
  }
  const balAfter100 = await env.DB.prepare('SELECT credits_balance FROM credit_codes WHERE code = ?1')
    .bind(rollCode).first();
  assert.equal(balAfter100.credits_balance, 100);

  // Start 10-image conversion (reserves 10 -> balance 90). While in-flight, signed partial refund revokes 95
  // (237 / 499 * 200 = 94.99 -> rounds to 95), then Gemini returns 500 -> Worker returns 502.
  let refundPromise = null;
  const failBatchRes = await handleConvert(
    new Request('https://photoanim.net/api/convert', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-Credit-Code': rollCode },
      body: JSON.stringify({
        images: Array.from({ length: 10 }, () => ({ mimeType: 'image/png', data: SAMPLE_PNG_B64 })),
        formats: ['general'],
      }),
    }),
    env,
    {
      fetch: async () => {
        if (!refundPromise) {
          refundPromise = sendSignedWebhook(
            env,
            {
              type: 'refund.succeeded',
              timestamp: new Date(t0 + 1000).toISOString(),
              data: { refund_id: 'ref_qa3_roll_95', payment_id: 'pay_qa3_roll', amount: 237, currency: 'USD', is_partial: true },
            },
            { webhookId: 'msg_qa3_roll_ref95', nowMs: t0 }
          ).then(r => r.json());
        }
        const refRes = await refundPromise;
        assert.equal(refRes.creditsRevoked, 95);
        return new Response('upstream error', { status: 500 });
      },
      now: () => t0,
    }
  );
  assert.equal(failBatchRes.status, 502);
  const balAfterRollback = await env.DB.prepare('SELECT credits_balance, credits_debt FROM credit_codes WHERE code = ?1')
    .bind(rollCode).first();
  assert.equal(balAfterRollback.credits_balance, 5);
  assert.equal(balAfterRollback.credits_debt, 0);

  // 3. Dodo subscription cancel 409/404 handling:
  //    409 + GET active -> 502 retryable (no receipt); 404 -> 502 retryable;
  //    409 + GET cancelled (remote cancelled, local receipt not persisted) -> 200 + receipt + duplicate on retry.
  await sendSignedWebhook(
    env,
    {
      type: 'subscription.active',
      timestamp: new Date(t0).toISOString(),
      data: {
        subscription_id: 'sub_qa3_409',
        product_id: 'pdt_test_pro_monthly',
        recurring_pre_tax_amount: 999,
        currency: 'USD',
        next_billing_date: '2026-12-29T14:00:00Z',
        customer: { email: 'qa3-409@example.com' },
      },
    },
    { webhookId: 'msg_qa3_409_act', nowMs: t0 }
  );
  await sendSignedWebhook(
    env,
    {
      type: 'payment.succeeded',
      timestamp: new Date(t0 + 1000).toISOString(),
      data: {
        payment_id: 'pay_qa3_409',
        subscription_id: 'sub_qa3_409',
        total_amount: 999,
        currency: 'USD',
        customer: { email: 'qa3-409@example.com' },
      },
    },
    { webhookId: 'msg_qa3_409_pay', nowMs: t0 }
  );
  const ref409Event = {
    type: 'refund.succeeded',
    timestamp: new Date(t0 + 2000).toISOString(),
    data: { refund_id: 'ref_qa3_409', payment_id: 'pay_qa3_409', amount: 999, currency: 'USD', is_partial: false },
  };
  // 409 + GET active -> 502
  const res409Active = await sendSignedWebhook(env, ref409Event, {
    webhookId: 'msg_qa3_409_ref',
    nowMs: t0,
    fetch: async (_url, opts) => {
      if (opts && opts.method === 'PATCH') return new Response('conflict', { status: 409 });
      return new Response(JSON.stringify({ subscription_id: 'sub_qa3_409', status: 'active' }), { status: 200 });
    },
  });
  assert.equal(res409Active.status, 502);
  assert.equal((await res409Active.json()).dodoCancelled, false);
  // 404 -> 502
  const res404 = await sendSignedWebhook(env, ref409Event, {
    webhookId: 'msg_qa3_409_ref',
    nowMs: t0,
    fetch: async () => new Response('not found', { status: 404 }),
  });
  assert.equal(res404.status, 502);
  // Retry: 409 + GET cancelled -> 200 and records receipt
  const res409Cancelled = await sendSignedWebhook(env, ref409Event, {
    webhookId: 'msg_qa3_409_ref',
    nowMs: t0,
    fetch: async (_url, opts) => {
      if (opts && opts.method === 'PATCH') return new Response('conflict', { status: 409 });
      return new Response(JSON.stringify({ subscription_id: 'sub_qa3_409', status: 'cancelled' }), { status: 200 });
    },
  });
  assert.equal(res409Cancelled.status, 200);
  assert.equal((await res409Cancelled.json()).dodoCancelled, true);
  // Duplicate delivery after confirmed cancel returns duplicate: true without calling Dodo
  let extraCancelCalls = 0;
  const res409Dup = await sendSignedWebhook(env, ref409Event, {
    webhookId: 'msg_qa3_409_ref',
    nowMs: t0,
    fetch: async () => {
      extraCancelCalls++;
      return new Response(JSON.stringify({ status: 'cancelled' }), { status: 200 });
    },
  });
  assert.equal((await res409Dup.json()).duplicate, true);
  assert.equal(extraCancelCalls, 0);

  // 4. Subscription partial refund (pending initial order, 1099 paid, 200 partial refund):
  //    terminates subscription immediately, marks order partially_refunded (200) & receipt is_partial=1,
  //    accumulates second partial refund (300 -> 500), and finalizes on explicit full refund (1099).
  const coSubPart = await (await handleCheckout(
    new Request('https://photoanim.net/api/checkout', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ plan: 'pro_monthly', email: 'qa3-subpart@example.com', token: BROWSER_TOKEN }),
    }),
    env,
    {
      fetch: async () => new Response(JSON.stringify({
        session_id: 'cks_qa3_subpart',
        checkout_url: 'https://test.checkout.dodopayments.com/session/cks_qa3_subpart',
      }), { status: 200 }),
      now: () => t0,
    }
  )).json();
  await sendSignedWebhook(
    env,
    {
      type: 'payment.succeeded',
      timestamp: new Date(t0).toISOString(),
      data: {
        payment_id: 'pay_qa3_subpart_init',
        subscription_id: 'sub_qa3_part',
        total_amount: 1099,
        currency: 'USD',
        metadata: { order_id: coSubPart.orderId, plan: 'pro_monthly' },
        customer: { email: 'qa3-subpart@example.com' },
      },
    },
    { webhookId: 'msg_qa3_subpart_pay', nowMs: t0 }
  );
  // Order is still 'pending' (subscription.active has not arrived yet); partial refund 200 cents arrives
  const subP1 = await (await sendSignedWebhook(
    env,
    {
      type: 'refund.succeeded',
      timestamp: new Date(t0 + 1000).toISOString(),
      data: { refund_id: 'ref_qa3_sub_p1', payment_id: 'pay_qa3_subpart_init', amount: 200, currency: 'USD', is_partial: true },
    },
    {
      webhookId: 'msg_qa3_sub_p1',
      nowMs: t0,
      fetch: async () => new Response(JSON.stringify({ status: 'cancelled' }), { status: 200 }),
    }
  )).json();
  assert.equal(subP1.refunded, true);
  assert.equal(subP1.partial, true);
  assert.equal(subP1.subscriptionTerminated, true);
  assert.equal(subP1.dodoCancelled, true);
  const subPartOrd1 = await env.DB.prepare('SELECT status, refunded_amount_cents FROM orders WHERE id = ?1')
    .bind(coSubPart.orderId).first();
  assert.equal(subPartOrd1.status, 'partially_refunded');
  assert.equal(subPartOrd1.refunded_amount_cents, 200);
  const subRec1 = await env.DB.prepare('SELECT amount_cents, is_partial FROM processed_refunds WHERE refund_id = ?1')
    .bind('ref_qa3_sub_p1').first();
  assert.equal(subRec1.amount_cents, 200);
  assert.equal(subRec1.is_partial, 1);

  // Second partial refund (300 cents) on the same payment accumulates to 500 and keeps partially_refunded
  const subP2 = await (await sendSignedWebhook(
    env,
    {
      type: 'refund.succeeded',
      timestamp: new Date(t0 + 2000).toISOString(),
      data: { refund_id: 'ref_qa3_sub_p2', payment_id: 'pay_qa3_subpart_init', amount: 300, currency: 'USD', is_partial: true },
    },
    {
      webhookId: 'msg_qa3_sub_p2',
      nowMs: t0,
      fetch: async (_url, opts) => {
        if (opts && opts.method === 'PATCH') return new Response('already cancelled', { status: 409 });
        return new Response(JSON.stringify({ subscription_id: 'sub_qa3_part', status: 'cancelled' }), { status: 200 });
      },
    }
  )).json();
  assert.equal(subP2.partial, true);
  const subPartOrd2 = await env.DB.prepare('SELECT status, refunded_amount_cents FROM orders WHERE id = ?1')
    .bind(coSubPart.orderId).first();
  assert.equal(subPartOrd2.status, 'partially_refunded');
  assert.equal(subPartOrd2.refunded_amount_cents, 500);

  // Renewal refund isolation: when a subscription has a paid initial checkout order in orders,
  // refunding a renewal payment_id leaves the initial checkout order untouched (status='paid', refunded=0).
  const coSubIso = await (await handleCheckout(
    new Request('https://photoanim.net/api/checkout', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ plan: 'pro_monthly', email: 'qa3-iso@example.com', token: BROWSER_TOKEN }),
    }),
    env,
    {
      fetch: async () => new Response(JSON.stringify({
        session_id: 'cks_qa3_iso',
        checkout_url: 'https://test.checkout.dodopayments.com/session/cks_qa3_iso',
      }), { status: 200 }),
      now: () => t0,
    }
  )).json();
  await sendSignedWebhook(
    env,
    {
      type: 'subscription.active',
      timestamp: new Date(t0).toISOString(),
      data: {
        subscription_id: 'sub_qa3_iso',
        product_id: 'pdt_test_pro_monthly',
        recurring_pre_tax_amount: 999,
        currency: 'USD',
        next_billing_date: '2026-12-29T14:00:00Z',
        metadata: { order_id: coSubIso.orderId, plan: 'pro_monthly' },
        customer: { email: 'qa3-iso@example.com' },
      },
    },
    { webhookId: 'msg_qa3_iso_act', nowMs: t0 }
  );
  await sendSignedWebhook(
    env,
    {
      type: 'payment.succeeded',
      timestamp: new Date(t0 + 1000).toISOString(),
      data: {
        payment_id: 'pay_qa3_iso_renew',
        subscription_id: 'sub_qa3_iso',
        total_amount: 999,
        currency: 'USD',
        customer: { email: 'qa3-iso@example.com' },
      },
    },
    { webhookId: 'msg_qa3_iso_renew_pay', nowMs: t0 }
  );
  await sendSignedWebhook(
    env,
    {
      type: 'refund.succeeded',
      timestamp: new Date(t0 + 2000).toISOString(),
      data: { refund_id: 'ref_qa3_iso_renew', payment_id: 'pay_qa3_iso_renew', amount: 999, currency: 'USD', is_partial: false },
    },
    {
      webhookId: 'msg_qa3_iso_renew_ref',
      nowMs: t0,
      fetch: async () => new Response(JSON.stringify({ status: 'cancelled' }), { status: 200 }),
    }
  );
  const isoInitOrd = await env.DB.prepare('SELECT status, refunded_amount_cents FROM orders WHERE id = ?1')
    .bind(coSubIso.orderId).first();
  assert.equal(isoInitOrd.status, 'paid');
  assert.equal(isoInitOrd.refunded_amount_cents, 0);
});

test('QA round 4 subscription accounting regressions: concurrent 200+300=500 CAS, renewal 200+300+599=1099 without order, incomplete partial returns 422 after termination', async () => {
  const env = makeEnv();
  const t0 = Date.UTC(2026, 10, 29, 15, 0, 0);

  // 1. Concurrent 200 + 300 partial refunds on the same subscription payment both reach PATCH before resuming
  //    -> BOTH succeed (200), both receipts recorded, AND orders + subscription_payments accumulate 500 (not 300).
  const coConcSub = await (await handleCheckout(
    new Request('https://photoanim.net/api/checkout', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ plan: 'pro_monthly', email: 'qa4-conc@example.com', token: BROWSER_TOKEN }),
    }),
    env,
    {
      fetch: async () => new Response(JSON.stringify({
        session_id: 'cks_qa4_conc',
        checkout_url: 'https://test.checkout.dodopayments.com/session/cks_qa4_conc',
      }), { status: 200 }),
      now: () => t0,
    }
  )).json();
  await sendSignedWebhook(
    env,
    {
      type: 'payment.succeeded',
      timestamp: new Date(t0).toISOString(),
      data: {
        payment_id: 'pay_qa4_conc',
        subscription_id: 'sub_qa4_conc',
        total_amount: 1099,
        currency: 'USD',
        metadata: { order_id: coConcSub.orderId, plan: 'pro_monthly' },
        customer: { email: 'qa4-conc@example.com' },
      },
    },
    { webhookId: 'msg_qa4_conc_pay', nowMs: t0 }
  );

  let patchArrived = 0;
  let releaseBarrier;
  const barrier = new Promise(resolve => { releaseBarrier = resolve; });
  const barrierFetch = async () => {
    patchArrived++;
    if (patchArrived >= 2) releaseBarrier();
    await barrier;
    return new Response(JSON.stringify({ status: 'cancelled' }), { status: 200 });
  };
  const [r200, r300] = await Promise.all([
    sendSignedWebhook(
      env,
      {
        type: 'refund.succeeded',
        timestamp: new Date(t0 + 1000).toISOString(),
        data: { refund_id: 'ref_qa4_conc_200', payment_id: 'pay_qa4_conc', amount: 200, currency: 'USD', is_partial: true },
      },
      { webhookId: 'msg_qa4_conc_200', nowMs: t0, fetch: barrierFetch }
    ),
    sendSignedWebhook(
      env,
      {
        type: 'refund.succeeded',
        timestamp: new Date(t0 + 1000).toISOString(),
        data: { refund_id: 'ref_qa4_conc_300', payment_id: 'pay_qa4_conc', amount: 300, currency: 'USD', is_partial: true },
      },
      { webhookId: 'msg_qa4_conc_300', nowMs: t0, fetch: barrierFetch }
    ),
  ]);
  assert.equal(r200.status, 200);
  assert.equal(r300.status, 200);
  const concOrd = await env.DB.prepare('SELECT status, refunded_amount_cents FROM orders WHERE id = ?1')
    .bind(coConcSub.orderId).first();
  assert.equal(concOrd.status, 'partially_refunded');
  assert.equal(concOrd.refunded_amount_cents, 500);
  const concSubPay = await env.DB.prepare('SELECT status, refunded_amount_cents FROM subscription_payments WHERE dodo_payment_id = ?1')
    .bind('pay_qa4_conc').first();
  assert.equal(concSubPay.status, 'partially_refunded');
  assert.equal(concSubPay.refunded_amount_cents, 500);
  const concReceipts = (await env.DB.prepare(
    'SELECT refund_id, amount_cents, is_partial FROM processed_refunds WHERE payment_id = ?1 ORDER BY amount_cents'
  ).bind('pay_qa4_conc').all()).results;
  assert.equal(concReceipts.length, 2);
  assert.equal(concReceipts[0].amount_cents, 200);
  assert.equal(concReceipts[1].amount_cents, 300);

  // 2. Renewal payment (1099 cents) with NO local order:
  //    200 partial + 300 partial + explicit full refund without amount -> final receipt MUST be 599 (sum 1099, not 1599).
  await sendSignedWebhook(
    env,
    {
      type: 'subscription.active',
      timestamp: new Date(t0).toISOString(),
      data: {
        subscription_id: 'sub_qa4_ren',
        product_id: 'pdt_test_pro_monthly',
        recurring_pre_tax_amount: 999,
        currency: 'USD',
        next_billing_date: '2026-12-29T15:00:00Z',
        customer: { email: 'qa4-ren@example.com' },
      },
    },
    { webhookId: 'msg_qa4_ren_act', nowMs: t0 }
  );
  await sendSignedWebhook(
    env,
    {
      type: 'payment.succeeded',
      timestamp: new Date(t0 + 1000).toISOString(),
      data: {
        payment_id: 'pay_qa4_ren_1099',
        subscription_id: 'sub_qa4_ren',
        total_amount: 1099,
        currency: 'USD',
        customer: { email: 'qa4-ren@example.com' },
      },
    },
    { webhookId: 'msg_qa4_ren_pay', nowMs: t0 }
  );
  const okCancelFetch = async () => new Response(JSON.stringify({ status: 'cancelled' }), { status: 200 });
  const ren1 = await sendSignedWebhook(
    env,
    {
      type: 'refund.succeeded',
      timestamp: new Date(t0 + 2000).toISOString(),
      data: { refund_id: 'ref_qa4_ren_1', payment_id: 'pay_qa4_ren_1099', amount: 200, currency: 'USD', is_partial: true },
    },
    { webhookId: 'msg_qa4_ren_r1', nowMs: t0, fetch: okCancelFetch }
  );
  assert.equal(ren1.status, 200);
  const ren2 = await sendSignedWebhook(
    env,
    {
      type: 'refund.succeeded',
      timestamp: new Date(t0 + 3000).toISOString(),
      data: { refund_id: 'ref_qa4_ren_2', payment_id: 'pay_qa4_ren_1099', amount: 300, currency: 'USD', is_partial: true },
    },
    { webhookId: 'msg_qa4_ren_r2', nowMs: t0, fetch: okCancelFetch }
  );
  assert.equal(ren2.status, 200);
  const ren3 = await sendSignedWebhook(
    env,
    {
      type: 'refund.succeeded',
      timestamp: new Date(t0 + 4000).toISOString(),
      data: { refund_id: 'ref_qa4_ren_3', payment_id: 'pay_qa4_ren_1099', is_partial: false },
    },
    { webhookId: 'msg_qa4_ren_r3', nowMs: t0, fetch: okCancelFetch }
  );
  assert.equal(ren3.status, 200);
  const renSubPay = await env.DB.prepare('SELECT status, refunded_amount_cents FROM subscription_payments WHERE dodo_payment_id = ?1')
    .bind('pay_qa4_ren_1099').first();
  assert.equal(renSubPay.status, 'refunded');
  assert.equal(renSubPay.refunded_amount_cents, 1099);
  const renReceipts = (await env.DB.prepare(
    'SELECT refund_id, amount_cents, is_partial FROM processed_refunds WHERE payment_id = ?1 ORDER BY refund_id'
  ).bind('pay_qa4_ren_1099').all()).results;
  assert.equal(renReceipts.length, 3);
  assert.equal(renReceipts[0].amount_cents, 200);
  assert.equal(renReceipts[0].is_partial, 1);
  assert.equal(renReceipts[1].amount_cents, 300);
  assert.equal(renReceipts[1].is_partial, 1);
  assert.equal(renReceipts[2].amount_cents, 599);
  assert.equal(renReceipts[2].is_partial, 0);
  assert.equal(renReceipts.reduce((s, r) => s + r.amount_cents, 0), 1099);

  // 3. Incomplete partial subscription refund (is_partial: true, amount: null, currency: null):
  //    terminates local subscription + cancels at Dodo, then returns 422 (accountingPending: true)
  //    without guessing full refund (1099) or recording a receipt.
  await sendSignedWebhook(
    env,
    {
      type: 'subscription.active',
      timestamp: new Date(t0).toISOString(),
      data: {
        subscription_id: 'sub_qa4_inc',
        product_id: 'pdt_test_pro_monthly',
        recurring_pre_tax_amount: 999,
        currency: 'USD',
        next_billing_date: '2026-12-29T15:00:00Z',
        customer: { email: 'qa4-inc@example.com' },
      },
    },
    { webhookId: 'msg_qa4_inc_act', nowMs: t0 }
  );
  await sendSignedWebhook(
    env,
    {
      type: 'payment.succeeded',
      timestamp: new Date(t0 + 1000).toISOString(),
      data: {
        payment_id: 'pay_qa4_inc_1099',
        subscription_id: 'sub_qa4_inc',
        total_amount: 1099,
        currency: 'USD',
        customer: { email: 'qa4-inc@example.com' },
      },
    },
    { webhookId: 'msg_qa4_inc_pay', nowMs: t0 }
  );
  let incCancelCalled = 0;
  const incRes = await sendSignedWebhook(
    env,
    {
      type: 'refund.succeeded',
      timestamp: new Date(t0 + 2000).toISOString(),
      data: { refund_id: 'ref_qa4_inc_1', payment_id: 'pay_qa4_inc_1099', amount: null, currency: null, is_partial: true },
    },
    {
      webhookId: 'msg_qa4_inc_r1',
      nowMs: t0,
      fetch: async () => {
        incCancelCalled++;
        return new Response(JSON.stringify({ status: 'cancelled' }), { status: 200 });
      },
    }
  );
  assert.equal(incRes.status, 422);
  const incBody = await incRes.json();
  assert.equal(incBody.code, 'REFUND_INCOMPLETE_DATA');
  assert.equal(incBody.localTerminated, true);
  assert.equal(incBody.dodoCancelled, true);
  assert.equal(incBody.accountingPending, true);
  assert.equal(incCancelCalled, 1);
  // Local subscription is immediately terminated
  const incSub = await env.DB.prepare('SELECT status FROM subscriptions WHERE dodo_subscription_id = ?1')
    .bind('sub_qa4_inc').first();
  assert.equal(incSub.status, 'refunded');
  // Financial payment record was NOT guessed as full refund (1099) and no receipt was recorded
  const incSubPay = await env.DB.prepare('SELECT status, refunded_amount_cents FROM subscription_payments WHERE dodo_payment_id = ?1')
    .bind('pay_qa4_inc_1099').first();
  assert.equal(incSubPay.status, 'paid');
  assert.equal(incSubPay.refunded_amount_cents, 0);
  const incReceipt = await env.DB.prepare('SELECT * FROM processed_refunds WHERE refund_id = ?1')
    .bind('ref_qa4_inc_1').first();
  assert.equal(incReceipt, null);
});

test('QA round 5 subscription accounting regressions: cross-currency never mixed (1000 EUR + 250 USD + 300 EUR), out-of-order late partial after 1099 full -> 409 & per-receipt is_partial', async () => {
  const env = makeEnv();
  const t0 = Date.now();
  const okCancelFetch = async () => new Response(JSON.stringify({ status: 'cancelled' }), { status: 200 });

  // -------------------------------------------------------------------------
  // 1a) Cross-currency without settlement currency: 1000 EUR payment
  //     - 250 USD refund -> 422 REFUND_CURRENCY_MISMATCH (accountingPending: true, access still terminated)
  //     - 300 EUR refund -> 200 (refunded_amount_cents = 300 EUR, is_partial = 1)
  //     - Amount-less explicit full -> 200 (incremental 700 EUR, total 1000 EUR, NEVER mixed with USD)
  // -------------------------------------------------------------------------
  await sendSignedWebhook(
    env,
    {
      type: 'subscription.active',
      timestamp: new Date(t0).toISOString(),
      data: {
        subscription_id: 'sub_qa5_eur_only',
        product_id: 'prod_test_pro_monthly',
        recurring_pre_tax_amount: 1000,
        currency: 'EUR',
        customer: { email: 'qa5-eur@example.com' },
      },
    },
    { webhookId: 'msg_qa5_eur_act', nowMs: t0 }
  );
  await sendSignedWebhook(
    env,
    {
      type: 'payment.succeeded',
      timestamp: new Date(t0 + 1000).toISOString(),
      data: {
        payment_id: 'pay_qa5_eur_1000',
        subscription_id: 'sub_qa5_eur_only',
        total_amount: 1000,
        currency: 'EUR',
        customer: { email: 'qa5-eur@example.com' },
      },
    },
    { webhookId: 'msg_qa5_eur_pay', nowMs: t0 }
  );
  const eurUsdMismatch = await sendSignedWebhook(
    env,
    {
      type: 'refund.succeeded',
      timestamp: new Date(t0 + 2000).toISOString(),
      data: { refund_id: 'ref_qa5_usd_250', payment_id: 'pay_qa5_eur_1000', amount: 250, currency: 'USD', is_partial: true },
    },
    { webhookId: 'msg_qa5_eur_r1', nowMs: t0, fetch: okCancelFetch }
  );
  assert.equal(eurUsdMismatch.status, 422);
  const eurUsdMismatchBody = await eurUsdMismatch.json();
  assert.equal(eurUsdMismatchBody.code, 'REFUND_CURRENCY_MISMATCH');
  assert.equal(eurUsdMismatchBody.localTerminated, true);
  assert.equal(eurUsdMismatchBody.accountingPending, true);

  const eur300Res = await sendSignedWebhook(
    env,
    {
      type: 'refund.succeeded',
      timestamp: new Date(t0 + 3000).toISOString(),
      data: { refund_id: 'ref_qa5_eur_300', payment_id: 'pay_qa5_eur_1000', amount: 300, currency: 'EUR', is_partial: true },
    },
    { webhookId: 'msg_qa5_eur_r2', nowMs: t0, fetch: okCancelFetch }
  );
  assert.equal(eur300Res.status, 200);

  const eurFullRes = await sendSignedWebhook(
    env,
    {
      type: 'refund.succeeded',
      timestamp: new Date(t0 + 4000).toISOString(),
      data: { refund_id: 'ref_qa5_eur_full', payment_id: 'pay_qa5_eur_1000', is_partial: false },
    },
    { webhookId: 'msg_qa5_eur_r3', nowMs: t0, fetch: okCancelFetch }
  );
  assert.equal(eurFullRes.status, 200);
  const eurPayRow = await env.DB.prepare(
    'SELECT status, refunded_amount_cents, refunded_currency FROM subscription_payments WHERE dodo_payment_id = ?1'
  ).bind('pay_qa5_eur_1000').first();
  assert.equal(eurPayRow.status, 'refunded');
  assert.equal(eurPayRow.refunded_amount_cents, 1000);
  assert.equal(eurPayRow.refunded_currency, 'EUR');
  const eurReceipts = await env.DB.prepare(
    'SELECT refund_id, amount_cents, currency, is_partial FROM processed_refunds WHERE payment_id = ?1 ORDER BY created_at ASC'
  ).bind('pay_qa5_eur_1000').all();
  assert.equal(eurReceipts.results.length, 2);
  assert.equal(eurReceipts.results[0].amount_cents, 300);
  assert.equal(eurReceipts.results[0].currency, 'EUR');
  assert.equal(eurReceipts.results[0].is_partial, 1);
  assert.equal(eurReceipts.results[1].amount_cents, 700);
  assert.equal(eurReceipts.results[1].currency, 'EUR');
  assert.equal(eurReceipts.results[1].is_partial, 0);

  // -------------------------------------------------------------------------
  // 1b) Adaptive Currency subscription payment (1000 EUR / 1099 USD settlement):
  //     - 250 USD partial -> accepted against 1099 USD settlement
  //     - 300 EUR partial -> 422 REFUND_CURRENCY_MISMATCH (never adds 300 EUR to 250 USD)
  //     - Amount-less explicit full -> records 849 USD (total 1099 USD, NOT 450 USD)
  // -------------------------------------------------------------------------
  await sendSignedWebhook(
    env,
    {
      type: 'subscription.active',
      timestamp: new Date(t0).toISOString(),
      data: {
        subscription_id: 'sub_qa5_ac',
        product_id: 'prod_test_pro_monthly',
        recurring_pre_tax_amount: 1000,
        currency: 'EUR',
        customer: { email: 'qa5-ac@example.com' },
      },
    },
    { webhookId: 'msg_qa5_ac_act', nowMs: t0 }
  );
  await sendSignedWebhook(
    env,
    {
      type: 'payment.succeeded',
      timestamp: new Date(t0 + 1000).toISOString(),
      data: {
        payment_id: 'pay_qa5_ac_1000',
        subscription_id: 'sub_qa5_ac',
        total_amount: 1000,
        currency: 'EUR',
        settlement_amount: 1099,
        settlement_currency: 'USD',
        customer: { email: 'qa5-ac@example.com' },
      },
    },
    { webhookId: 'msg_qa5_ac_pay', nowMs: t0 }
  );
  const acUsd250 = await sendSignedWebhook(
    env,
    {
      type: 'refund.succeeded',
      timestamp: new Date(t0 + 2000).toISOString(),
      data: { refund_id: 'ref_qa5_ac_usd250', payment_id: 'pay_qa5_ac_1000', amount: 250, currency: 'USD', is_partial: true },
    },
    { webhookId: 'msg_qa5_ac_r1', nowMs: t0, fetch: okCancelFetch }
  );
  assert.equal(acUsd250.status, 200);
  const acEur300 = await sendSignedWebhook(
    env,
    {
      type: 'refund.succeeded',
      timestamp: new Date(t0 + 3000).toISOString(),
      data: { refund_id: 'ref_qa5_ac_eur300', payment_id: 'pay_qa5_ac_1000', amount: 300, currency: 'EUR', is_partial: true },
    },
    { webhookId: 'msg_qa5_ac_r2', nowMs: t0, fetch: okCancelFetch }
  );
  assert.equal(acEur300.status, 422);
  assert.equal((await acEur300.json()).code, 'REFUND_CURRENCY_MISMATCH');
  const acFull = await sendSignedWebhook(
    env,
    {
      type: 'refund.succeeded',
      timestamp: new Date(t0 + 4000).toISOString(),
      data: { refund_id: 'ref_qa5_ac_full', payment_id: 'pay_qa5_ac_1000', is_partial: false },
    },
    { webhookId: 'msg_qa5_ac_r3', nowMs: t0, fetch: okCancelFetch }
  );
  assert.equal(acFull.status, 200);
  const acPayRow = await env.DB.prepare(
    'SELECT status, refunded_amount_cents, refunded_currency FROM subscription_payments WHERE dodo_payment_id = ?1'
  ).bind('pay_qa5_ac_1000').first();
  assert.equal(acPayRow.status, 'refunded');
  assert.equal(acPayRow.refunded_amount_cents, 1099);
  assert.equal(acPayRow.refunded_currency, 'USD');
  const acFullRec = await env.DB.prepare('SELECT amount_cents, currency, is_partial FROM processed_refunds WHERE refund_id = ?1')
    .bind('ref_qa5_ac_full').first();
  assert.equal(acFullRec.amount_cents, 849);
  assert.equal(acFullRec.currency, 'USD');
  assert.equal(acFullRec.is_partial, 0);

  // -------------------------------------------------------------------------
  // 2) Out-of-order late partial refund arriving AFTER full refund on 1099 USD:
  //    - Full refund arrives first -> 200 (1099 USD, is_partial = 0)
  //    - Late 200 USD partial refund arrives second -> 409 REFUND_RECONCILIATION_REQUIRED
  //      (receipt sum stays 1099, NOT 1299; no mislabeled is_partial = 0 receipt)
  // -------------------------------------------------------------------------
  await sendSignedWebhook(
    env,
    {
      type: 'subscription.active',
      timestamp: new Date(t0).toISOString(),
      data: {
        subscription_id: 'sub_qa5_ooo',
        product_id: 'prod_test_pro_monthly',
        recurring_pre_tax_amount: 1099,
        currency: 'USD',
        customer: { email: 'qa5-ooo@example.com' },
      },
    },
    { webhookId: 'msg_qa5_ooo_act', nowMs: t0 }
  );
  await sendSignedWebhook(
    env,
    {
      type: 'payment.succeeded',
      timestamp: new Date(t0 + 1000).toISOString(),
      data: {
        payment_id: 'pay_qa5_ooo_1099',
        subscription_id: 'sub_qa5_ooo',
        total_amount: 1099,
        currency: 'USD',
        customer: { email: 'qa5-ooo@example.com' },
      },
    },
    { webhookId: 'msg_qa5_ooo_pay', nowMs: t0 }
  );
  const oooFull = await sendSignedWebhook(
    env,
    {
      type: 'refund.succeeded',
      timestamp: new Date(t0 + 2000).toISOString(),
      data: { refund_id: 'ref_qa5_ooo_full', payment_id: 'pay_qa5_ooo_1099', is_partial: false },
    },
    { webhookId: 'msg_qa5_ooo_r1', nowMs: t0, fetch: okCancelFetch }
  );
  assert.equal(oooFull.status, 200);
  const oooLatePartial = await sendSignedWebhook(
    env,
    {
      type: 'refund.succeeded',
      timestamp: new Date(t0 + 3000).toISOString(),
      data: { refund_id: 'ref_qa5_ooo_late200', payment_id: 'pay_qa5_ooo_1099', amount: 200, currency: 'USD', is_partial: true },
    },
    { webhookId: 'msg_qa5_ooo_r2', nowMs: t0, fetch: okCancelFetch }
  );
  assert.equal(oooLatePartial.status, 409);
  const oooLateBody = await oooLatePartial.json();
  assert.equal(oooLateBody.code, 'REFUND_RECONCILIATION_REQUIRED');
  assert.equal(oooLateBody.reconciliationRequired, true);
  assert.equal(oooLateBody.partial, true);
  const oooReceipts = await env.DB.prepare(
    'SELECT refund_id, amount_cents, is_partial FROM processed_refunds WHERE payment_id = ?1'
  ).bind('pay_qa5_ooo_1099').all();
  assert.equal(oooReceipts.results.length, 1);
  assert.equal(oooReceipts.results[0].amount_cents, 1099);
  assert.equal(oooReceipts.results[0].is_partial, 0);

  // Also verify per-receipt is_partial stays 1 on a final partial refund (500 + 599 both is_partial: true)
  await sendSignedWebhook(
    env,
    {
      type: 'payment.succeeded',
      timestamp: new Date(t0 + 4000).toISOString(),
      data: {
        payment_id: 'pay_qa5_split_1099',
        subscription_id: 'sub_qa5_ooo',
        total_amount: 1099,
        currency: 'USD',
        customer: { email: 'qa5-ooo@example.com' },
      },
    },
    { webhookId: 'msg_qa5_split_pay', nowMs: t0 }
  );
  const sp1 = await sendSignedWebhook(
    env,
    {
      type: 'refund.succeeded',
      timestamp: new Date(t0 + 5000).toISOString(),
      data: { refund_id: 'ref_qa5_sp1', payment_id: 'pay_qa5_split_1099', amount: 500, currency: 'USD', is_partial: true },
    },
    { webhookId: 'msg_qa5_sp1', nowMs: t0, fetch: okCancelFetch }
  );
  assert.equal(sp1.status, 200);
  const sp2 = await sendSignedWebhook(
    env,
    {
      type: 'refund.succeeded',
      timestamp: new Date(t0 + 6000).toISOString(),
      data: { refund_id: 'ref_qa5_sp2', payment_id: 'pay_qa5_split_1099', amount: 599, currency: 'USD', is_partial: true },
    },
    { webhookId: 'msg_qa5_sp2', nowMs: t0, fetch: okCancelFetch }
  );
  assert.equal(sp2.status, 200);
  const sp2Rec = await env.DB.prepare('SELECT amount_cents, is_partial FROM processed_refunds WHERE refund_id = ?1')
    .bind('ref_qa5_sp2').first();
  assert.equal(sp2Rec.amount_cents, 599);
  assert.equal(sp2Rec.is_partial, 1);
  const spPay = await env.DB.prepare('SELECT status, refunded_amount_cents FROM subscription_payments WHERE dodo_payment_id = ?1')
    .bind('pay_qa5_split_1099').first();
  assert.equal(spPay.status, 'refunded');
  assert.equal(spPay.refunded_amount_cents, 1099);
});

test('Pro monthly cap: 1,000 conversions per billing period, batch counts per image, whole batch rejected over the cap, failure refunds, renewal resets', async () => {
  const env = makeEnv();
  const t0 = Date.parse('2026-11-29T12:00:00Z');
  const period1End = '2026-12-29T12:00:00Z';
  const period2End = '2027-01-29T12:00:00Z';
  const subEvent = (type, tsMs, nextBilling, previousBilling = null) => ({
    type,
    timestamp: new Date(tsMs).toISOString(),
    data: {
      subscription_id: 'sub_cap_001',
      product_id: 'pdt_test_pro_monthly',
      status: 'active',
      recurring_pre_tax_amount: 999,
      currency: 'USD',
      next_billing_date: nextBilling,
      ...(previousBilling ? { previous_billing_date: previousBilling } : {}),
      customer: { customer_id: 'cus_cap', email: 'cap@example.com', name: 'Cap User' },
    },
  });
  const act = await sendSignedWebhook(env, subEvent('subscription.active', t0, period1End), { webhookId: 'msg_cap_act', nowMs: t0 });
  assert.equal(act.status, 200);
  const cc = await env.DB.prepare("SELECT code FROM credit_codes WHERE email = 'cap@example.com'").first();
  const code = cc.code;

  const okFetch = fakeGeminiFetch(['midjourney', 'flux', 'nano_banana', 'general']);
  const convert = (n, nowMs, fetchFn = okFetch) => handleConvert(
    new Request('https://photoanim.net/api/convert', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-Credit-Code': code },
      body: JSON.stringify({ images: Array.from({ length: n }, () => ({ mimeType: 'image/png', data: SAMPLE_PNG_B64 })) }),
    }),
    env,
    { fetch: fetchFn, now: () => nowMs }
  );
  const quota = async (nowMs) => (await handleQuota(
    new Request('https://photoanim.net/api/quota', { headers: { 'X-Credit-Code': code } }),
    env,
    { now: () => nowMs }
  )).json();

  const q0 = await quota(t0);
  assert.equal(q0.tier, 'pro_monthly');
  assert.equal(q0.limit, 1000);
  assert.equal(q0.remaining, 1000);

  // A batch of 10 images counts as 10.
  const first = await convert(10, t0);
  assert.equal(first.status, 200);
  assert.equal((await first.json()).remaining, 990);

  // A failed conversion gives the count back.
  const failed = await convert(10, t0, async () => new Response('boom', { status: 500 }));
  assert.equal(failed.status, 502);
  assert.equal((await quota(t0)).remaining, 990);

  // Use up to 995 in total.
  for (let i = 0; i < 98; i++) assert.equal((await convert(10, t0)).status, 200);
  assert.equal((await convert(5, t0)).status, 200);
  assert.equal((await quota(t0)).remaining, 5);

  // A batch larger than what is left is rejected whole and uses nothing.
  const over = await convert(10, t0);
  assert.equal(over.status, 402);
  const overBody = await over.json();
  assert.equal(overBody.code, 'PRO_MONTHLY_LIMIT_REACHED');
  assert.equal(overBody.limit, 1000);
  assert.equal(overBody.remaining, 5);
  assert.equal(overBody.required, 10);
  assert.equal((await quota(t0)).remaining, 5);

  // The last 5 still work, then the 1,001st is refused.
  const last = await convert(5, t0);
  assert.equal(last.status, 200);
  assert.equal((await last.json()).remaining, 0);
  const capped = await convert(1, t0);
  assert.equal(capped.status, 402);
  assert.equal((await capped.json()).code, 'PRO_MONTHLY_LIMIT_REACHED');

  // Still capped later in the same billing period (a new calendar month does not reset it).
  const dec = Date.parse('2026-12-15T00:00:00Z');
  assert.equal((await convert(1, dec)).status, 402);
  const status = await (await handleCreditsStatus(
    new Request('https://photoanim.net/api/credits/status', { headers: { 'X-Credit-Code': code } }),
    env,
    { now: () => dec }
  )).json();
  assert.equal(status.isPaid, true);
  assert.equal(status.limit, 1000);
  assert.equal(status.remaining, 0);

  // Renewal moves the period end: the count starts again at 1,000.
  const t1 = Date.parse(period1End);
  const ren = await sendSignedWebhook(env, subEvent('subscription.renewed', t1, period2End, period1End), { webhookId: 'msg_cap_ren', nowMs: t1 });
  assert.equal(ren.status, 200);
  assert.equal((await quota(t1)).remaining, 1000);
  const afterRenewal = await convert(1, t1);
  assert.equal(afterRenewal.status, 200);
  assert.equal((await afterRenewal.json()).remaining, 999);

  // A competing request takes the last conversion between this request's quota read and its
  // reservation: the rejection must report the count as it is now (0), not the stale read (1).
  // Sets the conversions used in the current usage period (one row at the renewal time).
  const ccId = (await env.DB.prepare("SELECT id FROM credit_codes WHERE email = 'cap@example.com'").first()).id;
  const setUsed = n => {
    env.DB._db.prepare('DELETE FROM pro_usage WHERE credit_code_id = ? AND used_at >= ?').run(ccId, new Date(t1).toISOString());
    env.DB._db.prepare('INSERT INTO pro_usage (id, credit_code_id, used_at, count) VALUES (?, ?, ?, ?)')
      .run('set_' + Math.random(), ccId, new Date(t1).toISOString(), n);
  };
  setUsed(999);
  assert.equal((await quota(t1)).remaining, 1);
  const realPrepare = env.DB.prepare.bind(env.DB);
  let raced = false;
  env.DB.prepare = (sql) => {
    const stmt = realPrepare(sql);
    if (raced || !/^\s*INSERT INTO pro_usage/.test(sql)) return stmt;
    raced = true;
    setUsed(1000);
    return stmt;
  };
  const lost = await convert(1, t1);
  env.DB.prepare = realPrepare;
  assert.equal(raced, true);
  assert.equal(lost.status, 402);
  const lostBody = await lost.json();
  assert.equal(lostBody.remaining, 0);
  assert.match(lostBody.error, /remaining 0\./);

  // If the re-read of the count fails after the reservation attempt, the count is unknown:
  // `remaining` is null (never a stale number), the conversion still runs, a Gemini failure
  // still refunds, and the log carries a fixed code instead of the raw exception text.
  const SECRET_TEXT = 'leak-me@example.com IMAGE_MARKER_123';
  // Fails the first usage read that follows a reservation statement; `beforeUpdate` runs once just
  // before that statement executes (a competing request landing between read and reservation).
  const failReread = ({ beforeUpdate } = {}) => {
    let seenUpdate = false;
    env.DB.prepare = (sql) => {
      if (/^\s*INSERT INTO pro_usage/.test(sql)) {
        if (!seenUpdate && beforeUpdate) beforeUpdate();
        seenUpdate = true;
      } else if (seenUpdate && /^\s*SELECT COALESCE\(SUM\(p\.count\), 0\) AS used/.test(sql)) {
        env.DB.prepare = realPrepare;
        throw new Error(SECRET_TEXT);
      }
      return realPrepare(sql);
    };
  };
  const logged = [];
  const realConsoleError = console.error;
  console.error = (...args) => { logged.push(JSON.stringify(args)); };
  try {
    setUsed(990);
    failReread();
    const rereadFail = await convert(2, t1);
    assert.equal(env.DB.prepare, realPrepare);
    assert.equal(rereadFail.status, 200);
    const rereadFailBody = await rereadFail.json();
    assert.equal(rereadFailBody.remaining, null);
    assert.equal(rereadFailBody.results.length, 2);
    assert.equal((await quota(t1)).remaining, 8);

    failReread();
    const rereadFailUpstream = await convert(2, t1, async () => new Response('boom', { status: 500 }));
    assert.equal(env.DB.prepare, realPrepare);
    assert.equal(rereadFailUpstream.status, 502);
    assert.equal((await quota(t1)).remaining, 8);

    // 1 left, this request read 1, a competitor takes it, and the re-read fails: 402 with no number.
    setUsed(999);
    let geminiCalls = 0;
    const countingFetch = async (url, init) => { geminiCalls++; return okFetch(url, init); };
    failReread({ beforeUpdate: () => setUsed(1000) });
    const loser = await convert(1, t1, countingFetch);
    assert.equal(env.DB.prepare, realPrepare);
    assert.equal(loser.status, 402);
    const loserBody = await loser.json();
    assert.equal(loserBody.code, 'PRO_MONTHLY_LIMIT_REACHED');
    assert.equal(loserBody.remaining, null);
    assert.doesNotMatch(loserBody.error, /remaining/);
    assert.equal(geminiCalls, 0);

    // 2 left, this request read 2, a competitor takes 1 first, and the re-read fails: 200 with
    // remaining null (the pre-read minus this request would have said 1; the truth is 0).
    setUsed(998);
    failReread({ beforeUpdate: () => setUsed(999) });
    const winner = await convert(1, t1, countingFetch);
    assert.equal(winner.status, 200);
    assert.equal((await winner.json()).remaining, null);
    assert.equal(geminiCalls, 1);
    assert.equal((await quota(t1)).remaining, 0);
  } finally {
    console.error = realConsoleError;
    env.DB.prepare = realPrepare;
  }
  const rereadLogs = logged.filter(l => l.includes('Pro usage re-read failed'));
  assert.equal(rereadLogs.length, 4);
  for (const l of rereadLogs) assert.match(l, /PRO_USAGE_REREAD_FAILED/);
  for (const l of logged) {
    assert.doesNotMatch(l, /leak-me@example\.com/);
    assert.doesNotMatch(l, /IMAGE_MARKER_123/);
  }
});

test('Pro billing period: no calendar-month fallback, same period end never resets, renewal payment confirms the period before a late subscription.renewed, an unrenewed past period cannot be spent', async () => {
  const env = makeEnv();
  const okFetch = fakeGeminiFetch(['midjourney', 'flux', 'nano_banana', 'general']);
  const subEvent = (subId, email, type, tsMs, nextBilling, previousBilling = null) => ({
    type,
    timestamp: new Date(tsMs).toISOString(),
    data: {
      subscription_id: subId,
      product_id: 'pdt_test_pro_monthly',
      status: 'active',
      recurring_pre_tax_amount: 999,
      currency: 'USD',
      ...(nextBilling ? { next_billing_date: nextBilling } : {}),
      ...(previousBilling ? { previous_billing_date: previousBilling } : {}),
      customer: { customer_id: 'cus_' + subId, email, name: 'Period User' },
    },
  });
  const renewalPayment = (subId, email, payId, tsMs, startsAt, endsAt) => ({
    type: 'payment.succeeded',
    timestamp: new Date(tsMs).toISOString(),
    data: {
      payment_id: payId,
      subscription_id: subId,
      total_amount: 999,
      currency: 'USD',
      charge_type: 'renewal',
      service_periods: endsAt ? [{ subscription_id: subId, starts_at: startsAt, ends_at: endsAt, proration_factor: '1' }] : [],
      customer: { email },
    },
  });
  let n = 0;
  const hook = async (event, nowMs) => {
    const res = await sendSignedWebhook(env, event, { webhookId: 'msg_period_' + (++n), nowMs });
    assert.equal(res.status, 200);
    return res.json();
  };
  const codeOf = async email => (await env.DB.prepare('SELECT code FROM credit_codes WHERE email = ?1').bind(email).first()).code;
  const convert = (code, count, nowMs) => handleConvert(
    new Request('https://photoanim.net/api/convert', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-Credit-Code': code },
      body: JSON.stringify({ images: Array.from({ length: count }, () => ({ mimeType: 'image/png', data: SAMPLE_PNG_B64 })) }),
    }),
    env,
    { fetch: okFetch, now: () => nowMs }
  );
  const quota = async (code, nowMs) => (await handleQuota(
    new Request('https://photoanim.net/api/quota', { headers: { 'X-Credit-Code': code } }),
    env,
    { now: () => nowMs }
  )).json();
  // Replaces the subscriber's recorded conversions with `used`, made at `atMs`.
  const useUp = async (email, used, atMs) => {
    const id = (await env.DB.prepare('SELECT id FROM credit_codes WHERE email = ?1').bind(email).first()).id;
    env.DB._db.prepare('DELETE FROM pro_usage WHERE credit_code_id = ?').run(id);
    env.DB._db.prepare('INSERT INTO pro_usage (id, credit_code_id, used_at, count) VALUES (?, ?, ?, ?)')
      .run('useup_' + email + atMs, id, new Date(atMs).toISOString(), used);
  };

  const t0 = Date.parse('2026-11-29T12:00:00Z');
  const end1 = '2026-12-29T12:00:00Z';
  const end2 = '2027-01-29T12:00:00Z';
  const tEnd1 = Date.parse(end1);

  // A. No period end on record: nothing is converted and no number is shown, in November
  //    and equally after the UTC month changes (there is no calendar-month bucket).
  await hook(subEvent('sub_period_a', 'period-a@example.com', 'subscription.active', t0, null), t0);
  const codeA = await codeOf('period-a@example.com');
  for (const when of [t0, Date.parse('2026-12-02T00:00:00Z')]) {
    const q = await quota(codeA, when);
    assert.equal(q.tier, 'pro_monthly');
    assert.equal(q.limit, 1000);
    assert.equal(q.remaining, null);
    const r = await convert(codeA, 1, when);
    assert.equal(r.status, 402);
    const body = await r.json();
    assert.equal(body.code, 'PRO_PERIOD_UNCONFIRMED');
    assert.equal(body.remaining, null);
    assert.equal(body.upgradeRequired, false);
  }
  assert.equal((await env.DB.prepare("SELECT COUNT(*) AS n FROM quota_usage WHERE bucket LIKE 'month:%'").first()).n, 0);
  // Once Dodo reports the period end, the full allowance is available.
  await hook(subEvent('sub_period_a', 'period-a@example.com', 'subscription.active', t0 + 1000, end1), t0 + 1000);
  assert.equal((await quota(codeA, t0 + 2000)).remaining, 1000);

  // B. The same period end restated never resets the count: another format, a few seconds off,
  //    or a newer event that carries no date at all.
  await hook(subEvent('sub_period_b', 'period-b@example.com', 'subscription.active', t0, end1), t0);
  const codeB = await codeOf('period-b@example.com');
  assert.equal((await (await convert(codeB, 1, t0)).json()).remaining, 999);
  await hook(subEvent('sub_period_b', 'period-b@example.com', 'subscription.active', t0 + 1000, '2026-12-29T12:00:00.000Z'), t0 + 1000);
  assert.equal((await quota(codeB, t0 + 2000)).remaining, 999);
  await hook(subEvent('sub_period_b', 'period-b@example.com', 'subscription.active', t0 + 3000, '2026-12-29T12:00:05+00:00'), t0 + 3000);
  assert.equal((await quota(codeB, t0 + 4000)).remaining, 999);
  await hook(subEvent('sub_period_b', 'period-b@example.com', 'subscription.active', t0 + 5000, null), t0 + 5000);
  assert.equal((await quota(codeB, t0 + 6000)).remaining, 999);
  // Still the same count across the UTC month change inside the period.
  assert.equal((await quota(codeB, Date.parse('2026-12-02T00:00:00Z'))).remaining, 999);

  // C. Past the period end with no renewal seen: the old period's leftover cannot be spent.
  const late = tEnd1 + 60 * 1000;
  const qLate = await quota(codeB, late);
  assert.equal(qLate.remaining, null);
  const rLate = await convert(codeB, 1, late);
  assert.equal(rLate.status, 402);
  assert.equal((await rLate.json()).code, 'PRO_PERIOD_UNCONFIRMED');
  assert.equal((await env.DB.prepare(
    "SELECT COALESCE(SUM(count), 0) AS used FROM pro_usage WHERE credit_code_id = (SELECT id FROM credit_codes WHERE email = 'period-b@example.com')"
  ).first()).used, 1);

  // D. Order 1: renewal payment first, subscription.renewed late. The allowance is used up;
  //    the payment's service period opens the new period at once, and the late renewed event
  //    for that same period does not start the count again.
  await useUp('period-b@example.com', 1000, t0);
  await hook(renewalPayment('sub_period_b', 'period-b@example.com', 'pay_period_b_2', late, end1, end2), late);
  assert.equal((await quota(codeB, late)).remaining, 1000);
  const afterPay = await convert(codeB, 10, late);
  assert.equal(afterPay.status, 200);
  assert.equal((await afterPay.json()).remaining, 990);
  await hook(subEvent('sub_period_b', 'period-b@example.com', 'subscription.renewed', late + 5000, '2027-01-29T12:00:00.000Z', end1), late + 600000);
  assert.equal((await quota(codeB, late + 600000)).remaining, 990);
  // The same payment delivered again changes nothing.
  await hook(renewalPayment('sub_period_b', 'period-b@example.com', 'pay_period_b_2', late, end1, end2), late + 700000);
  assert.equal((await quota(codeB, late + 700000)).remaining, 990);

  // E. Order 2: subscription.renewed first, renewal payment late. One reset only.
  await hook(subEvent('sub_period_e', 'period-e@example.com', 'subscription.active', t0, end1), t0);
  const codeE = await codeOf('period-e@example.com');
  assert.equal((await convert(codeE, 10, t0)).status, 200);
  await useUp('period-e@example.com', 1000, t0);
  assert.equal((await convert(codeE, 1, tEnd1 - 1000)).status, 402);
  await hook(subEvent('sub_period_e', 'period-e@example.com', 'subscription.renewed', tEnd1, end2, end1), tEnd1);
  assert.equal((await (await convert(codeE, 10, tEnd1 + 1000)).json()).remaining, 990);
  await hook(renewalPayment('sub_period_e', 'period-e@example.com', 'pay_period_e_2', tEnd1, end1, end2), tEnd1 + 300000);
  assert.equal((await quota(codeE, tEnd1 + 300000)).remaining, 990);

  // F. Payments that must not move the period: an old period's payment delivered late, a
  //    renewal payment with no service period (for example a usage settlement), and a
  //    service period that belongs to a different subscription.
  const expBefore = (await env.DB.prepare("SELECT subscription_expires_at AS e FROM credit_codes WHERE email = 'period-e@example.com'").first()).e;
  for (const ev of [
    renewalPayment('sub_period_e', 'period-e@example.com', 'pay_period_e_1', t0, '2026-11-29T12:00:00Z', end1),
    renewalPayment('sub_period_e', 'period-e@example.com', 'pay_period_e_usage', tEnd1, null, null),
    { ...renewalPayment('sub_period_e', 'period-e@example.com', 'pay_period_e_other', tEnd1, end2, '2027-03-01T12:00:00Z'),
      data: { ...renewalPayment('sub_period_e', 'period-e@example.com', 'pay_period_e_other', tEnd1, end2, '2027-03-01T12:00:00Z').data,
        service_periods: [{ subscription_id: 'sub_someone_else', starts_at: end2, ends_at: '2027-03-01T12:00:00Z', proration_factor: '1' }] } },
  ]) {
    await hook(ev, tEnd1 + 400000);
  }
  assert.equal((await env.DB.prepare("SELECT subscription_expires_at AS e FROM credit_codes WHERE email = 'period-e@example.com'").first()).e, expBefore);
  assert.equal((await quota(codeE, tEnd1 + 400000)).remaining, 990);

  // G. A subscription.renewed without a date is being processed while the renewal payment
  //    confirms the next period: the event must not write back the old period end it read.
  await hook(subEvent('sub_period_g', 'period-g@example.com', 'subscription.active', t0, end1), t0);
  const codeG = await codeOf('period-g@example.com');
  const realPrepare = env.DB.prepare.bind(env.DB);
  let interleaved = false;
  env.DB.prepare = (sql) => {
    if (!interleaved && /^\s*INSERT INTO subscriptions/.test(sql)) {
      interleaved = true;
      realPrepare("UPDATE credit_codes SET subscription_expires_at = ?1 WHERE email = 'period-g@example.com'").bind(end2).run();
    }
    return realPrepare(sql);
  };
  try {
    await hook(subEvent('sub_period_g', 'period-g@example.com', 'subscription.renewed', tEnd1, null), tEnd1);
  } finally {
    env.DB.prepare = realPrepare;
  }
  assert.equal(interleaved, true);
  assert.equal((await env.DB.prepare("SELECT subscription_expires_at AS e FROM credit_codes WHERE email = 'period-g@example.com'").first()).e, end2);
  assert.equal((await quota(codeG, tEnd1 + 1000)).remaining, 1000);

  // H. The reverse: a subscription.renewed that reports the period already on record is being
  //    processed while an older event writes the old period end back. The renewal's own date
  //    wins, because it is compared with the row as it is when the renewal is written.
  let interleavedH = false;
  env.DB.prepare = (sql) => {
    if (!interleavedH && /^\s*INSERT INTO subscriptions/.test(sql)) {
      interleavedH = true;
      realPrepare("UPDATE credit_codes SET subscription_expires_at = ?1 WHERE email = 'period-g@example.com'").bind(end1).run();
    }
    return realPrepare(sql);
  };
  try {
    await hook(subEvent('sub_period_g', 'period-g@example.com', 'subscription.renewed', tEnd1 + 2000, end2), tEnd1 + 2000);
  } finally {
    env.DB.prepare = realPrepare;
  }
  assert.equal(interleavedH, true);
  const endH = (await env.DB.prepare("SELECT subscription_expires_at AS e FROM credit_codes WHERE email = 'period-g@example.com'").first()).e;
  assert.equal(Date.parse(endH), Date.parse(end2));
  assert.equal((await quota(codeG, tEnd1 + 3000)).remaining, 1000);
});

test('Pro reservation is tied to the subscription: a refund landing before the count is taken is not spent against; a renewal or an extension landing first is served and counted in the current period', async () => {
  const env = makeEnv();
  const t0 = Date.parse('2026-11-29T12:00:00Z');
  const end1 = '2026-12-29T12:00:00Z';
  const end2 = '2027-01-29T12:00:00Z';
  const subEvent = (subId, email, type, tsMs, nextBilling, previousBilling = null) => ({
    type,
    timestamp: new Date(tsMs).toISOString(),
    data: {
      subscription_id: subId,
      product_id: 'pdt_test_pro_monthly',
      status: 'active',
      recurring_pre_tax_amount: 999,
      currency: 'USD',
      next_billing_date: nextBilling,
      ...(previousBilling ? { previous_billing_date: previousBilling } : {}),
      customer: { customer_id: 'cus_' + subId, email, name: 'Race User' },
    },
  });
  let n = 0;
  const hook = (event, nowMs, fetchFn) => sendSignedWebhook(env, event, { webhookId: 'msg_race_' + (++n), nowMs, fetch: fetchFn });
  const codeOf = async email => (await env.DB.prepare('SELECT code FROM credit_codes WHERE email = ?1').bind(email).first()).code;
  const usedOf = async email => {
    const row = await env.DB.prepare(
      "SELECT COALESCE(SUM(count), 0) AS n FROM pro_usage WHERE credit_code_id = (SELECT id FROM credit_codes WHERE email = ?1)"
    ).bind(email).first();
    return row.n;
  };
  let geminiCalls = 0;
  const ok = fakeGeminiFetch(['midjourney', 'flux', 'nano_banana', 'general']);
  const countingFetch = async (url, init) => { geminiCalls++; return ok(url, init); };
  const realPrepare = env.DB.prepare.bind(env.DB);
  // Runs `between` to completion just before this request's reservation statement executes.
  const convertWithEventBeforeReservation = async (code, nowMs, between) => {
    let done = false;
    env.DB.prepare = (sql) => {
      const stmt = realPrepare(sql);
      if (done || !/^\s*INSERT INTO pro_usage/.test(sql)) return stmt;
      done = true;
      const run = stmt.run.bind(stmt);
      stmt.run = async () => {
        env.DB.prepare = realPrepare;
        await between();
        return run();
      };
      return stmt;
    };
    try {
      const res = await handleConvert(
        new Request('https://photoanim.net/api/convert', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'X-Credit-Code': code },
          body: JSON.stringify({ images: [{ mimeType: 'image/png', data: SAMPLE_PNG_B64 }, { mimeType: 'image/png', data: SAMPLE_PNG_B64 }] }),
        }),
        env,
        { fetch: countingFetch, now: () => nowMs }
      );
      assert.equal(done, true);
      return res;
    } finally {
      env.DB.prepare = realPrepare;
    }
  };

  // 1. Refund completes after the request read an active subscription, before its count is taken.
  assert.equal((await hook(subEvent('sub_race_refund', 'race-refund@example.com', 'subscription.active', t0, end1), t0)).status, 200);
  assert.equal((await hook({
    type: 'payment.succeeded',
    timestamp: new Date(t0).toISOString(),
    data: { payment_id: 'pay_race_refund', subscription_id: 'sub_race_refund', total_amount: 999, currency: 'USD', customer: { email: 'race-refund@example.com' } },
  }, t0)).status, 200);
  const refundCode = await codeOf('race-refund@example.com');
  const refunded = await convertWithEventBeforeReservation(refundCode, t0 + 1000, async () => {
    const res = await hook({
      type: 'refund.succeeded',
      timestamp: new Date(t0 + 500).toISOString(),
      data: { refund_id: 'ref_race_1', payment_id: 'pay_race_refund', amount: 999, currency: 'USD', is_partial: false },
    }, t0 + 500, async () => new Response(JSON.stringify({ subscription_id: 'sub_race_refund', status: 'cancelled' }), { status: 200 }));
    assert.equal(res.status, 200);
    const row = await env.DB.prepare("SELECT subscription_status FROM credit_codes WHERE email = 'race-refund@example.com'").first();
    assert.equal(row.subscription_status, 'refunded');
  });
  assert.equal(refunded.status, 409);
  const refundedBody = await refunded.json();
  assert.equal(refundedBody.code, 'PRO_SUBSCRIPTION_CHANGED');
  assert.equal(refundedBody.remaining, null);
  assert.equal(geminiCalls, 0);
  assert.equal(await usedOf('race-refund@example.com'), 0);
  // And the code is no longer Pro afterwards.
  const afterRefund = await (await handleQuota(
    new Request('https://photoanim.net/api/quota', { headers: { 'X-Credit-Code': refundCode } }), env, { now: () => t0 + 2000 }
  )).json();
  assert.notEqual(afterRefund.tier, 'pro_monthly');

  // 2. A renewal lands after the request read the old period (2 left of it) and before its
  //    count is taken: the request is served and counted in the period that is current when the
  //    count is taken, the new one, not refused and not charged to the old one.
  assert.equal((await hook(subEvent('sub_race_period', 'race-period@example.com', 'subscription.active', t0, end1), t0)).status, 200);
  const periodCode = await codeOf('race-period@example.com');
  const periodCcId = (await env.DB.prepare("SELECT id FROM credit_codes WHERE email = 'race-period@example.com'").first()).id;
  env.DB._db.prepare('INSERT INTO pro_usage (id, credit_code_id, used_at, count) VALUES (?, ?, ?, ?)')
    .run('race_old_period', periodCcId, new Date(t0).toISOString(), 999);
  const justBeforeEnd = Date.parse(end1) - 1000;
  const callsBeforeSwitch = geminiCalls;
  // The request began half a second before the start the renewal reports.
  const switched = await convertWithEventBeforeReservation(periodCode, justBeforeEnd - 500, async () => {
    const res = await hook(subEvent('sub_race_period', 'race-period@example.com', 'subscription.renewed', justBeforeEnd, end2, new Date(justBeforeEnd).toISOString()), justBeforeEnd);
    assert.equal(res.status, 200);
  });
  assert.equal(switched.status, 200);
  assert.equal((await switched.json()).remaining, 998);
  assert.equal(geminiCalls, callsBeforeSwitch + 2);
  assert.equal(await usedOf('race-period@example.com'), 999 + 2);
  // It reduced the new allowance: the quota read afterwards agrees with the response.
  assert.equal((await (await handleQuota(
    new Request('https://photoanim.net/api/quota', { headers: { 'X-Credit-Code': periodCode } }), env, { now: () => justBeforeEnd + 1000 }
  )).json()).remaining, 998);

  // 3. The same period is extended (its end moves 5 minutes later) after the request read it:
  //    it is still the same usage period, so the request is counted and served, not refused.
  assert.equal((await hook(subEvent('sub_race_ext', 'race-ext@example.com', 'subscription.active', t0, end1), t0)).status, 200);
  const extCode = await codeOf('race-ext@example.com');
  const callsBefore = geminiCalls;
  const extended = await convertWithEventBeforeReservation(extCode, t0 + 1000, async () => {
    const res = await hook(subEvent('sub_race_ext', 'race-ext@example.com', 'subscription.active', t0 + 500, '2026-12-29T12:05:00Z'), t0 + 500);
    assert.equal(res.status, 200);
  });
  assert.equal(extended.status, 200);
  assert.equal((await extended.json()).remaining, 998);
  assert.equal(geminiCalls, callsBefore + 2);
  assert.equal(await usedOf('race-ext@example.com'), 2);
});

test('Pro usage period is separate from the access end: extensions keep the count, only a renewal starts a new one at the start of its service period, usage is attributed by that time, and late or reordered signals never move a confirmed period back', async () => {
  const env = makeEnv();
  const okFetch = fakeGeminiFetch(['midjourney', 'flux', 'nano_banana', 'general']);
  const MIN = 60 * 1000;
  const HOUR = 60 * MIN;
  const DAY = 24 * HOUR;
  const iso = ms => new Date(ms).toISOString();
  const t0 = Date.parse('2026-11-29T12:00:00Z');
  const end1 = Date.parse('2026-12-29T12:00:00Z');
  const end2 = Date.parse('2027-01-29T12:00:00Z');
  const end3 = Date.parse('2027-03-01T12:00:00Z');

  const subEvent = (subId, type, tsMs, nextBillingMs, paymentId = null, previousBillingMs = null) => ({
    type,
    timestamp: iso(tsMs),
    data: {
      subscription_id: subId,
      product_id: 'pdt_test_pro_monthly',
      status: 'active',
      recurring_pre_tax_amount: 999,
      currency: 'USD',
      next_billing_date: iso(nextBillingMs),
      ...(previousBillingMs ? { previous_billing_date: iso(previousBillingMs) } : {}),
      payment_id: paymentId,
      customer: { customer_id: 'cus_' + subId, email: subId + '@example.com', name: 'Sep User' },
    },
  });
  const payment = (subId, payId, chargeType, tsMs, startsMs, endsMs, prorationFactor = '1') => ({
    type: 'payment.succeeded',
    timestamp: iso(tsMs),
    data: {
      payment_id: payId,
      subscription_id: subId,
      total_amount: 999,
      currency: 'USD',
      ...(chargeType ? { charge_type: chargeType } : {}),
      service_periods: [{ subscription_id: subId, starts_at: iso(startsMs), ends_at: iso(endsMs), proration_factor: prorationFactor }],
      customer: { email: subId + '@example.com' },
    },
  });
  let n = 0;
  const hook = async (event, nowMs) => {
    const res = await sendSignedWebhook(env, event, { webhookId: 'msg_sep_' + (++n), nowMs });
    assert.equal(res.status, 200);
    return res.json();
  };
  const state = async subId => env.DB.prepare(
    `SELECT c.code, c.subscription_expires_at AS expires, c.usage_period_start AS periodStart, c.id AS id, s.next_billing_date AS next
     FROM credit_codes c JOIN subscriptions s ON s.credit_code_id = c.id
     WHERE s.dodo_subscription_id = ?1`
  ).bind(subId).first();
  const convert = async (subId, count, nowMs) => handleConvert(
    new Request('https://photoanim.net/api/convert', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-Credit-Code': (await state(subId)).code },
      body: JSON.stringify({ images: Array.from({ length: count }, () => ({ mimeType: 'image/png', data: SAMPLE_PNG_B64 })) }),
    }),
    env,
    { fetch: okFetch, now: () => nowMs }
  );
  const remaining = async (subId, nowMs) => (await (await handleQuota(
    new Request('https://photoanim.net/api/quota', { headers: { 'X-Credit-Code': (await state(subId)).code } }),
    env,
    { now: () => nowMs }
  )).json()).remaining;
  // Subscribes, then converts 9 images: 991 left in the first period, which ends at end1.
  const start = async subId => {
    await hook(subEvent(subId, 'subscription.active', t0, end1), t0);
    const r = await convert(subId, 9, t0 + MIN);
    assert.equal(r.status, 200);
    assert.equal(await remaining(subId, t0 + 2 * MIN), 991);
    assert.equal((await state(subId)).periodStart, null);
  };
  const periodStarts = async (subId, ms) => assert.equal(Date.parse((await state(subId)).periodStart), ms);
  // Records `count` conversions made at `atMs`, as earlier requests would have.
  const used = async (subId, count, atMs) => env.DB._db
    .prepare('INSERT INTO pro_usage (id, credit_code_id, used_at, count) VALUES (?, ?, ?, ?)')
    .run('seed_' + subId + '_' + atMs + '_' + count, (await state(subId)).id, iso(atMs), count);
  const sameTime = (a, b) => assert.equal(Date.parse(a), b);

  // 1. A short renewal (23h59m) of a period that has ended is a renewal: access is confirmed
  //    and a new count starts, whether it is first seen as the payment or as subscription.renewed.
  await start('sep_short_pay');
  const shortEnd = end1 + DAY - MIN;
  assert.equal((await convert('sep_short_pay', 1, end1 + MIN)).status, 402);
  await hook(payment('sep_short_pay', 'pay_short_2', 'renewal', end1 + MIN, end1, shortEnd), end1 + MIN);
  assert.equal(await remaining('sep_short_pay', end1 + 2 * MIN), 1000);
  assert.equal((await (await convert('sep_short_pay', 10, end1 + 2 * MIN)).json()).remaining, 990);
  await hook(subEvent('sep_short_pay', 'subscription.renewed', end1 + MIN, shortEnd, 'pay_short_2', end1), end1 + 3 * MIN);
  assert.equal(await remaining('sep_short_pay', end1 + 4 * MIN), 990);
  await periodStarts('sep_short_pay', end1);

  await start('sep_short_ren');
  await hook(subEvent('sep_short_ren', 'subscription.renewed', end1 + MIN, shortEnd, 'pay_short_r2', end1), end1 + MIN);
  assert.equal(await remaining('sep_short_ren', end1 + 2 * MIN), 1000);
  await hook(payment('sep_short_ren', 'pay_short_r2', 'renewal', end1 + MIN, end1, shortEnd), end1 + 3 * MIN);
  assert.equal(await remaining('sep_short_ren', end1 + 4 * MIN), 1000);
  // Two short renewals in a row are two renewals: each has its own payment and its own count.
  assert.equal((await convert('sep_short_ren', 4, end1 + 5 * MIN)).status, 200);
  await hook(payment('sep_short_ren', 'pay_short_r3', 'renewal', shortEnd, shortEnd, shortEnd + DAY - MIN), shortEnd);
  assert.equal(await remaining('sep_short_ren', shortEnd + MIN), 1000);
  // The first short renewal is used up. The second one, 23h59m later, is first seen as a
  // subscription.renewed that names no payment, then as its payment with a different id: it is
  // a renewal of its own (a later period start), not a restatement of the first one.
  await start('sep_short_noid');
  await hook(payment('sep_short_noid', 'pay_a1', 'renewal', end1, end1, shortEnd), end1);
  await used('sep_short_noid', 1000, end1 + MIN);
  assert.equal((await convert('sep_short_noid', 1, end1 + 2 * MIN)).status, 402);
  const shortEnd2 = shortEnd + DAY - MIN;
  await hook(subEvent('sep_short_noid', 'subscription.renewed', shortEnd, shortEnd2, null, shortEnd), shortEnd);
  assert.equal(await remaining('sep_short_noid', shortEnd + MIN), 1000);
  await hook(payment('sep_short_noid', 'pay_a2', 'renewal', shortEnd, shortEnd, shortEnd2), shortEnd + MIN);
  assert.equal(await remaining('sep_short_noid', shortEnd + 2 * MIN), 1000);
  const afterSecond = await convert('sep_short_noid', 1, shortEnd + 3 * MIN);
  assert.equal(afterSecond.status, 200);
  assert.equal((await afterSecond.json()).remaining, 999);
  await periodStarts('sep_short_noid', shortEnd);
  // The same when the first short renewal was itself opened by an event that named no payment.
  await start('sep_short_noid2');
  await hook(subEvent('sep_short_noid2', 'subscription.renewed', end1, shortEnd, null, end1), end1);
  await hook(payment('sep_short_noid2', 'pay_b1', 'renewal', end1, end1, shortEnd), end1 + MIN);
  await used('sep_short_noid2', 1000, end1 + 2 * MIN);
  await hook(payment('sep_short_noid2', 'pay_b2', 'renewal', shortEnd, shortEnd, shortEnd2), shortEnd);
  assert.equal(await remaining('sep_short_noid2', shortEnd + MIN), 1000);
  await hook(subEvent('sep_short_noid2', 'subscription.renewed', shortEnd, shortEnd2, null, shortEnd), shortEnd + 2 * MIN);
  assert.equal(await remaining('sep_short_noid2', shortEnd + 3 * MIN), 1000);

  // 2. The end of the current period is moved 5 minutes later: no new count, and the leftover
  //    of the same period can be used during the extension.
  await start('sep_ext_5m');
  await hook(subEvent('sep_ext_5m', 'subscription.active', t0 + HOUR, end1 + 5 * MIN), t0 + HOUR);
  assert.equal(await remaining('sep_ext_5m', t0 + 2 * HOUR), 991);
  const inExtension = await convert('sep_ext_5m', 1, end1 + 2 * MIN);
  assert.equal(inExtension.status, 200);
  assert.equal((await inExtension.json()).remaining, 990);
  assert.equal((await convert('sep_ext_5m', 1, end1 + 6 * MIN)).status, 402);
  assert.equal((await state('sep_ext_5m')).periodStart, null);

  // 3. The end is moved 3 days later with no new payment: access follows, the count does not
  //    start again.
  await start('sep_ext_3d');
  await hook(subEvent('sep_ext_3d', 'subscription.active', t0 + HOUR, end1 + 3 * DAY), t0 + HOUR);
  assert.equal(await remaining('sep_ext_3d', end1 + DAY), 991);
  assert.equal((await (await convert('sep_ext_3d', 1, end1 + 2 * DAY)).json()).remaining, 990);
  assert.equal((await state('sep_ext_3d')).periodStart, null);

  // 4. Payments that are not renewals never start a new count: a prorated plan change that
  //    moves the end 2 days later, a first charge, and a payment with no charge type. Each still
  //    confirms access through the period it pays for.
  await start('sep_plan');
  await hook(payment('sep_plan', 'pay_plan_change', 'plan_change', t0 + HOUR, t0 + HOUR, end1 + 2 * DAY, '0.1'), t0 + HOUR);
  assert.equal(await remaining('sep_plan', t0 + 2 * HOUR), 991);
  sameTime((await state('sep_plan')).expires, end1 + 2 * DAY);
  await hook(payment('sep_plan', 'pay_plan_new', 'new', t0 + 2 * HOUR, t0, end1 + 4 * DAY), t0 + 2 * HOUR);
  await hook(payment('sep_plan', 'pay_plan_untyped', null, t0 + 3 * HOUR, t0, end1 + 6 * DAY), t0 + 3 * HOUR);
  assert.equal(await remaining('sep_plan', end1 + 5 * DAY), 991);
  assert.equal((await state('sep_plan')).periodStart, null);
  sameTime((await state('sep_plan')).expires, end1 + 6 * DAY);
  sameTime((await state('sep_plan')).next, end1 + 6 * DAY);

  // 5. A renewal payment confirms January. A subscription.active that arrives afterwards still
  //    carrying the December end (newer than the last subscription event, older than the
  //    payment) does not move either table back, and conversions keep working.
  await start('sep_late_active');
  await hook(payment('sep_late_active', 'pay_late_2', 'renewal', end1, end1, end2), end1);
  await hook(subEvent('sep_late_active', 'subscription.active', end1 - HOUR, end1), end1 + MIN);
  let st = await state('sep_late_active');
  sameTime(st.expires, end2);
  sameTime(st.next, end2);
  assert.equal(Date.parse(st.periodStart), end1);
  const afterLate = await convert('sep_late_active', 1, end1 + 2 * MIN);
  assert.equal(afterLate.status, 200);
  assert.equal((await afterLate.json()).remaining, 999);

  // 6. The same, with a subscription.renewed that carries the old end plus 5 seconds: both
  //    tables keep January and agree with each other, and the count is not started again.
  await hook(subEvent('sep_late_active', 'subscription.renewed', end1 + 2 * MIN, end1 + 5000, 'pay_late_2', end1), end1 + 3 * MIN);
  st = await state('sep_late_active');
  sameTime(st.expires, end2);
  assert.equal(st.next, st.expires);
  assert.equal(Date.parse(st.periodStart), end1);
  assert.equal(await remaining('sep_late_active', end1 + 4 * MIN), 999);

  // 7. Two renewal payments, the later period delivered first: the later one is kept in both
  //    tables and the earlier one changes nothing. Delivered in order, each opens its period.
  await start('sep_two_rev');
  await hook(payment('sep_two_rev', 'pay_rev_3', 'renewal', end2, end2, end3), end2);
  assert.equal((await (await convert('sep_two_rev', 5, end2 + MIN)).json()).remaining, 995);
  await hook(payment('sep_two_rev', 'pay_rev_2', 'renewal', end1, end1, end2), end2 + 2 * MIN);
  st = await state('sep_two_rev');
  sameTime(st.expires, end3);
  sameTime(st.next, end3);
  assert.equal(Date.parse(st.periodStart), end2);
  assert.equal(await remaining('sep_two_rev', end2 + 3 * MIN), 995);

  await start('sep_two_fwd');
  await hook(payment('sep_two_fwd', 'pay_fwd_2', 'renewal', end1, end1, end2), end1);
  assert.equal((await (await convert('sep_two_fwd', 5, end1 + MIN)).json()).remaining, 995);
  await hook(payment('sep_two_fwd', 'pay_fwd_3', 'renewal', end2, end2, end3), end2);
  st = await state('sep_two_fwd');
  sameTime(st.expires, end3);
  sameTime(st.next, end3);
  assert.equal(Date.parse(st.periodStart), end2);
  assert.equal(await remaining('sep_two_fwd', end2 + MIN), 1000);

  // 8. subscription.renewed without a payment id still starts a new count once, and the
  //    payment for that same renewal arriving later does not start it again.
  await start('sep_noid');
  await hook(subEvent('sep_noid', 'subscription.renewed', end1, end2, null, end1), end1);
  assert.equal((await (await convert('sep_noid', 3, end1 + MIN)).json()).remaining, 997);
  await hook(payment('sep_noid', 'pay_noid_2', 'renewal', end1, end1, end2 + 2000), end1 + 2 * MIN);
  assert.equal(await remaining('sep_noid', end1 + 3 * MIN), 997);

  // 9. A payment with no charge type confirms the next period's end first (access only, same
  //    count). The subscription.renewed for that renewal still starts the new count, even
  //    though its end is not later than the access end already on record.
  await start('sep_untyped_first');
  await hook(payment('sep_untyped_first', 'pay_untyped_2', null, end1 - MIN, end1, end2), end1 - MIN);
  assert.equal(await remaining('sep_untyped_first', end1 + MIN), 991);
  assert.equal((await state('sep_untyped_first')).periodStart, null);
  await hook(subEvent('sep_untyped_first', 'subscription.renewed', end1, end2, 'pay_untyped_2', end1), end1 + 2 * MIN);
  assert.equal(await remaining('sep_untyped_first', end1 + 3 * MIN), 1000);
  await periodStarts('sep_untyped_first', end1);
  // The same after a prorated plan change moved the access end: the next real renewal resets.
  await hook(payment('sep_plan', 'pay_plan_renewal', 'renewal', end1 + 6 * DAY, end1 + 6 * DAY, end2 + 6 * DAY), end1 + 6 * DAY);
  assert.equal(await remaining('sep_plan', end1 + 6 * DAY + MIN), 1000);

  // 10. A subscriber row from before the usage period column existed (NULL) with a valid
  //     access end keeps working in its first period, also when cancelled, and its next renewal
  //     starts a new count.
  for (const subId of ['sep_legacy_active', 'sep_legacy_cancelled']) {
    await start(subId);
    await env.DB.prepare(
      `UPDATE credit_codes SET usage_period_start = NULL
       WHERE id = (SELECT credit_code_id FROM subscriptions WHERE dodo_subscription_id = ?1)`
    ).bind(subId).run();
  }
  await env.DB.prepare(
    `UPDATE credit_codes SET subscription_status = 'cancelled'
     WHERE id = (SELECT credit_code_id FROM subscriptions WHERE dodo_subscription_id = 'sep_legacy_cancelled')`
  ).run();
  for (const subId of ['sep_legacy_active', 'sep_legacy_cancelled']) {
    assert.equal(await remaining(subId, t0 + HOUR), 991);
    const r = await convert(subId, 1, t0 + HOUR);
    assert.equal(r.status, 200);
    assert.equal((await r.json()).remaining, 990);
    assert.equal((await convert(subId, 1, end1 + MIN)).status, 402);
  }
  await hook(payment('sep_legacy_active', 'pay_legacy_2', 'renewal', end1, end1, end2), end1 + MIN);
  assert.equal(await remaining('sep_legacy_active', end1 + 2 * MIN), 1000);
  await periodStarts('sep_legacy_active', end1);

  // 11. The gap between the start of a new service period and its confirmation as a renewal.
  //     The old period has 2 left. A payment with no charge type has extended access past the
  //     old end, so requests are served, but only against what is confirmed: the old leftover.
  const gap = async subId => {
    await start(subId);
    await used(subId, 989, t0 + 2 * MIN);
    await hook(payment(subId, 'pay_' + subId + '_untyped', null, end1 - MIN, end1, end2), end1 - MIN);
    assert.equal(await remaining(subId, end1 + MIN), 2);
    const three = await convert(subId, 3, end1 + MIN);
    assert.equal(three.status, 402);
    assert.equal((await three.json()).code, 'PRO_MONTHLY_LIMIT_REACHED');
    const two = await convert(subId, 2, end1 + 2 * MIN);
    assert.equal(two.status, 200);
    assert.equal((await two.json()).remaining, 0);
    assert.equal((await convert(subId, 1, end1 + 3 * MIN)).status, 402);
  };
  // Confirmed as a renewal whose service period began at end1: the 2 conversions made after
  // end1 belong to the new period, so 998 are left, not 1,000. Either signal, either order.
  await gap('sep_gap_pay');
  await hook(payment('sep_gap_pay', 'pay_gap_2', 'renewal', end1 + 4 * MIN, end1, end2), end1 + 4 * MIN);
  assert.equal(await remaining('sep_gap_pay', end1 + 5 * MIN), 998);
  await hook(subEvent('sep_gap_pay', 'subscription.renewed', end1 + 4 * MIN, end2, 'pay_gap_2', end1), end1 + 6 * MIN);
  assert.equal(await remaining('sep_gap_pay', end1 + 7 * MIN), 998);
  await gap('sep_gap_ren');
  await hook(subEvent('sep_gap_ren', 'subscription.renewed', end1 + 4 * MIN, end2, null, end1), end1 + 4 * MIN);
  assert.equal(await remaining('sep_gap_ren', end1 + 5 * MIN), 998);
  const afterGap = await convert('sep_gap_ren', 8, end1 + 6 * MIN);
  assert.equal(afterGap.status, 200);
  assert.equal((await afterGap.json()).remaining, 990);
  // Confirmed as a prorated plan change instead: the usage stays in the old period, no new count.
  await gap('sep_gap_plan');
  await hook(payment('sep_gap_plan', 'pay_gap_plan', 'plan_change', end1 + 4 * MIN, end1 + 4 * MIN, end2 + 2 * DAY, '0.1'), end1 + 4 * MIN);
  assert.equal(await remaining('sep_gap_plan', end1 + 5 * MIN), 0);
  assert.equal((await state('sep_gap_plan')).periodStart, null);
  // Never confirmed: no new allowance appears, however long the extended access lasts.
  await gap('sep_gap_never');
  assert.equal(await remaining('sep_gap_never', end2 - MIN), 0);
  assert.equal((await convert('sep_gap_never', 1, end2 - MIN)).status, 402);
  // A subscription.renewed that reports no period start (previous_billing_date missing or not a
  // date) only confirms access: it never starts or moves the usage period, because the time of
  // the event is not a confirmed period start. The renewal payment carries the start.
  // Payment first: the 2 gap conversions are in the new period (998); the event that follows
  // without a start, later in time, must not push them out of it.
  await gap('sep_nostart_pay');
  await hook(payment('sep_nostart_pay', 'pay_nostart_p2', 'renewal', end1 + 4 * MIN, end1, end2), end1 + 4 * MIN);
  assert.equal(await remaining('sep_nostart_pay', end1 + 5 * MIN), 998);
  await hook(subEvent('sep_nostart_pay', 'subscription.renewed', end1 + 6 * MIN, end2, 'pay_nostart_p2'), end1 + 6 * MIN);
  assert.equal(await remaining('sep_nostart_pay', end1 + 7 * MIN), 998);
  await periodStarts('sep_nostart_pay', end1);
  const badStart = subEvent('sep_nostart_pay', 'subscription.renewed', end1 + 8 * MIN, end2, 'pay_nostart_p2');
  badStart.data.previous_billing_date = 'not-a-date';
  await hook(badStart, end1 + 8 * MIN);
  assert.equal(await remaining('sep_nostart_pay', end1 + 9 * MIN), 998);
  // Event first: no new count yet (still the old period's 0 left, access confirmed to end2);
  // the payment then opens the period at its real start, with the gap usage counted: 998.
  await gap('sep_nostart_ev');
  await hook(subEvent('sep_nostart_ev', 'subscription.renewed', end1 + 4 * MIN, end2 + 5000, 'pay_nostart_e2'), end1 + 4 * MIN);
  assert.equal(await remaining('sep_nostart_ev', end1 + 5 * MIN), 0);
  assert.equal((await state('sep_nostart_ev')).periodStart, null);
  sameTime((await state('sep_nostart_ev')).expires, end2 + 5000);
  assert.equal((await convert('sep_nostart_ev', 1, end1 + 5 * MIN)).status, 402);
  await hook(payment('sep_nostart_ev', 'pay_nostart_e2', 'renewal', end1 + 6 * MIN, end1, end2), end1 + 6 * MIN);
  assert.equal(await remaining('sep_nostart_ev', end1 + 7 * MIN), 998);
  await periodStarts('sep_nostart_ev', end1);

  // Refunded during the gap: a renewal confirmation delivered afterwards does not restore access.
  await gap('sep_gap_refund');
  await hook(payment('sep_gap_refund', 'pay_gap_refund_2', 'renewal', end1 + 4 * MIN, end1, end2), end1 + 4 * MIN);
  const refundRes = await sendSignedWebhook(env, {
    type: 'refund.succeeded',
    timestamp: iso(end1 + 5 * MIN),
    data: { refund_id: 'ref_gap_1', payment_id: 'pay_gap_refund_2', amount: 999, currency: 'USD', is_partial: false },
  }, {
    webhookId: 'msg_sep_refund',
    nowMs: end1 + 5 * MIN,
    fetch: async () => new Response(JSON.stringify({ subscription_id: 'sep_gap_refund', status: 'cancelled' }), { status: 200 }),
  });
  assert.equal(refundRes.status, 200);
  const refundedCode = (await state('sep_gap_refund')).code;
  await hook(subEvent('sep_gap_refund', 'subscription.renewed', end1 + 6 * MIN, end2, 'pay_gap_refund_2', end1), end1 + 6 * MIN);
  await hook(payment('sep_gap_refund', 'pay_gap_refund_3', 'renewal', end1 + 7 * MIN, end1, end2), end1 + 7 * MIN);
  const quotaAfterRefund = await (await handleQuota(
    new Request('https://photoanim.net/api/quota', { headers: { 'X-Credit-Code': refundedCode } }), env, { now: () => end1 + 8 * MIN }
  )).json();
  assert.notEqual(quotaAfterRefund.tier, 'pro_monthly');
  assert.notEqual((await convert('sep_gap_refund', 1, end1 + 8 * MIN)).status, 200);
});

test('client disconnect during analysis: reservation is settled inside ctx.waitUntil and given back for guest, free, credits and Pro; a failed give-back is logged and answered with normal JSON', async () => {
  const env = makeEnv();
  const nowMs = Date.parse('2026-11-29T12:00:00Z');
  const deps = { now: () => nowMs };

  // Free pass.
  const fp = await (await claimFreePass(env, 'abort-free@gmail.com', { ip: '203.0.113.20', now: deps.now })).json();

  // Credit pack (200 credits).
  const co = await (await handleCheckout(
    new Request('https://photoanim.net/api/checkout', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ plan: 'credits_200', email: 'abort-credits@example.com', token: BROWSER_TOKEN }),
    }),
    env,
    {
      ...deps,
      fetch: async () => new Response(
        JSON.stringify({ session_id: 'cks_abort', checkout_url: 'https://test.checkout.dodopayments.com/session/cks_abort' }),
        { status: 200, headers: { 'Content-Type': 'application/json' } }
      ),
    }
  )).json();
  const pay = await sendSignedWebhook(env, {
    type: 'payment.succeeded',
    timestamp: new Date(nowMs).toISOString(),
    data: {
      payment_id: 'pay_abort_001',
      checkout_session_id: 'cks_abort',
      total_amount: 499,
      currency: 'USD',
      customer: { customer_id: 'cus_abort_c', email: 'abort-credits@example.com', name: 'Abort Credits' },
      product_cart: [{ product_id: 'pdt_test_credits_200', quantity: 1 }],
      metadata: { order_id: co.orderId, plan: 'credits_200' },
    },
  }, { webhookId: 'msg_abort_pay', nowMs });
  assert.equal(pay.status, 200);
  const creditsCode = (await env.DB.prepare("SELECT code FROM credit_codes WHERE email = 'abort-credits@example.com'").first()).code;

  // Pro Monthly.
  const sub = await sendSignedWebhook(env, {
    type: 'subscription.active',
    timestamp: new Date(nowMs).toISOString(),
    data: {
      subscription_id: 'sub_abort_001',
      product_id: 'pdt_test_pro_monthly',
      status: 'active',
      recurring_pre_tax_amount: 999,
      currency: 'USD',
      next_billing_date: '2026-12-29T12:00:00Z',
      customer: { customer_id: 'cus_abort_p', email: 'abort-pro@example.com', name: 'Abort Pro' },
    },
  }, { webhookId: 'msg_abort_sub', nowMs });
  assert.equal(sub.status, 200);
  const proCode = (await env.DB.prepare("SELECT code FROM credit_codes WHERE email = 'abort-pro@example.com'").first()).code;

  const quotaOf = async (headers) => (await (await handleQuota(
    new Request('https://photoanim.net/api/quota', { headers }), env, deps
  )).json()).remaining;
  const historyCount = async () =>
    (await env.DB.prepare('SELECT COUNT(*) AS n FROM prompt_history').first()).n;

  const cases = [
    { name: 'guest', headers: { 'CF-Connecting-IP': '203.0.113.10' }, images: 1, before: 1 },
    { name: 'free', headers: { 'X-Client-Token': fp.token, 'CF-Connecting-IP': '203.0.113.20' }, images: 1, before: 5 },
    { name: 'credits', headers: { 'X-Credit-Code': creditsCode }, images: 3, before: 200 },
    { name: 'pro', headers: { 'X-Credit-Code': proCode }, images: 3, before: 1000 },
  ];

  const realPrepare = env.DB.prepare.bind(env.DB);
  const RESERVE_RE = /^\s*(UPDATE quota_usage\s+SET used_count = used_count \+|UPDATE credit_codes\s+SET credits_balance = credits_balance - |INSERT INTO pro_usage)/;

  for (const c of cases) {
    assert.equal(await quotaOf(c.headers), c.before, c.name + ' starts full');

    // Gemini call that only ends when its signal aborts, like a real fetch.
    let geminiCalls = 0;
    let markStarted;
    const started = new Promise(resolve => { markStarted = resolve; });
    const hangingFetch = (url, init) => new Promise((resolve, reject) => {
      geminiCalls++;
      assert.ok(init.signal, c.name + ': request signal is passed to the Gemini call');
      init.signal.addEventListener('abort', () => reject(new DOMException('aborted', 'AbortError')));
      markStarted();
    });

    const controller = new AbortController();
    const waited = [];
    const ctx = { waitUntil: p => waited.push(p) };
    // How many promises the runtime was already holding when the count was taken.
    let waitedAtReservation = null;
    env.DB.prepare = (sql) => {
      if (waitedAtReservation === null && RESERVE_RE.test(sql)) waitedAtReservation = waited.length;
      return realPrepare(sql);
    };
    const responsePromise = handleConvert(
      new Request('https://photoanim.net/api/convert', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...c.headers },
        body: JSON.stringify({ images: Array.from({ length: c.images }, () => ({ mimeType: 'image/png', data: SAMPLE_PNG_B64 })) }),
        signal: controller.signal,
      }),
      env,
      { ...deps, fetch: hangingFetch, ctx }
    );
    // The handler's own promise is what the runtime may drop on disconnect; what must
    // finish is the promise given to ctx.waitUntil.
    responsePromise.catch(() => {});

    await started;
    env.DB.prepare = realPrepare;
    assert.equal(waited.length, 1, c.name + ': settlement handed to ctx.waitUntil');
    assert.equal(waitedAtReservation, 1, c.name + ': handed to ctx.waitUntil before the count is taken');
    assert.equal(await quotaOf(c.headers), c.before - c.images, c.name + ' reserved while in flight');

    controller.abort();
    await Promise.all(waited);
    assert.equal(await quotaOf(c.headers), c.before, c.name + ' refunded after disconnect');
    assert.ok(geminiCalls <= 2, c.name + ': no further Gemini calls after disconnect');
    assert.equal(await historyCount(), 0, c.name + ': nothing saved to history');

    const res = await responsePromise;
    assert.equal(res.status, 499);
    assert.equal((await res.json()).code, 'CLIENT_DISCONNECTED');
  }

  // Disconnect noticed only after Gemini has answered: still refunded, nothing delivered.
  {
    const controller = new AbortController();
    const waited = [];
    const ok = fakeGeminiFetch(['midjourney', 'flux', 'nano_banana', 'general']);
    const res = await handleConvert(
      new Request('https://photoanim.net/api/convert', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'X-Credit-Code': creditsCode },
        body: JSON.stringify({ images: [{ mimeType: 'image/png', data: SAMPLE_PNG_B64 }] }),
        signal: controller.signal,
      }),
      env,
      { ...deps, fetch: async (url, init) => { const r = await ok(url, init); controller.abort(); return r; }, ctx: { waitUntil: p => waited.push(p) } }
    );
    assert.equal(res.status, 499);
    assert.equal(await quotaOf({ 'X-Credit-Code': creditsCode }), 200);
    assert.equal(await historyCount(), 0);
  }

  // No disconnect: unchanged behaviour, and the history write is part of the waitUntil promise.
  {
    const waited = [];
    const res = await handleConvert(
      new Request('https://photoanim.net/api/convert', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'X-Credit-Code': creditsCode },
        body: JSON.stringify({ images: [{ mimeType: 'image/png', data: SAMPLE_PNG_B64 }, { mimeType: 'image/png', data: SAMPLE_PNG_B64 }] }),
      }),
      env,
      { ...deps, fetch: fakeGeminiFetch(['midjourney', 'flux', 'nano_banana', 'general']), ctx: { waitUntil: p => waited.push(p) } }
    );
    assert.equal(res.status, 200);
    const body = await res.json();
    assert.equal(body.remaining, 198);
    assert.equal(body.historySaved, true);
    assert.equal(waited.length, 1);
    assert.equal((await waited[0]).historyId, body.historyId);
    assert.equal(await historyCount(), 1);
  }

  // The Worker entry point forwards ctx to /api/convert.
  {
    const waited = [];
    const realFetch = globalThis.fetch;
    const gemini = fakeGeminiFetch(['general']);
    // Gemini is faked here; the Prompt Sift scan still goes to the default fake behind realFetch.
    globalThis.fetch = (url, init) => (String(url).startsWith('https://api.waffo.ai/') ? realFetch(url, init) : gemini(url, init));
    try {
      const res = await worker.fetch(
        new Request('https://photoanim.net/api/convert', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'CF-Connecting-IP': '203.0.113.30' },
          body: JSON.stringify({ images: [{ mimeType: 'image/png', data: SAMPLE_PNG_B64 }] }),
        }),
        env,
        { waitUntil: p => waited.push(p) }
      );
      assert.equal(res.status, 200);
      assert.equal(waited.length, 1);
    } finally {
      globalThis.fetch = realFetch;
    }
  }

  const convertWith = (headers, count, { controller, fetchFn, waited = [] }) => handleConvert(
    new Request('https://photoanim.net/api/convert', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...headers },
      body: JSON.stringify({ images: Array.from({ length: count }, () => ({ mimeType: 'image/png', data: SAMPLE_PNG_B64 })) }),
      signal: controller.signal,
    }),
    env,
    { ...deps, fetch: fetchFn, ctx: { waitUntil: p => waited.push(p) } }
  );
  let geminiCalls = 0;
  const okAll = fakeGeminiFetch(['midjourney', 'flux', 'nano_banana', 'general']);
  const countingFetch = async (url, init) => { geminiCalls++; return okAll(url, init); };
  // Runs `onMatch` once, when the first statement matching `re` is prepared.
  const onPrepare = (re, onMatch) => {
    let fired = false;
    env.DB.prepare = (sql) => {
      if (!fired && re.test(sql)) { fired = true; return onMatch(sql); }
      return realPrepare(sql);
    };
    return () => fired;
  };

  try {
    // Pro: disconnect while the count is being re-read, right after it was taken.
    {
      const controller = new AbortController();
      let reserved = false;
      let aborted = false;
      env.DB.prepare = (sql) => {
        if (RESERVE_RE.test(sql)) reserved = true;
        else if (reserved && !aborted && /^\s*SELECT COALESCE\(SUM\(p\.count\), 0\) AS used/.test(sql)) { aborted = true; controller.abort(); }
        return realPrepare(sql);
      };
      const res = await convertWith({ 'X-Credit-Code': proCode }, 2, { controller, fetchFn: countingFetch });
      env.DB.prepare = realPrepare;
      assert.equal(aborted, true);
      assert.equal(res.status, 499);
      assert.equal(geminiCalls, 0);
      assert.equal(await quotaOf({ 'X-Credit-Code': proCode }), 1000);
    }

    // Guest: already gone before the count is taken: nothing is reserved at all.
    {
      const controller = new AbortController();
      let reserveStatements = 0;
      let aborted = false;
      env.DB.prepare = (sql) => {
        if (RESERVE_RE.test(sql)) reserveStatements++;
        else if (!aborted && /^\s*SELECT used_count FROM quota_usage/.test(sql)) { aborted = true; controller.abort(); }
        return realPrepare(sql);
      };
      const res = await convertWith({ 'CF-Connecting-IP': '203.0.113.40' }, 1, { controller, fetchFn: countingFetch });
      env.DB.prepare = realPrepare;
      assert.equal(aborted, true);
      assert.equal(res.status, 499);
      assert.equal(reserveStatements, 0);
      assert.equal(geminiCalls, 0);
      assert.equal(await quotaOf({ 'CF-Connecting-IP': '203.0.113.40' }), 1);
    }

    // Credits: disconnect while the result is being saved to history, and the save works:
    // the prompts are in the user's history, so the conversion stays charged.
    {
      const controller = new AbortController();
      const fired = onPrepare(/^\s*INSERT INTO prompt_history/, (sql) => { controller.abort(); return realPrepare(sql); });
      const res = await convertWith({ 'X-Credit-Code': creditsCode }, 1, { controller, fetchFn: countingFetch });
      env.DB.prepare = realPrepare;
      assert.equal(fired(), true);
      assert.equal(res.status, 200);
      assert.equal((await res.json()).historySaved, true);
      assert.equal(await quotaOf({ 'X-Credit-Code': creditsCode }), 197);
      assert.equal(await historyCount(), 2);
    }

    // Credits: disconnect while saving to history and the save fails: the result can reach
    // nobody, so the credits come back.
    {
      const controller = new AbortController();
      const fired = onPrepare(/^\s*INSERT INTO prompt_history/, () => { controller.abort(); throw new Error('D1 write failed'); });
      const res = await convertWith({ 'X-Credit-Code': creditsCode }, 2, { controller, fetchFn: countingFetch });
      env.DB.prepare = realPrepare;
      assert.equal(fired(), true);
      assert.equal(res.status, 499);
      assert.equal(await quotaOf({ 'X-Credit-Code': creditsCode }), 197);
      assert.equal(await historyCount(), 2);
    }

    // When every rollback retry fails persistently, neither the request nor the promise held
    // by ctx.waitUntil rejects: the failure is logged with a fixed code, a compensation row is
    // persisted in pending_quota_rollbacks, and the answer is normal JSON that does not claim
    // the credits came back.
    const ROLLBACK_SECRET = 'd1-internal rollback-leak@example.com';
    const realBatch = env.DB.batch.bind(env.DB);
    const failRollbackAlways = () => {
      let fired = false;
      env.DB.batch = async (stmts) => {
        if (stmts.some(s => /^\s*UPDATE credit_codes\s+SET credits_balance = credits_balance \+/.test(s._sql))) {
          fired = true;
          throw new Error(ROLLBACK_SECRET);
        }
        return realBatch(stmts);
      };
      return () => fired;
    };
    const logged = [];
    const realConsoleError = console.error;
    console.error = (...args) => { logged.push(JSON.stringify(args)); };
    try {
      // Disconnect during the Gemini call.
      {
        const controller = new AbortController();
        const waited = [];
        const fired = failRollbackAlways();
        const res = await convertWith({ 'X-Credit-Code': creditsCode }, 1, {
          controller,
          waited,
          fetchFn: async () => { controller.abort(); throw new DOMException('aborted', 'AbortError'); },
        });
        env.DB.batch = realBatch;
        assert.equal(fired(), true);
        assert.equal(res.status, 499);
        const body = await res.json();
        assert.equal(body.code, 'CLIENT_DISCONNECTED');
        assert.equal(body.quotaReturned, false);
        assert.doesNotMatch(body.error, /not charged/);
        assert.deepEqual(await waited[0], { ok: false, aborted: true, returned: false });
        assert.equal(await quotaOf({ 'X-Credit-Code': creditsCode }), 196);
      }
      // Still connected, Gemini fails: same handling, 502.
      {
        const controller = new AbortController();
        const fired = failRollbackAlways();
        const res = await convertWith({ 'X-Credit-Code': creditsCode }, 1, {
          controller,
          fetchFn: async () => new Response('boom', { status: 500 }),
        });
        env.DB.batch = realBatch;
        assert.equal(fired(), true);
        assert.equal(res.status, 502);
        const body = await res.json();
        assert.equal(body.code, 'UPSTREAM_ERROR');
        assert.equal(body.quotaReturned, false);
        assert.equal(await quotaOf({ 'X-Credit-Code': creditsCode }), 195);
      }
      // And when the write works, the answers say so.
      {
        const controller = new AbortController();
        const res = await convertWith({ 'X-Credit-Code': creditsCode }, 1, {
          controller,
          fetchFn: async () => new Response('boom', { status: 500 }),
        });
        assert.equal(res.status, 502);
        const body = await res.json();
        assert.equal(body.quotaReturned, true);
        assert.match(body.error, /not charged/);
        assert.equal(await quotaOf({ 'X-Credit-Code': creditsCode }), 195);
      }
    } finally {
      env.DB.batch = realBatch;
      console.error = realConsoleError;
    }
    const rollbackLogs = logged.filter(l => l.includes('Quota rollback failed'));
    assert.equal(rollbackLogs.length, 2);
    for (const l of rollbackLogs) {
      assert.match(l, /QUOTA_ROLLBACK_FAILED/);
      assert.match(l, /"tier":"credits"/);
      assert.match(l, /"count":1/);
    }
    for (const l of logged) assert.doesNotMatch(l, /rollback-leak@example\.com|d1-internal/);
    const pendingRowCount = await env.DB.prepare(
      "SELECT COUNT(*) AS n FROM pending_quota_rollbacks WHERE status = 'pending'"
    ).first();
    assert.equal(pendingRowCount.n, 2);
  } finally {
    env.DB.prepare = realPrepare;
  }
});

function convertWith(env, token, { ip, now } = {}) {
  return handleConvert(
    new Request('https://photoanim.net/api/convert', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-Client-Token': token, ...(ip ? { 'CF-Connecting-IP': ip } : {}) },
      body: JSON.stringify({ images: [{ mimeType: 'image/png', data: SAMPLE_PNG_B64 }] }),
    }),
    env,
    { fetch: fakeGeminiFetch(['general']), ...(now ? { now } : {}) }
  );
}

test('free pass: no code, a wrong code and an expired code grant nothing; the right code grants exactly 5 that day', async () => {
  const env = makeEnv();
  const ip = '203.0.113.50';
  const t0 = Date.parse('2026-11-29T10:00:00Z');
  const now = () => t0;
  const email = 'verify-me@gmail.com';
  const token = 'tok_unverified_0123456789abcdef012345';

  // 1. Not verified: email alone (the old behaviour) is refused, before and after a code was sent.
  let res = await claim(env, { email, token }, { ip, now });
  assert.equal(res.status, 403);
  assert.equal((await res.json()).code, 'VERIFICATION_REQUIRED');
  res = await claim(env, { email, token, code: '123456' }, { ip, now });
  assert.equal(res.status, 403);
  assert.equal((await res.json()).code, 'VERIFICATION_REQUIRED');

  const mailbox = fakeMailbox();
  res = await sendCode(env, email, { ip, now, mailbox });
  assert.equal(res.status, 200);
  assert.deepEqual(await res.json(), { sent: true, expiresInSeconds: 600, resendAfterSeconds: 60 });
  assert.equal(mailbox.sent.length, 1);
  assert.equal(mailbox.last().to, email);
  assert.equal(mailbox.last().from, 'PhotoAnim <verify@photoanim.net>');
  const code = mailbox.last().code;
  // The code is stored only as a hash.
  const row = env.DB._db.prepare('SELECT * FROM email_verifications').get();
  assert.equal(JSON.stringify(row).includes(code), false);

  res = await claim(env, { email, token }, { ip, now });
  assert.equal(res.status, 403);
  assert.equal((await res.json()).code, 'VERIFICATION_REQUIRED');
  // The unverified token is a guest: 1 lifetime trial, never the 5/day free tier.
  const guestQuota = await (await handleQuota(
    new Request('https://photoanim.net/api/quota', { headers: { 'X-Client-Token': token, 'CF-Connecting-IP': ip } }), env, { now }
  )).json();
  assert.equal(guestQuota.tier, 'guest');
  assert.equal(env.DB._db.prepare('SELECT COUNT(*) AS n FROM free_passes').get().n, 0);

  // 2. Wrong code.
  const wrong = code === '000000' ? '000001' : '000000';
  res = await claim(env, { email, token, code: wrong }, { ip, now });
  assert.equal(res.status, 400);
  let body = await res.json();
  assert.equal(body.code, 'INVALID_CODE');
  assert.equal(body.attemptsRemaining, 4);
  res = await claim(env, { email, token, code: 'abc' }, { ip, now });
  assert.equal(res.status, 400);
  assert.equal((await res.json()).code, 'INVALID_CODE');
  assert.equal(env.DB._db.prepare('SELECT COUNT(*) AS n FROM free_passes').get().n, 0);

  // 3. Expired code: the right code, 10 minutes later.
  res = await claim(env, { email, token, code }, { ip, now: () => t0 + 10 * 60 * 1000 });
  assert.equal(res.status, 410);
  assert.equal((await res.json()).code, 'CODE_EXPIRED');
  assert.equal(env.DB._db.prepare('SELECT COUNT(*) AS n FROM free_passes').get().n, 0);

  // 4. Right code inside the window: 5 conversions that day, the 6th is refused, next UTC day is 5 again.
  res = await claim(env, { email, token, code }, { ip, now: () => t0 + 9 * 60 * 1000 });
  assert.equal(res.status, 200);
  body = await res.json();
  assert.equal(body.tier, 'free');
  assert.equal(body.token, token);
  assert.equal(body.alreadyClaimed, false);
  assert.equal(body.dailyLimit, 5);
  assert.equal(body.remaining, 5);
  for (let i = 0; i < 5; i++) {
    const r = await convertWith(env, token, { ip, now });
    assert.equal(r.status, 200);
    assert.equal((await r.json()).remaining, 4 - i);
  }
  const sixth = await convertWith(env, token, { ip, now });
  assert.equal(sixth.status, 402);
  assert.equal((await sixth.json()).code, 'FREE_QUOTA_EXCEEDED');
  const nextDay = await convertWith(env, token, { ip, now: () => t0 + 24 * 3600 * 1000 });
  assert.equal(nextDay.status, 200);

  // A code works once.
  res = await claim(env, { email, code }, { ip, now: () => t0 + 9 * 60 * 1000 });
  assert.equal(res.status, 410);
  assert.equal((await res.json()).code, 'CODE_EXPIRED');
  // The verified token re-reads its quota without a new code.
  res = await claim(env, { email, token }, { ip, now });
  assert.equal(res.status, 200);
  assert.equal((await res.json()).remaining, 0);
  // ...but not for another mailbox.
  res = await claim(env, { email: 'someone-else@gmail.com', token }, { ip, now });
  assert.equal(res.status, 409);
  assert.equal((await res.json()).code, 'TOKEN_EMAIL_MISMATCH');
});

test('free pass: guessing is capped at 5 per code, a new code retires the old one, sends are rate limited', async () => {
  const env = makeEnv();
  const t0 = Date.parse('2026-11-29T10:00:00Z');
  const email = 'limits@outlook.com';
  const mailbox = fakeMailbox();
  const ip = '203.0.113.60';

  assert.equal((await sendCode(env, email, { ip, now: () => t0, mailbox })).status, 200);
  const first = mailbox.last().code;
  const wrong = first === '111111' ? '222222' : '111111';
  for (let i = 0; i < 5; i++) {
    const r = await claim(env, { email, code: wrong }, { ip, now: () => t0 });
    assert.equal(r.status, 400);
    assert.equal((await r.json()).attemptsRemaining, 4 - i);
  }
  // After 5 wrong guesses even the right code is refused.
  let res = await claim(env, { email, code: first }, { ip, now: () => t0 });
  assert.equal(res.status, 429);
  assert.equal((await res.json()).code, 'TOO_MANY_ATTEMPTS');

  // Cooldown: a second send inside 60 s is refused and sends no email.
  res = await sendCode(env, email, { ip, now: () => t0 + 30 * 1000, mailbox });
  assert.equal(res.status, 429);
  let body = await res.json();
  assert.equal(body.code, 'SEND_RATE_LIMITED');
  assert.equal(body.retryAfterSeconds, 30);
  assert.equal(mailbox.sent.length, 1);

  // A new code after the cooldown retires the old one.
  assert.equal((await sendCode(env, email, { ip, now: () => t0 + 61 * 1000, mailbox })).status, 200);
  const second = mailbox.last().code;
  if (second !== first) {
    res = await claim(env, { email, code: first }, { ip, now: () => t0 + 62 * 1000 });
    assert.equal(res.status, 400);
    assert.equal((await res.json()).code, 'INVALID_CODE');
  }
  res = await claim(env, { email, code: second }, { ip, now: () => t0 + 63 * 1000 });
  assert.equal(res.status, 200);

  // Per-email cap: 5 sends per 24 h (2 used above).
  for (let i = 2; i < 5; i++) {
    assert.equal((await sendCode(env, email, { ip, now: () => t0 + i * 120 * 1000, mailbox })).status, 200);
  }
  res = await sendCode(env, email, { ip, now: () => t0 + 3600 * 1000, mailbox });
  assert.equal(res.status, 429);
  body = await res.json();
  assert.equal(body.code, 'SEND_RATE_LIMITED');
  assert.equal(body.retryAfterSeconds, 23 * 3600);
  assert.equal(mailbox.sent.length, 5);
  // The window rolls: 24 h after the first send one more is allowed.
  assert.equal((await sendCode(env, email, { ip, now: () => t0 + 24 * 3600 * 1000, mailbox })).status, 200);

  // Per-IP cap: 10 sends per 24 h across different mailboxes.
  const env2 = makeEnv();
  for (let i = 0; i < 10; i++) {
    assert.equal((await sendCode(env2, `ipcap${i}@gmail.com`, { ip, now: () => t0, mailbox })).status, 200);
  }
  res = await sendCode(env2, 'ipcap10@gmail.com', { ip, now: () => t0, mailbox });
  assert.equal(res.status, 429);
  assert.equal((await res.json()).code, 'SEND_RATE_LIMITED');
  assert.equal((await sendCode(env2, 'ipcap10@gmail.com', { ip: '203.0.113.61', now: () => t0, mailbox })).status, 200);

  // Parallel sends for one mailbox: exactly one email goes out.
  const env3 = makeEnv();
  const mb3 = fakeMailbox();
  const statuses = (await Promise.all([0, 1, 2, 3].map(() => sendCode(env3, 'race@gmail.com', { ip, now: () => t0, mailbox: mb3 })))).map(r => r.status);
  assert.deepEqual(statuses.sort(), [200, 429, 429, 429]);
  assert.equal(mb3.sent.length, 1);
});

test('free pass: one mailbox is one pass (no refresh, no stacking, aliases included)', async () => {
  const env = makeEnv();
  const t0 = Date.parse('2026-11-29T10:00:00Z');
  const now = () => t0;
  const ipA = '203.0.113.70';
  const ipB = '203.0.113.71';

  const first = await (await claimFreePass(env, 'jane.doe@gmail.com', { ip: ipA, now })).json();
  assert.equal(first.alreadyClaimed, false);
  for (let i = 0; i < 3; i++) assert.equal((await convertWith(env, first.token, { ip: ipA, now })).status, 200);

  // Same mailbox again, from another browser and IP, 2 minutes later: same pass, usage carried over.
  const later = () => t0 + 120 * 1000;
  const again = await (await claimFreePass(env, 'jane.doe@gmail.com', { ip: ipB, now: later })).json();
  assert.equal(again.alreadyClaimed, true);
  assert.equal(again.remaining, 2);
  assert.notEqual(again.token, first.token);
  // The earlier token is retired: it is a guest now, so two browsers cannot each hold the pass.
  const oldQuota = await (await handleQuota(
    new Request('https://photoanim.net/api/quota', { headers: { 'X-Client-Token': first.token, 'CF-Connecting-IP': ipA } }), env, { now: later }
  )).json();
  assert.equal(oldQuota.tier, 'guest');
  assert.equal(env.DB._db.prepare('SELECT COUNT(*) AS n FROM free_passes').get().n, 1);

  assert.equal((await convertWith(env, again.token, { ip: ipB, now: later })).status, 200);
  assert.equal((await convertWith(env, again.token, { ip: ipB, now: later })).status, 200);
  const over = await convertWith(env, again.token, { ip: ipB, now: later });
  assert.equal(over.status, 402);
  assert.equal((await over.json()).code, 'FREE_QUOTA_EXCEEDED');

  // Aliases of the same Gmail mailbox share the cooldown and the pass.
  const mailbox = fakeMailbox();
  let res = await sendCode(env, 'JaneDoe+promo@googlemail.com', { ip: '203.0.113.72', now: () => t0 + 150 * 1000, mailbox });
  assert.equal(res.status, 429);
  res = await sendCode(env, 'JaneDoe+promo@googlemail.com', { ip: '203.0.113.72', now: () => t0 + 200 * 1000, mailbox });
  assert.equal(res.status, 200);
  assert.equal(mailbox.last().to, 'janedoe+promo@googlemail.com');
  const alias = await (await claim(env, { email: 'j.a.n.e.doe@gmail.com', code: mailbox.last().code }, { ip: '203.0.113.72', now: () => t0 + 210 * 1000 })).json();
  assert.equal(alias.alreadyClaimed, true);
  assert.equal(alias.remaining, 0);
  assert.equal(env.DB._db.prepare('SELECT COUNT(*) AS n FROM free_passes').get().n, 1);
  assert.equal(env.DB._db.prepare('SELECT email FROM free_passes').get().email, 'janedoe@gmail.com');
});

test('free pass: disposable domains and non-mainstream domains are refused at send and at claim', async () => {
  const env = makeEnv();
  const mailbox = fakeMailbox();
  const cases = [
    ['someone@mailinator.com', 'DISPOSABLE_EMAIL'],
    ['someone@10minutemail.com', 'DISPOSABLE_EMAIL'],
    ['someone@inbox.yopmail.com', 'DISPOSABLE_EMAIL'],
    ['someone@example.com', 'EMAIL_DOMAIN_NOT_ALLOWED'],
    ['someone@my-small-company.io', 'EMAIL_DOMAIN_NOT_ALLOWED'],
    ['someone@gmail.com.evil.io', 'EMAIL_DOMAIN_NOT_ALLOWED'],
    ['someone@notgmail.com', 'EMAIL_DOMAIN_NOT_ALLOWED'],
  ];
  for (const [email, code] of cases) {
    let res = await sendCode(env, email, { mailbox });
    assert.equal(res.status, 403, email);
    assert.equal((await res.json()).code, code, email);
    res = await claim(env, { email, code: '123456' });
    assert.equal(res.status, 403, email);
    assert.equal((await res.json()).code, code, email);
  }
  let res = await sendCode(env, 'not-an-email', { mailbox });
  assert.equal(res.status, 400);
  assert.equal((await res.json()).code, 'INVALID_EMAIL');
  assert.equal(mailbox.sent.length, 0);
  assert.equal(env.DB._db.prepare('SELECT COUNT(*) AS n FROM email_verifications').get().n, 0);

  for (const email of ['a@gmail.com', 'a@outlook.com', 'a@yahoo.com', 'a@icloud.com', 'a@qq.com', 'a@163.com', 'a@proton.me']) {
    assert.equal((await sendCode(env, email, { ip: '203.0.113.80', mailbox })).status, 200, email);
  }
});

test('free pass: send-code fails closed without the email secret or when the provider fails, and leaks nothing to logs', async () => {
  const t0 = Date.parse('2026-11-29T10:00:00Z');
  for (const overrides of [{ RESEND_API_KEY: '' }, { FREE_PASS_EMAIL_FROM: '' }]) {
    const env = makeEnv(overrides);
    const mailbox = fakeMailbox();
    const res = await sendCode(env, 'a@gmail.com', { mailbox });
    assert.equal(res.status, 503);
    assert.equal((await res.json()).code, 'EMAIL_NOT_CONFIGURED');
    assert.equal(mailbox.sent.length, 0);
    assert.equal(env.DB._db.prepare('SELECT COUNT(*) AS n FROM email_verifications').get().n, 0);
  }

  const env = makeEnv();
  const logged = [];
  const origError = console.error;
  console.error = (...args) => logged.push(args.join(' '));
  let providerBody;
  try {
    let res = await handleFreePassSendCode(
      freePassRequest('/api/send-code', { email: 'fail@gmail.com' }, '203.0.113.90'), env,
      { now: () => t0, fetch: async (url, init) => { providerBody = init.body; return new Response('{"message":"secret upstream detail"}', { status: 500 }); } }
    );
    assert.equal(res.status, 502);
    assert.equal((await res.json()).code, 'EMAIL_SEND_FAILED');
    res = await handleFreePassSendCode(
      freePassRequest('/api/send-code', { email: 'fail@gmail.com' }, '203.0.113.90'), env,
      { now: () => t0, fetch: async () => { throw new Error('network down'); } }
    );
    assert.equal(res.status, 502);
  } finally {
    console.error = origError;
  }
  // Nothing delivered: no usable code is left and the user can retry at once.
  assert.equal(env.DB._db.prepare('SELECT COUNT(*) AS n FROM email_verifications').get().n, 0);
  const code = JSON.parse(providerBody).text.match(/\b(\d{6})\b/)[1];
  const res = await claim(env, { email: 'fail@gmail.com', code }, { now: () => t0 });
  assert.equal(res.status, 403);
  assert.equal(logged.length, 2);
  assert.equal(logged.some(l => l.includes('fail@gmail.com') || l.includes(code) || l.includes('secret upstream detail')), false);
  assert.equal((await sendCode(env, 'fail@gmail.com', { ip: '203.0.113.90', now: () => t0 })).status, 200);

  // Routed through the Worker entry point.
  const routed = await worker.fetch(freePassRequest('/api/send-code', { email: 'x@mailinator.com' }), makeEnv());
  assert.equal(routed.status, 403);
  const wrongMethod = await worker.fetch(new Request('https://photoanim.net/api/send-code'), makeEnv());
  assert.equal(wrongMethod.status, 405);
});

test('free pass routes: /api/verify-code issues the pass; /api/free-pass only serves a verified token and ignores codes', async () => {
  const env = makeEnv();
  const ip = '203.0.113.120';
  const t0 = Date.parse('2026-11-29T10:00:00Z');
  const now = () => t0;
  const email = 'routes@gmail.com';
  const mailbox = fakeMailbox();
  assert.equal((await sendCode(env, email, { ip, now, mailbox })).status, 200);
  const code = mailbox.last().code;

  // The right code sent to /api/free-pass grants nothing and does not use the code up.
  let res = await handleFreePass(freePassRequest('/api/free-pass', { email, code }, ip), env, { now });
  assert.equal(res.status, 403);
  assert.equal((await res.json()).code, 'VERIFICATION_REQUIRED');
  assert.equal(env.DB._db.prepare('SELECT COUNT(*) AS n FROM free_passes').get().n, 0);
  assert.equal(env.DB._db.prepare('SELECT consumed_at FROM email_verifications').get().consumed_at, null);

  // /api/verify-code without a code is refused; with the code it issues the token.
  res = await handleVerifyCode(freePassRequest('/api/verify-code', { email }, ip), env, { now });
  assert.equal(res.status, 403);
  assert.equal((await res.json()).code, 'VERIFICATION_REQUIRED');
  res = await handleVerifyCode(freePassRequest('/api/verify-code', { email, code }, ip), env, { now });
  assert.equal(res.status, 200);
  const pass = await res.json();
  assert.equal(pass.tier, 'free');
  assert.equal(pass.remaining, 5);

  // A verified token reads its quota from /api/free-pass; an unknown token and a missing token do not.
  res = await handleFreePass(freePassRequest('/api/free-pass', { email, token: pass.token }, ip), env, { now });
  assert.equal(res.status, 200);
  const read = await res.json();
  assert.equal(read.token, pass.token);
  assert.equal(read.alreadyClaimed, true);
  assert.equal(read.remaining, 5);
  res = await handleFreePass(freePassRequest('/api/free-pass', { email, token: 'tok_unknown_0123456789abcdef0123456' }, ip), env, { now });
  assert.equal(res.status, 403);
  res = await handleFreePass(freePassRequest('/api/free-pass', { email }, ip), env, { now });
  assert.equal(res.status, 403);

  // Through the Worker entry point: the new paths are routed, the old send path is gone.
  res = await worker.fetch(freePassRequest('/api/verify-code', { email, code: '000000' }, ip), env);
  assert.equal(res.status, 410);
  assert.equal((await worker.fetch(new Request('https://photoanim.net/api/verify-code'), env)).status, 405);
  assert.equal((await worker.fetch(freePassRequest('/api/free-pass/send-code', { email }, ip), env)).status, 404);
});

test('free pass: malformed addresses get 400 INVALID_EMAIL on every route before any email is sent', async () => {
  const env = makeEnv();
  const ip = '203.0.113.130';
  const mailbox = fakeMailbox();
  const bad = [
    '.example@outlook.com', 'example.@outlook.com', 'exa..mple@outlook.com', 'exa mple@gmail.com',
    'a@b@gmail.com', 'exa(mple)@gmail.com', '"quoted"@gmail.com', 'example@-gmail.com', 'example@gmail..com',
    '@gmail.com', 'example@gmail', 'a'.repeat(65) + '@gmail.com',
  ];
  for (const email of bad) {
    for (const [path, body] of [['/api/send-code', { email }], ['/api/verify-code', { email, code: '123456' }], ['/api/free-pass', { email }]]) {
      const res = await worker.fetch(freePassRequest(path, body, ip), env);
      assert.equal(res.status, 400, path + ' ' + email);
      assert.equal((await res.json()).code, 'INVALID_EMAIL', path + ' ' + email);
    }
    const direct = await sendCode(env, email, { ip, mailbox });
    assert.equal(direct.status, 400, email);
  }
  assert.equal(mailbox.sent.length, 0);
  assert.equal(env.DB._db.prepare('SELECT COUNT(*) AS n FROM email_verifications').get().n, 0);

  // Ordinary addresses, including dots, plus tags and mixed case, still pass.
  for (const email of ['first.last@outlook.com', 'First.Last+tag@Gmail.com', 'a_b-c@qq.com', 'x@163.com']) {
    assert.equal((await sendCode(env, email, { ip: '203.0.113.' + (131 + mailbox.sent.length), mailbox })).status, 200, email);
  }
  assert.equal(mailbox.sent.length, 4);
});

test('free pass: Apple alias domains are one mailbox; the cron purges verification records after 24 h', async () => {
  const env = makeEnv();
  const t0 = Date.parse('2026-11-29T10:00:00Z');
  const first = await (await claimFreePass(env, 'sam@me.com', { ip: '203.0.113.95', now: () => t0 })).json();
  assert.equal(first.alreadyClaimed, false);
  assert.equal((await convertWith(env, first.token, { ip: '203.0.113.95', now: () => t0 })).status, 200);
  const again = await (await claimFreePass(env, 'sam@icloud.com', { ip: '203.0.113.96', now: () => t0 + 120 * 1000 })).json();
  assert.equal(again.alreadyClaimed, true);
  assert.equal(again.remaining, 4);
  assert.equal(env.DB._db.prepare('SELECT email FROM free_passes').get().email, 'sam@icloud.com');

  assert.equal(env.DB._db.prepare('SELECT COUNT(*) AS n FROM email_verifications').get().n, 2);
  await purgeOldVerifications(env, t0 + 24 * 3600 * 1000 - 1000);
  assert.equal(env.DB._db.prepare('SELECT COUNT(*) AS n FROM email_verifications').get().n, 2);
  await purgeOldVerifications(env, t0 + 24 * 3600 * 1000);
  assert.equal(env.DB._db.prepare('SELECT COUNT(*) AS n FROM email_verifications').get().n, 1);
  env.DB._db.prepare("UPDATE email_verifications SET created_at = '2000-01-01T00:00:00.000Z'").run();
  const pending = [];
  await worker.scheduled({}, env, { waitUntil: p => pending.push(p) });
  await Promise.all(pending);
  assert.equal(env.DB._db.prepare('SELECT COUNT(*) AS n FROM email_verifications').get().n, 0);
});

test('free pass: a code superseded while its claim is in flight cannot be consumed', async () => {
  const env = makeEnv();
  const t0 = Date.parse('2026-11-29T10:00:00Z');
  const email = 'race-claim@gmail.com';
  const mailbox = fakeMailbox();
  assert.equal((await sendCode(env, email, { ip: '203.0.113.97', now: () => t0, mailbox })).status, 200);
  const oldCode = mailbox.last().code;

  // A newer code is recorded after the claim has read the old one as newest, just before it consumes it.
  const realPrepare = env.DB.prepare.bind(env.DB);
  let injected = false;
  env.DB.prepare = sql => {
    if (!injected && /UPDATE email_verifications SET consumed_at/.test(sql)) {
      injected = true;
      env.DB._db.prepare(
        `INSERT INTO email_verifications (id, email, code_hash, ip_hash, attempts, created_at, expires_at)
         VALUES ('pa_ver_newer', ?, 'x', 'x', 0, ?, ?)`
      ).run(email, new Date(t0 + 61 * 1000).toISOString(), new Date(t0 + 661 * 1000).toISOString());
    }
    return realPrepare(sql);
  };
  const res = await claim(env, { email, code: oldCode }, { ip: '203.0.113.97', now: () => t0 + 61 * 1000 });
  env.DB.prepare = realPrepare;
  assert.equal(injected, true);
  assert.equal(res.status, 410);
  assert.equal((await res.json()).code, 'CODE_EXPIRED');
  assert.equal(env.DB._db.prepare('SELECT COUNT(*) AS n FROM free_passes').get().n, 0);
  assert.equal(env.DB._db.prepare('SELECT COUNT(*) AS n FROM email_verifications WHERE consumed_at IS NOT NULL').get().n, 0);
});

test('free pass: a failed pass write leaves the code usable; overlapping send limits report the longest wait', async () => {
  const env = makeEnv();
  const t0 = Date.parse('2026-11-29T10:00:00Z');
  const email = 'retry-claim@gmail.com';
  const ip = '203.0.113.98';
  const mailbox = fakeMailbox();
  assert.equal((await sendCode(env, email, { ip, now: () => t0, mailbox })).status, 200);
  const code = mailbox.last().code;

  // The pass write fails once: the code must not stay consumed.
  const realPrepare = env.DB.prepare.bind(env.DB);
  env.DB.prepare = sql => realPrepare(/INSERT INTO free_passes/.test(sql) ? sql.replace('free_passes', 'no_such_table') : sql);
  await assert.rejects(claim(env, { email, code }, { ip, now: () => t0 + 1000 }));
  env.DB.prepare = realPrepare;
  assert.equal(env.DB._db.prepare('SELECT COUNT(*) AS n FROM email_verifications WHERE consumed_at IS NOT NULL').get().n, 0);
  assert.equal(env.DB._db.prepare('SELECT COUNT(*) AS n FROM free_passes').get().n, 0);
  let res = await claim(env, { email, code }, { ip, now: () => t0 + 2000 });
  assert.equal(res.status, 200);
  assert.equal((await res.json()).alreadyClaimed, false);
  // Used once: the same code is refused afterwards.
  res = await claim(env, { email, code }, { ip, now: () => t0 + 3000 });
  assert.equal(res.status, 410);

  // Sends 2..5 at 2-minute steps reach the per-email cap; 30 s after the last one both the
  // cooldown (30 s left) and the 24 h cap block, and the wait reported is the cap's.
  for (let i = 1; i < 5; i++) {
    assert.equal((await sendCode(env, email, { ip, now: () => t0 + i * 120 * 1000, mailbox })).status, 200);
  }
  const at = t0 + 4 * 120 * 1000 + 30 * 1000;
  res = await sendCode(env, email, { ip, now: () => at, mailbox });
  assert.equal(res.status, 429);
  assert.equal((await res.json()).retryAfterSeconds, (t0 + 24 * 3600 * 1000 - at) / 1000);
  assert.equal(mailbox.sent.length, 5);
});

test('free pass: two claims racing on one code at the same instant leave the winner with a working pass', async () => {
  const env = makeEnv();
  const t0 = Date.parse('2026-11-29T10:00:00Z');
  const email = 'same-instant@gmail.com';
  const ip = '203.0.113.99';
  const mailbox = fakeMailbox();
  assert.equal((await sendCode(env, email, { ip, now: () => t0, mailbox })).status, 200);
  const code = mailbox.last().code;
  const at = t0 + 1000;
  const responses = await Promise.all([
    claim(env, { email, code }, { ip, now: () => at }),
    claim(env, { email, code }, { ip, now: () => at }),
  ]);
  assert.deepEqual(responses.map(r => r.status).sort(), [200, 410]);
  const won = await responses.find(r => r.status === 200).json();
  // The refused claim wrote nothing: the only pass is the winner's.
  const rows = env.DB._db.prepare('SELECT token_hash FROM free_passes').all();
  assert.equal(rows.length, 1);
  const res = await claim(env, { email, token: won.token }, { ip, now: () => at + 1000 });
  assert.equal(res.status, 200);
});

test('free pass: a correct code is not counted as an attempt, and a claim consumes only its own code', async () => {
  const env = makeEnv();
  const t0 = Date.parse('2026-11-29T10:00:00Z');
  const email = 'fifth-try@gmail.com';
  const other = 'bystander@gmail.com';
  const ip = '203.0.113.100';
  const mailbox = fakeMailbox();
  assert.equal((await sendCode(env, other, { ip: '203.0.113.101', now: () => t0, mailbox })).status, 200);
  const otherCode = mailbox.last().code;
  assert.equal((await sendCode(env, email, { ip, now: () => t0, mailbox })).status, 200);
  const code = mailbox.last().code;
  const wrong = code === '000000' ? '111111' : '000000';

  // Four wrong guesses, then the correct code while the pass write fails: the code survives.
  for (let i = 1; i <= 4; i++) {
    assert.equal((await claim(env, { email, code: wrong }, { ip, now: () => t0 + i * 1000 })).status, 400);
  }
  const realPrepare = env.DB.prepare.bind(env.DB);
  env.DB.prepare = sql => realPrepare(/INSERT INTO free_passes/.test(sql) ? sql.replace('free_passes', 'no_such_table') : sql);
  await assert.rejects(claim(env, { email, code }, { ip, now: () => t0 + 5000 }));
  env.DB.prepare = realPrepare;
  let res = await claim(env, { email, code }, { ip, now: () => t0 + 6000 });
  assert.equal(res.status, 200);

  // The other mailbox's code was not consumed by that claim.
  res = await claim(env, { email: other, code: otherCode }, { ip: '203.0.113.101', now: () => t0 + 7000 });
  assert.equal(res.status, 200);

  // The guess limit still holds: after five wrong guesses even the correct code is refused.
  const email2 = 'guesser@gmail.com';
  assert.equal((await sendCode(env, email2, { ip: '203.0.113.102', now: () => t0, mailbox })).status, 200);
  const code2 = mailbox.last().code;
  const wrong2 = code2 === '000000' ? '111111' : '000000';
  for (let i = 1; i <= 5; i++) {
    assert.equal((await claim(env, { email: email2, code: wrong2 }, { ip: '203.0.113.102', now: () => t0 + i * 1000 })).status, 400);
  }
  res = await claim(env, { email: email2, code: code2 }, { ip: '203.0.113.102', now: () => t0 + 8000 });
  assert.equal(res.status, 429);
  assert.equal((await claim(env, { email: email2, code: wrong2 }, { ip: '203.0.113.102', now: () => t0 + 9000 })).status, 429);
});

test('credit_ledger records reason for purchase, deduct, generation failure refund, moderation refund, rollback retry, compensation replay, and order-refunded verify', async () => {
  const env = makeEnv();
  const buyerEmail = 'ledger-test@example.com';

  // 1. Purchase 200 credits via Dodo webhook -> ledger records 'purchase' (+200, balance_after=200).
  const checkoutRes = await handleCheckout(
    new Request('https://photoanim.net/api/checkout', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ plan: 'credits_200', email: buyerEmail, token: BROWSER_TOKEN }),
    }),
    env,
    {
      fetch: async () => new Response(JSON.stringify({ session_id: 'cs_led_1', checkout_url: 'https://checkout.dodo.test/cs_led_1' }), { status: 200 }),
    }
  );
  assert.equal(checkoutRes.status, 200);
  const { orderId } = await checkoutRes.json();

  const whRes = await sendSignedWebhook(env, {
    type: 'payment.succeeded',
    data: {
      payment_id: 'pay_led_1',
      total_amount: 499,
      currency: 'USD',
      customer: { email: buyerEmail },
      metadata: { order_id: orderId, plan: 'credits_200' },
    },
  }, { webhookId: 'msg_led_purchase_1' });
  assert.equal(whRes.status, 200);

  const ordRes = await handleOrderStatus(
    new Request(`https://photoanim.net/api/order-status?order=${orderId}&token=${BROWSER_TOKEN}`),
    env
  );
  const { creditCode } = await ordRes.json();
  assert.ok(creditCode);

  const ccRow = await env.DB.prepare('SELECT id, credits_balance FROM credit_codes WHERE code = ?1').bind(creditCode).first();
  assert.equal(ccRow.credits_balance, 200);

  const ledgerOf = async () => (
    await env.DB.prepare('SELECT delta, balance_after, reason, ref_id FROM credit_ledger WHERE credit_code_id = ?1 ORDER BY rowid ASC')
      .bind(ccRow.id).all()
  ).results.map(r => ({ ...r }));

  let entries = await ledgerOf();
  assert.equal(entries.length, 1);
  assert.deepEqual(entries[0], { delta: 200, balance_after: 200, reason: 'purchase', ref_id: orderId });

  // 2. Successful 2-image conversion -> ledger records 'convert_deduct' (-2, balance_after=198).
  const okRes = await handleConvert(
    new Request('https://photoanim.net/api/convert', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-Credit-Code': creditCode },
      body: JSON.stringify({
        images: [
          { mimeType: 'image/png', data: SAMPLE_PNG_B64 },
          { mimeType: 'image/png', data: SAMPLE_PNG_B64 },
        ],
        formats: ['general'],
      }),
    }),
    env,
    { fetch: fakeGeminiFetch(['general']) }
  );
  assert.equal(okRes.status, 200);
  const okBody = await okRes.json();
  assert.equal(okBody.remaining, 198);

  entries = await ledgerOf();
  assert.equal(entries.length, 2);
  assert.deepEqual(entries[1], { delta: -2, balance_after: 198, reason: 'convert_deduct', ref_id: okBody.conversionId });

  // 3. Simulated Gemini generation failure on 3 images -> deduct (-3) + automatic refund (+3, reason='convert_refund_gemini_error') with same ref_id.
  const failRes = await handleConvert(
    new Request('https://photoanim.net/api/convert', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-Credit-Code': creditCode },
      body: JSON.stringify({
        images: [
          { mimeType: 'image/png', data: SAMPLE_PNG_B64 },
          { mimeType: 'image/png', data: SAMPLE_PNG_B64 },
          { mimeType: 'image/png', data: SAMPLE_PNG_B64 },
        ],
        formats: ['general'],
      }),
    }),
    env,
    { fetch: async () => new Response('upstream error', { status: 500 }) }
  );
  assert.equal(failRes.status, 502);
  const failBody = await failRes.json();
  assert.equal(failBody.quotaReturned, true);

  entries = await ledgerOf();
  assert.equal(entries.length, 4);
  assert.equal(entries[2].delta, -3);
  assert.equal(entries[2].balance_after, 195);
  assert.equal(entries[2].reason, 'convert_deduct');
  assert.equal(entries[3].delta, 3);
  assert.equal(entries[3].balance_after, 198);
  assert.equal(entries[3].reason, 'convert_refund_gemini_error');
  assert.equal(entries[3].ref_id, entries[2].ref_id);

  // 4. Transient rollback failure (fails first 2 attempts, succeeds on 3rd) -> inline retry recovers!
  const realBatch = env.DB.batch.bind(env.DB);
  let rollbackAttempts = 0;
  env.DB.batch = async (stmts) => {
    if (stmts.some(s => /^\s*UPDATE credit_codes\s+SET credits_balance = credits_balance \+/.test(s._sql))) {
      rollbackAttempts++;
      if (rollbackAttempts <= 2) throw new Error('transient D1 lock');
    }
    return realBatch(stmts);
  };
  try {
    const retryRes = await handleConvert(
      new Request('https://photoanim.net/api/convert', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'X-Credit-Code': creditCode },
        body: JSON.stringify({
          images: [{ mimeType: 'image/png', data: SAMPLE_PNG_B64 }],
          formats: ['general'],
        }),
      }),
      env,
      { fetch: async () => new Response('upstream error', { status: 500 }) }
    );
    assert.equal(retryRes.status, 502);
    const retryBody = await retryRes.json();
    assert.equal(retryBody.quotaReturned, true);
    assert.equal(rollbackAttempts, 3);
  } finally {
    env.DB.batch = realBatch;
  }
  assert.equal((await env.DB.prepare('SELECT credits_balance FROM credit_codes WHERE id = ?1').bind(ccRow.id).first()).credits_balance, 198);
  assert.equal((await env.DB.prepare("SELECT COUNT(*) AS n FROM pending_quota_rollbacks WHERE status = 'pending'").first()).n, 0);

  // 5. Persistent rollback failure -> queues compensation in pending_quota_rollbacks -> cron replay restores balance once.
  env.DB.batch = async (stmts) => {
    if (stmts.some(s => /^\s*UPDATE credit_codes\s+SET credits_balance = credits_balance \+/.test(s._sql))) {
      throw new Error('persistent D1 outage');
    }
    return realBatch(stmts);
  };
  try {
    const persistRes = await handleConvert(
      new Request('https://photoanim.net/api/convert', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'X-Credit-Code': creditCode },
        body: JSON.stringify({
          images: [
            { mimeType: 'image/png', data: SAMPLE_PNG_B64 },
            { mimeType: 'image/png', data: SAMPLE_PNG_B64 },
          ],
          formats: ['general'],
        }),
      }),
      env,
      { fetch: async () => new Response('upstream error', { status: 500 }) }
    );
    assert.equal(persistRes.status, 502);
    const persistBody = await persistRes.json();
    assert.equal(persistBody.quotaReturned, false);
  } finally {
    env.DB.batch = realBatch;
  }
  // Balance is 196 until compensation runs.
  assert.equal((await env.DB.prepare('SELECT credits_balance FROM credit_codes WHERE id = ?1').bind(ccRow.id).first()).credits_balance, 196);
  assert.equal((await env.DB.prepare("SELECT COUNT(*) AS n FROM pending_quota_rollbacks WHERE status = 'pending'").first()).n, 1);

  // Cron replay resolves compensation and writes 'convert_refund_compensation' ledger entry; second run is a no-op.
  const comp1 = await processPendingQuotaRollbacks(env);
  assert.deepEqual(comp1, { processed: 1, resolved: 1, skipped: 0, failed: 0 });
  assert.equal((await env.DB.prepare('SELECT credits_balance FROM credit_codes WHERE id = ?1').bind(ccRow.id).first()).credits_balance, 198);
  const comp2 = await processPendingQuotaRollbacks(env);
  assert.deepEqual(comp2, { processed: 0, resolved: 0, skipped: 0, failed: 0 });
  assert.equal((await env.DB.prepare('SELECT credits_balance FROM credit_codes WHERE id = ?1').bind(ccRow.id).first()).credits_balance, 198);

  entries = await ledgerOf();
  const compLedger = entries[entries.length - 1];
  assert.equal(compLedger.delta, 2);
  assert.equal(compLedger.balance_after, 198);
  assert.equal(compLedger.reason, 'convert_refund_compensation');

  // 6. Affected-rows verification: if a full payment refund lands mid-flight, rollback sees 0 updated rows
  //    and returns quotaReturned: false (never falsely claiming credits were returned), and does not queue compensation.
  const midFlightRes = await handleConvert(
    new Request('https://photoanim.net/api/convert', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-Credit-Code': creditCode },
      body: JSON.stringify({
        images: [{ mimeType: 'image/png', data: SAMPLE_PNG_B64 }],
        formats: ['general'],
      }),
    }),
    env,
    {
      fetch: async () => {
        const refWh = await sendSignedWebhook(env, {
          type: 'refund.succeeded',
          data: {
            refund_id: 'ref_led_full_1',
            payment_id: 'pay_led_1',
            amount: 499,
            currency: 'USD',
            is_partial: false,
            metadata: { order_id: orderId },
          },
        }, { webhookId: 'msg_led_refund_full_1' });
        assert.equal(refWh.status, 200);
        return new Response('upstream error', { status: 500 });
      },
    }
  );
  assert.equal(midFlightRes.status, 502);
  const midFlightBody = await midFlightRes.json();
  assert.equal(midFlightBody.quotaReturned, false);
  assert.equal((await env.DB.prepare('SELECT credits_balance FROM credit_codes WHERE id = ?1').bind(ccRow.id).first()).credits_balance, 0);
  assert.equal((await env.DB.prepare("SELECT COUNT(*) AS n FROM pending_quota_rollbacks WHERE status = 'pending'").first()).n, 0);

  entries = await ledgerOf();
  const revokeEntry = entries.find(e => e.reason === 'payment_refund_revoke');
  assert.ok(revokeEntry);
  assert.equal(revokeEntry.delta, -197);
  assert.equal(revokeEntry.balance_after, 0);
  assert.equal(revokeEntry.ref_id, 'ref_led_full_1');
  // Ledger deltas reconcile exactly to the current credits_balance.
  const ledgerSum = entries.reduce((sum, e) => sum + e.delta, 0);
  assert.equal(ledgerSum, 0);
});

test('QA #127 regressions: reserve lost-ack recovery, free-tier rollback idempotency, and stale in-flight reconciliation', async () => {
  const env = makeEnv();
  const baseDb = env.DB;
  const hashHex = async (s) => Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s))), b => b.toString(16).padStart(2, '0')).join('');

  // Seed a credit code with balance = 1
  const ccId = 'cc_qa127_1';
  const ccCode = 'PA-QA12-7001-AAAA';
  const nowIso = new Date().toISOString();
  await baseDb.prepare(
    `INSERT INTO credit_codes (id, code, code_hash, email, credits_balance, credits_total_granted, credits_debt, mode, created_at, updated_at)
     VALUES (?1, ?2, ?3, 'qa127@example.com', 1, 1, 0, 'test', ?4, ?4)`
  ).bind(ccId, ccCode, await hashHex(ccCode), nowIso).run();

  // QA #1: reserveQuota commits batch (balance 1 -> 0 + convert_deduct) then ack is lost (throws).
  // handleConvert must catch, verify convert_deduct, and return the credit automatically.
  let droppedReserveAck = false;
  const lostReserveAckEnv = {
    ...env,
    DB: {
      prepare: (sql) => baseDb.prepare(sql),
      batch: async (stmts) => {
        const res = await baseDb.batch(stmts);
        if (!droppedReserveAck && stmts.length >= 2) {
          droppedReserveAck = true;
          throw new Error('D1 ack lost after reserve commit');
        }
        return res;
      },
    },
  };
  const r1 = await handleConvert(
    new Request('https://photoanim.net/api/convert', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-Credit-Code': ccCode },
      body: JSON.stringify({ images: [{ mimeType: 'image/png', data: SAMPLE_PNG_B64 }], formats: ['general'] }),
    }),
    lostReserveAckEnv,
    { fetch: fakeGeminiFetch(['general']) }
  );
  assert.equal(r1.status, 502);
  const b1 = await r1.json();
  assert.equal(b1.quotaReturned, true);
  assert.equal((await baseDb.prepare('SELECT credits_balance FROM credit_codes WHERE id = ?1').bind(ccId).first()).credits_balance, 1);

  // QA #3: Both inline rollback AND enqueuePendingQuotaRollback fail -> stale credit_conversions
  // reconciliation in processPendingQuotaRollbacks still automatically returns the credit!
  let r3BatchCalls = 0;
  const failAllRollbackEnv = {
    ...env,
    DB: {
      prepare: (sql) => {
        const stmt = baseDb.prepare(sql);
        if (sql.includes('INSERT INTO pending_quota_rollbacks')) {
          return {
            bind: () => ({
              run: async () => { throw new Error('D1 enqueue down'); },
            }),
          };
        }
        return stmt;
      },
      batch: async (stmts) => {
        r3BatchCalls++;
        // Call 1 is reserveQuota; calls 2+ are rollbackQuota retries.
        if (r3BatchCalls >= 2) {
          throw new Error('D1 rollback down');
        }
        return baseDb.batch(stmts);
      },
    },
  };
  const r3 = await handleConvert(
    new Request('https://photoanim.net/api/convert', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-Credit-Code': ccCode },
      body: JSON.stringify({ images: [{ mimeType: 'image/png', data: SAMPLE_PNG_B64 }], formats: ['general'] }),
    }),
    failAllRollbackEnv,
    { fetch: async () => new Response('gemini down', { status: 500 }) }
  );
  assert.equal(r3.status, 502);
  const b3 = await r3.json();
  assert.equal(b3.quotaReturned, false);
  assert.equal((await baseDb.prepare('SELECT credits_balance FROM credit_codes WHERE id = ?1').bind(ccId).first()).credits_balance, 0);
  assert.equal((await baseDb.prepare("SELECT COUNT(*) AS n FROM pending_quota_rollbacks WHERE status = 'pending'").first()).n, 0);
  assert.equal((await baseDb.prepare("SELECT COUNT(*) AS n FROM credit_conversions WHERE status = 'in_flight'").first()).n, 1);

  // Cron reconciliation after stale window automatically returns the credit.
  const recon = await processPendingQuotaRollbacks(env, Date.now() + 10 * 60 * 1000);
  assert.equal(recon.resolved, 1);
  assert.equal((await baseDb.prepare('SELECT credits_balance FROM credit_codes WHERE id = ?1').bind(ccId).first()).credits_balance, 1);
  assert.equal((await baseDb.prepare("SELECT COUNT(*) AS n FROM credit_conversions WHERE status = 'in_flight'").first()).n, 0);

  // QA #2: Free-tier rollback lost ack on first attempt -> retry must NOT double-decrement quota_usage!
  const freeEmail = 'freerollback@gmail.com';
  const bucket = new Date().toISOString().slice(0, 10);
  const emailKey = `email:${freeEmail}`;
  const ipKey = 'ip:203.0.113.55';
  const freeToken = 'tok_qa127_free_1';
  await baseDb.prepare(
    `INSERT INTO free_passes (token_hash, email, created_at, verified_at)
     VALUES (?1, ?2, ?3, ?3)`
  ).bind(await hashHex(freeToken), freeEmail, nowIso).run();
  await baseDb.prepare(
    `INSERT INTO quota_usage (subject_key, bucket, used_count, updated_at) VALUES (?1, ?2, 2, ?3), (?4, ?2, 2, ?3)`
  ).bind(emailKey, bucket, nowIso, ipKey).run();

  let droppedFreeRollbackAck = false;
  const lostFreeRollbackAckEnv = {
    ...env,
    DB: {
      prepare: (sql) => baseDb.prepare(sql),
      batch: async (stmts) => {
        const res = await baseDb.batch(stmts);
        if (!droppedFreeRollbackAck) {
          droppedFreeRollbackAck = true;
          throw new Error('D1 ack lost after free rollback commit');
        }
        return res;
      },
    },
  };
  const r2 = await handleConvert(
    new Request('https://photoanim.net/api/convert', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Free-Token': freeToken,
        'CF-Connecting-IP': '203.0.113.55',
      },
      body: JSON.stringify({ images: [{ mimeType: 'image/png', data: SAMPLE_PNG_B64 }], formats: ['general'] }),
    }),
    lostFreeRollbackAckEnv,
    { fetch: async () => new Response('gemini down', { status: 500 }) }
  );
  assert.equal(r2.status, 502);
  const b2 = await r2.json();
  assert.equal(b2.quotaReturned, true);
  assert.equal(droppedFreeRollbackAck, true);
  // Used counts must be restored to [2, 2], NOT double-decremented to [1, 1]!
  const emailAfter = await baseDb.prepare('SELECT used_count FROM quota_usage WHERE subject_key = ?1 AND bucket = ?2').bind(emailKey, bucket).first();
  const ipAfter = await baseDb.prepare('SELECT used_count FROM quota_usage WHERE subject_key = ?1 AND bucket = ?2').bind(ipKey, bucket).first();
  assert.equal(emailAfter.used_count, 2);
  assert.equal(ipAfter.used_count, 2);
});

test('refund revocation is idempotent across replays, missing ids, and already-refunded orders', async () => {
  const env = makeEnv();
  const t0 = Date.parse('2026-12-18T12:00:00Z');
  const co = await (await handleCheckout(
    new Request('https://photoanim.net/api/checkout', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ plan: 'credits_200', email: 'double-refund@example.com', token: BROWSER_TOKEN }),
    }),
    env,
    {
      fetch: async () => new Response(JSON.stringify({
        session_id: 'cks_dbl_1',
        checkout_url: 'https://test.checkout.dodopayments.com/session/cks_dbl_1',
      }), { status: 200 }),
      now: () => t0,
    }
  )).json();
  await sendSignedWebhook(env, {
    type: 'payment.succeeded',
    timestamp: new Date(t0).toISOString(),
    data: {
      payment_id: 'pay_dbl_1',
      total_amount: 499,
      currency: 'USD',
      customer: { email: 'double-refund@example.com' },
      product_cart: [{ product_id: 'pdt_test_credits_200', quantity: 1 }],
      metadata: { order_id: co.orderId },
    },
  }, { webhookId: 'msg_dbl_pay', nowMs: t0 });

  const spend = await handleConvert(
    new Request('https://photoanim.net/api/convert', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-Credit-Code': (await (await handleOrderStatus(
        new Request(`https://photoanim.net/api/order-status?order=${co.orderId}&token=${BROWSER_TOKEN}`), env
      )).json()).creditCode },
      body: JSON.stringify({ images: [{ mimeType: 'image/png', data: SAMPLE_PNG_B64 }], formats: ['general'] }),
    }),
    env,
    { fetch: fakeGeminiFetch(['general']), now: () => t0 }
  );
  assert.equal(spend.status, 200);

  const full = await (await sendSignedWebhook(env, {
    type: 'refund.succeeded',
    timestamp: new Date(t0 + 1000).toISOString(),
    data: {
      refund_id: 'ref_dbl_full',
      payment_id: 'pay_dbl_1',
      amount: 499,
      currency: 'USD',
      is_partial: false,
      metadata: { order_id: co.orderId },
    },
  }, { webhookId: 'msg_dbl_ref_1', nowMs: t0 + 1000 })).json();
  assert.equal(full.refunded, true);
  assert.equal(full.duplicate, false);

  const replay = await (await sendSignedWebhook(env, {
    type: 'refund.succeeded',
    timestamp: new Date(t0 + 2000).toISOString(),
    data: {
      refund_id: 'ref_dbl_full',
      payment_id: 'pay_dbl_1',
      amount: 499,
      currency: 'USD',
      is_partial: false,
      metadata: { order_id: co.orderId },
    },
  }, { webhookId: 'msg_dbl_ref_1b', nowMs: t0 + 2000 })).json();
  assert.equal(replay.duplicate, true);
  assert.equal(replay.refunded, true);

  const otherId = await (await sendSignedWebhook(env, {
    type: 'refund.succeeded',
    timestamp: new Date(t0 + 3000).toISOString(),
    data: {
      refund_id: 'ref_dbl_full_other_event',
      payment_id: 'pay_dbl_1',
      amount: 499,
      currency: 'USD',
      is_partial: false,
      metadata: { order_id: co.orderId },
    },
  }, { webhookId: 'msg_dbl_ref_2', nowMs: t0 + 3000 })).json();
  assert.equal(otherId.duplicate, true);
  assert.equal(otherId.refunded, true);
  assert.equal(otherId.ignored, 'order_already_refunded');

  const cc = await env.DB.prepare(
    'SELECT id, credits_balance FROM credit_codes WHERE email = ?1'
  ).bind('double-refund@example.com').first();
  assert.equal(cc.credits_balance, 0);
  const revokes = await env.DB.prepare(
    `SELECT delta, balance_after, ref_id FROM credit_ledger
     WHERE credit_code_id = ?1 AND reason = 'payment_refund_revoke'`
  ).bind(cc.id).all();
  assert.equal(revokes.results.length, 1);
  assert.equal(revokes.results[0].ref_id, 'ref_dbl_full');
  assert.equal(revokes.results[0].balance_after, 0);
  const ledger = await env.DB.prepare(
    'SELECT delta FROM credit_ledger WHERE credit_code_id = ?1'
  ).bind(cc.id).all();
  const sum = ledger.results.reduce((n, row) => n + row.delta, 0);
  assert.equal(sum, cc.credits_balance);

  // A second pack: two deliveries with no refund_id and different webhook ids revoke once.
  const co2 = await (await handleCheckout(
    new Request('https://photoanim.net/api/checkout', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ plan: 'credits_200', email: 'anon-refund@example.com', token: BROWSER_TOKEN }),
    }),
    env,
    {
      fetch: async () => new Response(JSON.stringify({
        session_id: 'cks_anon_1',
        checkout_url: 'https://test.checkout.dodopayments.com/session/cks_anon_1',
      }), { status: 200 }),
      now: () => t0,
    }
  )).json();
  await sendSignedWebhook(env, {
    type: 'payment.succeeded',
    timestamp: new Date(t0).toISOString(),
    data: {
      payment_id: 'pay_anon_1',
      total_amount: 499,
      currency: 'USD',
      customer: { email: 'anon-refund@example.com' },
      product_cart: [{ product_id: 'pdt_test_credits_200', quantity: 1 }],
      metadata: { order_id: co2.orderId },
    },
  }, { webhookId: 'msg_anon_pay', nowMs: t0 });
  const anonPayload = {
    type: 'refund.succeeded',
    timestamp: new Date(t0 + 4000).toISOString(),
    data: {
      payment_id: 'pay_anon_1',
      amount: 499,
      currency: 'USD',
      is_partial: false,
      metadata: { order_id: co2.orderId },
    },
  };
  const anon1 = await (await sendSignedWebhook(env, anonPayload, { webhookId: 'msg_anon_ref_a', nowMs: t0 + 4000 })).json();
  assert.equal(anon1.refunded, true);
  assert.equal(anon1.duplicate, false);
  const anon2 = await (await sendSignedWebhook(env, anonPayload, { webhookId: 'msg_anon_ref_b', nowMs: t0 + 5000 })).json();
  assert.equal(anon2.duplicate, true);
  assert.equal(anon2.refunded, true);
  const cc2 = await env.DB.prepare(
    'SELECT id, credits_balance FROM credit_codes WHERE email = ?1'
  ).bind('anon-refund@example.com').first();
  assert.equal(cc2.credits_balance, 0);
  const anonRevokes = await env.DB.prepare(
    `SELECT COUNT(*) AS n FROM credit_ledger
     WHERE credit_code_id = ?1 AND reason = 'payment_refund_revoke'`
  ).bind(cc2.id).first();
  assert.equal(anonRevokes.n, 1);
  const anonReceipts = await env.DB.prepare(
    'SELECT COUNT(*) AS n FROM processed_refunds WHERE payment_id = ?1'
  ).bind('pay_anon_1').first();
  assert.equal(anonReceipts.n, 1);
});

test('frozen-clock rollback and partial reserve lost-ack do not double-decrement quota', async () => {
  const env = makeEnv();
  const baseDb = env.DB;
  const frozenMs = Date.parse('2026-12-18T00:00:00.000Z');
  const frozenIso = new Date(frozenMs).toISOString();
  const bucket = frozenIso.slice(0, 10);
  const hashHex = async (s) => Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s))), b => b.toString(16).padStart(2, '0')).join('');
  const freeEmail = 'frozen.rollback@gmail.com';
  const freeToken = 'tok_frozen_rollback_0123456789abcdef';
  const ip = '203.0.113.77';
  const emailKey = 'free:' + await hashHex(freeEmail);
  const ipKey = 'free_ip:' + await hashHex(ip);
  await baseDb.prepare(
    `INSERT INTO free_passes (token_hash, email, created_at, verified_at) VALUES (?1, ?2, ?3, ?3)`
  ).bind(await hashHex(freeToken), freeEmail, frozenIso).run();
  await baseDb.prepare(
    `INSERT INTO quota_usage (subject_key, bucket, used_count, updated_at) VALUES (?1, ?2, 2, ?3), (?4, ?2, 2, ?3)`
  ).bind(emailKey, bucket, frozenIso, ipKey).run();

  const RealDate = Date;
  class FrozenDate extends RealDate {
    constructor(...args) {
      if (args.length === 0) super(frozenMs);
      else super(...args);
    }
    static now() { return frozenMs; }
    static parse(v) { return RealDate.parse(v); }
    static UTC(...args) { return RealDate.UTC(...args); }
  }
  globalThis.Date = FrozenDate;
  const realBatch = baseDb.batch.bind(baseDb);
  baseDb.batch = async (stmts) => {
    const res = await realBatch(stmts);
    if (stmts.some(s => String(s._sql).includes("status = 'rolled_back'"))) {
      throw new Error('lost ack after rollback commit');
    }
    return res;
  };
  try {
    const res = await handleConvert(
      new Request('https://photoanim.net/api/convert', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Client-Token': freeToken,
          'CF-Connecting-IP': ip,
        },
        body: JSON.stringify({ images: [{ mimeType: 'image/png', data: SAMPLE_PNG_B64 }], formats: ['general'] }),
      }),
      env,
      { fetch: async () => new Response('gemini down', { status: 500 }), now: () => frozenMs }
    );
    assert.equal(res.status, 502);
    const body = await res.json();
    assert.equal(body.quotaReturned, false);
    const emailUsed = await baseDb.prepare(
      'SELECT used_count FROM quota_usage WHERE subject_key = ?1 AND bucket = ?2'
    ).bind(emailKey, bucket).first();
    const ipUsed = await baseDb.prepare(
      'SELECT used_count FROM quota_usage WHERE subject_key = ?1 AND bucket = ?2'
    ).bind(ipKey, bucket).first();
    assert.equal(emailUsed.used_count, 2);
    assert.equal(ipUsed.used_count, 2);
  } finally {
    baseDb.batch = realBatch;
    globalThis.Date = RealDate;
  }

  const cron1 = await processPendingQuotaRollbacks(env, frozenMs);
  assert.ok(cron1.resolved >= 1);
  const afterCron = await baseDb.prepare(
    'SELECT used_count FROM quota_usage WHERE subject_key = ?1 AND bucket = ?2'
  ).bind(emailKey, bucket).first();
  const afterCronIp = await baseDb.prepare(
    'SELECT used_count FROM quota_usage WHERE subject_key = ?1 AND bucket = ?2'
  ).bind(ipKey, bucket).first();
  assert.equal(afterCron.used_count, 2);
  assert.equal(afterCronIp.used_count, 2);
  const cron2 = await processPendingQuotaRollbacks(env, frozenMs);
  assert.equal(cron2.resolved, 0);
  assert.equal((await baseDb.prepare(
    'SELECT used_count FROM quota_usage WHERE subject_key = ?1 AND bucket = ?2'
  ).bind(emailKey, bucket).first()).used_count, 2);

  // IP cap rejects the second key inside the same batch. A lost ack must not queue another decrement.
  const email2 = 'partial.reserve@gmail.com';
  const token2 = 'tok_partial_reserve_0123456789abcdef';
  const ip2 = '203.0.113.88';
  const emailKey2 = 'free:' + await hashHex(email2);
  const ipKey2 = 'free_ip:' + await hashHex(ip2);
  const day = new Date().toISOString().slice(0, 10);
  await baseDb.prepare(
    `INSERT INTO free_passes (token_hash, email, created_at, verified_at) VALUES (?1, ?2, ?3, ?3)`
  ).bind(await hashHex(token2), email2, new Date().toISOString()).run();
  await baseDb.prepare(
    `INSERT INTO quota_usage (subject_key, bucket, used_count, updated_at) VALUES (?1, ?2, 2, ?3), (?4, ?2, 5, ?3)`
  ).bind(emailKey2, day, new Date().toISOString(), ipKey2).run();
  let droppedReserveAck = false;
  baseDb.batch = async (stmts) => {
    const res = await realBatch(stmts);
    if (!droppedReserveAck && stmts.some(s => String(s._sql).includes("status = 'reserving'"))) {
      droppedReserveAck = true;
      throw new Error('lost ack after partial-reserve batch');
    }
    return res;
  };
  try {
    const rejected = await handleConvert(
      new Request('https://photoanim.net/api/convert', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Client-Token': token2,
          'CF-Connecting-IP': ip2,
        },
        body: JSON.stringify({ images: [{ mimeType: 'image/png', data: SAMPLE_PNG_B64 }], formats: ['general'] }),
      }),
      env,
      { fetch: fakeGeminiFetch(['general']) }
    );
    assert.equal(rejected.status, 502);
    assert.equal(droppedReserveAck, true);
  } finally {
    baseDb.batch = realBatch;
  }
  assert.equal((await baseDb.prepare(
    'SELECT used_count FROM quota_usage WHERE subject_key = ?1 AND bucket = ?2'
  ).bind(emailKey2, day).first()).used_count, 2);
  assert.equal((await baseDb.prepare(
    'SELECT used_count FROM quota_usage WHERE subject_key = ?1 AND bucket = ?2'
  ).bind(ipKey2, day).first()).used_count, 5);
  const replay = await processPendingQuotaRollbacks(env);
  assert.equal(replay.resolved, 0);
  assert.equal((await baseDb.prepare(
    'SELECT used_count FROM quota_usage WHERE subject_key = ?1 AND bucket = ?2'
  ).bind(emailKey2, day).first()).used_count, 2);
});

test('stale reconciliation does not deliver a refunded conversion or refund a saved one', async () => {
  const env = makeEnv();
  const t0 = Date.parse('2026-12-18T15:00:00.000Z');
  const co = await (await handleCheckout(
    new Request('https://photoanim.net/api/checkout', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ plan: 'credits_200', email: 'stale-conv@example.com', token: BROWSER_TOKEN }),
    }),
    env,
    {
      fetch: async () => new Response(JSON.stringify({
        session_id: 'cks_stale_1',
        checkout_url: 'https://test.checkout.dodopayments.com/session/cks_stale_1',
      }), { status: 200 }),
      now: () => t0,
    }
  )).json();
  await sendSignedWebhook(env, {
    type: 'payment.succeeded',
    timestamp: new Date(t0).toISOString(),
    data: {
      payment_id: 'pay_stale_1',
      total_amount: 499,
      currency: 'USD',
      customer: { email: 'stale-conv@example.com' },
      product_cart: [{ product_id: 'pdt_test_credits_200', quantity: 1 }],
      metadata: { order_id: co.orderId },
    },
  }, { webhookId: 'msg_stale_pay', nowMs: t0 });
  const paid = await (await handleOrderStatus(
    new Request(`https://photoanim.net/api/order-status?order=${co.orderId}&token=${BROWSER_TOKEN}`), env
  )).json();
  const code = paid.creditCode;

  const raced = await handleConvert(
    new Request('https://photoanim.net/api/convert', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-Credit-Code': code },
      body: JSON.stringify({ images: [{ mimeType: 'image/png', data: SAMPLE_PNG_B64 }], formats: ['general'] }),
    }),
    env,
    {
      fetch: async (url, init) => {
        await processPendingQuotaRollbacks(env, Date.now() + 10 * 60 * 1000);
        return fakeGeminiFetch(['general'])(url, init);
      },
      now: () => t0,
    }
  );
  assert.equal(raced.status, 409);
  const racedBody = await raced.json();
  assert.equal(racedBody.code, 'CONVERSION_REFUNDED');
  assert.equal(racedBody.results, undefined);
  const cc = await env.DB.prepare('SELECT id, credits_balance FROM credit_codes WHERE code = ?1').bind(code).first();
  assert.equal(cc.credits_balance, 200);

  const delivered = await handleConvert(
    new Request('https://photoanim.net/api/convert', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-Credit-Code': code },
      body: JSON.stringify({ images: [{ mimeType: 'image/png', data: SAMPLE_PNG_B64 }], formats: ['general'] }),
    }),
    env,
    { fetch: fakeGeminiFetch(['general']), now: () => t0 }
  );
  assert.equal(delivered.status, 200);
  const deliveredBody = await delivered.json();
  assert.equal(deliveredBody.historySaved, true);
  await env.DB.prepare(
    `UPDATE credit_conversions SET status = 'in_flight', updated_at = ?1 WHERE conversion_id = ?2`
  ).bind(new Date(t0).toISOString(), deliveredBody.conversionId).run();
  const before = (await env.DB.prepare('SELECT credits_balance FROM credit_codes WHERE id = ?1').bind(cc.id).first()).credits_balance;
  const recon = await processPendingQuotaRollbacks(env, t0 + 10 * 60 * 1000);
  assert.ok(recon.resolved >= 1);
  assert.equal((await env.DB.prepare('SELECT credits_balance FROM credit_codes WHERE id = ?1').bind(cc.id).first()).credits_balance, before);
  assert.equal((await env.DB.prepare(
    'SELECT status FROM credit_conversions WHERE conversion_id = ?1'
  ).bind(deliveredBody.conversionId).first()).status, 'completed');
  const refunds = await env.DB.prepare(
    `SELECT COUNT(*) AS n FROM credit_ledger
     WHERE credit_code_id = ?1 AND ref_id = ?2 AND reason LIKE 'convert_refund%'`
  ).bind(cc.id, deliveredBody.conversionId).first();
  assert.equal(refunds.n, 0);
});

test('guest trial quota reservation and marker commit atomically and roll back on failure or lost-ack', async () => {
  const env = makeEnv();
  const baseDb = env.DB;
  const realBatch = baseDb.batch.bind(baseDb);
  const hashHex = async (s) => Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s))), b => b.toString(16).padStart(2, '0')).join('');
  const guestKeyFor = async (ip) => 'guest:' + await hashHex(ip);
  const usedCount = async (ip) => {
    const row = await baseDb.prepare(
      'SELECT used_count FROM quota_usage WHERE subject_key = ?1 AND bucket = ?2'
    ).bind(await guestKeyFor(ip), 'lifetime').first();
    return row ? row.used_count : 0;
  };
  const markersFor = async (ip) => {
    const rows = await baseDb.prepare(
      'SELECT conversion_id, status, count FROM quota_reservations WHERE subject_key = ?1'
    ).bind(await guestKeyFor(ip)).all();
    return rows.results || [];
  };
  const convertGuest = (ip, fetchFn, dbEnv = env) => handleConvert(
    new Request('https://photoanim.net/api/convert', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'CF-Connecting-IP': ip },
      body: JSON.stringify({ images: [{ mimeType: 'image/png', data: SAMPLE_PNG_B64 }] }),
    }),
    dbEnv,
    { fetch: fetchFn }
  );
  const isGuestReserveBatch = (stmts) => stmts.some((s) => {
    const sql = String(s._sql);
    return sql.includes('quota_reservations') && sql.includes("'reserving'");
  });

  // Successful guest conversion: quota increment and reservation marker land in one batch.
  const successIp = '203.0.113.201';
  let successReserveSql = [];
  baseDb.batch = async (stmts) => {
    if (isGuestReserveBatch(stmts)) successReserveSql = stmts.map((s) => String(s._sql));
    return realBatch(stmts);
  };
  try {
    const ok = await convertGuest(successIp, fakeGeminiFetch(['general']));
    assert.equal(ok.status, 200);
    assert.equal((await ok.json()).tier, 'guest');
  } finally {
    baseDb.batch = realBatch;
  }
  assert.ok(successReserveSql.some((sql) => sql.includes('INSERT INTO quota_reservations')));
  assert.ok(successReserveSql.some((sql) => sql.includes('UPDATE quota_usage') && sql.includes('used_count +')));
  assert.equal(await usedCount(successIp), 1);
  const successMarkers = await markersFor(successIp);
  assert.equal(successMarkers.length, 1);
  assert.equal(successMarkers[0].status, 'reserved');
  assert.equal(successMarkers[0].count, 1);
  const blocked = await convertGuest(successIp, fakeGeminiFetch(['general']));
  assert.equal(blocked.status, 402);
  assert.equal((await blocked.json()).code, 'GUEST_QUOTA_EXCEEDED');
  assert.equal(await usedCount(successIp), 1);

  // Pre-commit reserve failure: the batch never lands, so the guest trial is untouched.
  const failIp = '203.0.113.202';
  let blockedReserve = false;
  baseDb.batch = async (stmts) => {
    if (!blockedReserve && isGuestReserveBatch(stmts)) {
      blockedReserve = true;
      throw new Error('D1 reserve batch failed before commit');
    }
    return realBatch(stmts);
  };
  try {
    const failed = await convertGuest(failIp, fakeGeminiFetch(['general']));
    assert.equal(failed.status, 502);
    assert.equal(blockedReserve, true);
  } finally {
    baseDb.batch = realBatch;
  }
  assert.equal(await usedCount(failIp), 0);
  assert.equal((await markersFor(failIp)).length, 0);
  const failRetry = await convertGuest(failIp, fakeGeminiFetch(['general']));
  assert.equal(failRetry.status, 200);
  assert.equal(await usedCount(failIp), 1);

  // Generation failure after a committed reserve: rollback restores the one-time trial once.
  const genFailIp = '203.0.113.203';
  const genFail = await convertGuest(genFailIp, async () => new Response('gemini down', { status: 500 }));
  assert.equal(genFail.status, 502);
  assert.equal((await genFail.json()).quotaReturned, true);
  assert.equal(await usedCount(genFailIp), 0);
  const genFailMarkers = await markersFor(genFailIp);
  assert.equal(genFailMarkers.length, 1);
  assert.equal(genFailMarkers[0].status, 'rolled_back');
  const genFailRetry = await convertGuest(genFailIp, fakeGeminiFetch(['general']));
  assert.equal(genFailRetry.status, 200);
  assert.equal(await usedCount(genFailIp), 1);

  // Lost ack after the reserve batch commits: give-back restores the trial and does not double-decrement.
  const lostReserveIp = '203.0.113.204';
  let droppedReserveAck = false;
  baseDb.batch = async (stmts) => {
    const res = await realBatch(stmts);
    if (!droppedReserveAck && isGuestReserveBatch(stmts)) {
      droppedReserveAck = true;
      throw new Error('D1 ack lost after guest reserve commit');
    }
    return res;
  };
  try {
    const lost = await convertGuest(lostReserveIp, fakeGeminiFetch(['general']));
    assert.equal(lost.status, 502);
    assert.equal((await lost.json()).quotaReturned, true);
    assert.equal(droppedReserveAck, true);
  } finally {
    baseDb.batch = realBatch;
  }
  assert.equal(await usedCount(lostReserveIp), 0);
  const lostReserveMarkers = await markersFor(lostReserveIp);
  assert.equal(lostReserveMarkers.length, 1);
  assert.equal(lostReserveMarkers[0].status, 'rolled_back');
  const lostReserveRetry = await convertGuest(lostReserveIp, fakeGeminiFetch(['general']));
  assert.equal(lostReserveRetry.status, 200);
  assert.equal(await usedCount(lostReserveIp), 1);
  const lostReserveBlocked = await convertGuest(lostReserveIp, fakeGeminiFetch(['general']));
  assert.equal(lostReserveBlocked.status, 402);
  assert.equal(await usedCount(lostReserveIp), 1);

  // Lost ack after rollback commit: retrying the give-back must not decrement quota a second time.
  const lostRollbackIp = '203.0.113.205';
  let droppedRollbackAck = false;
  baseDb.batch = async (stmts) => {
    const res = await realBatch(stmts);
    if (!droppedRollbackAck && stmts.some((s) => String(s._sql).includes("status = 'rolled_back'"))) {
      droppedRollbackAck = true;
      throw new Error('D1 ack lost after guest rollback commit');
    }
    return res;
  };
  try {
    const lostRollback = await convertGuest(lostRollbackIp, async () => new Response('gemini down', { status: 500 }));
    assert.equal(lostRollback.status, 502);
    assert.equal(droppedRollbackAck, true);
  } finally {
    baseDb.batch = realBatch;
  }
  assert.equal(await usedCount(lostRollbackIp), 0);
  const lostRollbackMarkers = await markersFor(lostRollbackIp);
  assert.equal(lostRollbackMarkers.length, 1);
  assert.equal(lostRollbackMarkers[0].status, 'rolled_back');
  const cron = await processPendingQuotaRollbacks(env);
  assert.equal(cron.resolved, 0);
  assert.equal(await usedCount(lostRollbackIp), 0);
  const lostRollbackRetry = await convertGuest(lostRollbackIp, fakeGeminiFetch(['general']));
  assert.equal(lostRollbackRetry.status, 200);
  assert.equal(await usedCount(lostRollbackIp), 1);
});

test('guest global daily cap: 200th allowed, 201st 429 without calling Gemini; rollback frees a slot; free and paid ignore the cap; UTC day resets', async () => {
  const env = makeEnv();
  const day1 = Date.parse('2026-12-27T15:00:00Z');
  const day1Late = Date.parse('2026-12-27T23:59:59Z');
  const day2 = Date.parse('2026-12-28T00:00:00Z');
  const day1Bucket = '2026-12-27';
  const day2Bucket = '2026-12-28';
  const hashHex = async (s) => Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s))), b => b.toString(16).padStart(2, '0')).join('');
  const guestIp = (n) => `198.51.100.${n}`;
  const globalUsed = async (bucket) => {
    const row = await env.DB.prepare(
      'SELECT used_count FROM quota_usage WHERE subject_key = ?1 AND bucket = ?2'
    ).bind('guest_global', bucket).first();
    return row ? row.used_count : 0;
  };
  const convertGuest = (ip, { now = day1, fetch } = {}) => handleConvert(
    new Request('https://photoanim.net/api/convert', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'CF-Connecting-IP': ip },
      body: JSON.stringify({ images: [{ mimeType: 'image/png', data: SAMPLE_PNG_B64 }] }),
    }),
    env,
    { fetch: fetch || fakeGeminiFetch(['general']), now: () => now }
  );
  const seedGlobal = (bucket, used) => env.DB.prepare(
    `INSERT INTO quota_usage (subject_key, bucket, used_count, updated_at)
     VALUES ('guest_global', ?1, ?2, ?3)
     ON CONFLICT(subject_key, bucket) DO UPDATE SET used_count = excluded.used_count, updated_at = excluded.updated_at`
  ).bind(bucket, used, new Date(day1).toISOString()).run();

  // Seed 199 so the next successful guest reservation is the 200th.
  await seedGlobal(day1Bucket, 199);
  const twoHundredth = await convertGuest(guestIp(1), { now: day1 });
  assert.equal(twoHundredth.status, 200);
  assert.equal((await twoHundredth.json()).tier, 'guest');
  assert.equal(await globalUsed(day1Bucket), 200);

  let geminiCalls = 0;
  const blockedFetch = async (url, init) => {
    geminiCalls++;
    return fakeGeminiFetch(['general'])(url, init);
  };
  const twoHundredFirst = await convertGuest(guestIp(2), { now: day1Late, fetch: blockedFetch });
  assert.equal(twoHundredFirst.status, 429);
  const blockedBody = await twoHundredFirst.json();
  assert.equal(blockedBody.code, 'GUEST_GLOBAL_DAILY_LIMIT');
  assert.equal(geminiCalls, 0);
  assert.equal(await globalUsed(day1Bucket), 200);

  // A failed 200th conversion gives the global slot back.
  await seedGlobal(day1Bucket, 199);
  const failed = await convertGuest(guestIp(3), {
    now: day1,
    fetch: async () => new Response('gemini down', { status: 500 }),
  });
  assert.equal(failed.status, 502);
  assert.equal((await failed.json()).quotaReturned, true);
  assert.equal(await globalUsed(day1Bucket), 199);
  const afterRollback = await convertGuest(guestIp(4), { now: day1 });
  assert.equal(afterRollback.status, 200);
  assert.equal(await globalUsed(day1Bucket), 200);

  // Concurrent guests at 199 cannot reserve past 200.
  await seedGlobal(day1Bucket, 199);
  const raced = await Promise.all([
    convertGuest(guestIp(5), { now: day1 }),
    convertGuest(guestIp(6), { now: day1 }),
  ]);
  const raceStatuses = raced.map((r) => r.status).sort();
  assert.deepEqual(raceStatuses, [200, 429]);
  assert.equal(await globalUsed(day1Bucket), 200);

  // Free pass and paid tiers keep converting after the guest cap is full.
  await seedGlobal(day1Bucket, 200);
  const fp = await (await claimFreePass(env, 'guestcap-free@gmail.com', { ip: '203.0.113.80', now: () => day1 })).json();
  const freeRes = await handleConvert(
    new Request('https://photoanim.net/api/convert', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-Client-Token': fp.token, 'CF-Connecting-IP': '203.0.113.80' },
      body: JSON.stringify({ images: [{ mimeType: 'image/png', data: SAMPLE_PNG_B64 }] }),
    }),
    env,
    { fetch: fakeGeminiFetch(['general']), now: () => day1 }
  );
  assert.equal(freeRes.status, 200);
  assert.equal((await freeRes.json()).tier, 'free');
  assert.equal(await globalUsed(day1Bucket), 200);

  const creditsCode = 'PA-GCAP-CRED-AAAA';
  await env.DB.prepare(
    `INSERT INTO credit_codes (id, code, code_hash, email, credits_balance, credits_total_granted, credits_debt, mode, created_at, updated_at)
     VALUES ('cc_guestcap_credits', ?1, ?2, 'guestcap-credits@example.com', 200, 200, 0, 'test', ?3, ?3)`
  ).bind(creditsCode, await hashHex(creditsCode), new Date(day1).toISOString()).run();
  const creditsRes = await handleConvert(
    new Request('https://photoanim.net/api/convert', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-Credit-Code': creditsCode },
      body: JSON.stringify({ images: [{ mimeType: 'image/png', data: SAMPLE_PNG_B64 }] }),
    }),
    env,
    { fetch: fakeGeminiFetch(['midjourney', 'flux', 'nano_banana', 'general']), now: () => day1 }
  );
  assert.equal(creditsRes.status, 200);
  assert.equal((await creditsRes.json()).tier, 'credits');
  assert.equal(await globalUsed(day1Bucket), 200);

  const proCode = 'PA-GCAP-PRO0-AAAA';
  await env.DB.prepare(
    `INSERT INTO credit_codes (
       id, code, code_hash, email, credits_balance, credits_total_granted, credits_debt, mode,
       subscription_id, subscription_status, subscription_expires_at, created_at, updated_at
     ) VALUES (
       'cc_guestcap_pro', ?1, ?2, 'guestcap-pro@example.com', 0, 0, 0, 'test',
       'sub_guestcap', 'active', ?3, ?4, ?4
     )`
  ).bind(proCode, await hashHex(proCode), new Date(day1 + 30 * 24 * 3600 * 1000).toISOString(), new Date(day1).toISOString()).run();
  const proRes = await handleConvert(
    new Request('https://photoanim.net/api/convert', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-Credit-Code': proCode },
      body: JSON.stringify({ images: [{ mimeType: 'image/png', data: SAMPLE_PNG_B64 }] }),
    }),
    env,
    { fetch: fakeGeminiFetch(['midjourney', 'flux', 'nano_banana', 'general']), now: () => day1 }
  );
  assert.equal(proRes.status, 200);
  assert.equal((await proRes.json()).tier, 'pro_monthly');
  assert.equal(await globalUsed(day1Bucket), 200);

  // Next UTC day starts a new guest bucket.
  const nextDay = await convertGuest(guestIp(7), { now: day2 });
  assert.equal(nextDay.status, 200);
  assert.equal(await globalUsed(day1Bucket), 200);
  assert.equal(await globalUsed(day2Bucket), 1);

  // Missing D1 stays fail-closed and does not call Gemini.
  let missingDbGemini = 0;
  const missingDb = await handleConvert(
    new Request('https://photoanim.net/api/convert', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'CF-Connecting-IP': guestIp(8) },
      body: JSON.stringify({ images: [{ mimeType: 'image/png', data: SAMPLE_PNG_B64 }] }),
    }),
    { ...env, DB: null },
    { fetch: async () => { missingDbGemini++; return fakeGeminiFetch(['general'])(); }, now: () => day2 }
  );
  assert.equal(missingDb.status, 503);
  assert.equal(missingDbGemini, 0);
});
