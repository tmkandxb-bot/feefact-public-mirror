// Signed-webhook idempotency for order alerts. Payment SQL, prices, and product ids are untouched.
import test from 'node:test';
import assert from 'node:assert/strict';
import { d1 } from './d1-shim.js';
import { waffoEnv, signWaffoWebhook, assertSignedWaffoRequest, STORE_ID } from './waffo-fake.js';
import { handleCheckout, handleWaffoWebhook, handleDodoWebhook } from '../src/index.js';
import { signDodoWebhook } from '../src/dodo.js';

const TOKEN = 'tok_0123456789abcdef0123456789abcdef';
const T0 = Date.parse('2026-12-12T12:00:00Z');
const DODO_SECRET = 'whsec_' + Buffer.from('test-dodo-webhook-secret-key-32b').toString('base64');

function envWithAlerts(overrides = {}) {
  return {
    DB: d1(),
    ...waffoEnv(),
    PAYMENT_PROVIDER: 'waffo',
    DODO_ENVIRONMENT: 'test',
    SITE_ORIGIN: 'https://photoanim.net',
    ORDER_ALERT_SEND_IN_TEST: 'true',
    RESEND_API_KEY: 're_test_key',
    ORDER_ALERT_EMAIL_FROM: 'alerts@photoanim.net',
    DODO_PAYMENTS_WEBHOOK_KEY: DODO_SECRET,
    ...overrides,
  };
}

function recordingFetch(sent) {
  return async (_url, init) => {
    sent.push({ key: init.headers['Idempotency-Key'], body: JSON.parse(init.body) });
    return new Response(JSON.stringify({ id: 'email_1' }), { status: 200 });
  };
}

async function checkout(env, plan = 'credits_200') {
  const res = await handleCheckout(new Request('https://photoanim.net/api/checkout', {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ plan, email: 'Buyer@Example.com', token: TOKEN }),
  }), env, {
    now: () => T0,
    fetch: async (url, init) => {
      assertSignedWaffoRequest(url, init, 'test');
      return new Response(JSON.stringify({ data: {
        sessionId: 'cs_alert', checkoutUrl: 'https://checkout.waffo.ai/photoanim/checkout/cs_alert',
      } }), { status: 200 });
    },
  });
  assert.equal(res.status, 200);
  return res.json();
}

function evt(eventType, eventId, data) {
  return {
    id: eventId, timestamp: new Date(T0).toISOString(), eventType, eventId,
    storeId: STORE_ID, storeName: 'PhotoAnim', mode: 'test', data,
  };
}

function webhook(env, event, { fetch: fetchFn, ctx, now = T0 } = {}) {
  const body = JSON.stringify(event);
  return handleWaffoWebhook(new Request('https://photoanim.net/api/waffo-webhook', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'X-Waffo-Signature': signWaffoWebhook(body, now) },
    body,
  }), env, { now: () => now, ...(fetchFn ? { fetch: fetchFn } : {}), ...(ctx ? { ctx } : {}) });
}

function countEmails(env, eventType) {
  return env.DB._db.prepare(
    'SELECT COUNT(*) AS n FROM order_notifications WHERE event_type = ?'
  ).get(eventType).n;
}

test('replaying a signed Waffo payment, failure, and refund sends one email and writes one row each', async () => {
  const env = envWithAlerts();
  const sent = [];
  const fetchFn = recordingFetch(sent);
  const order = await checkout(env);
  const paid = evt('order.completed', 'PAY_alert_1', {
    orderId: 'ORD_alert_1', orderStatus: 'completed', buyerEmail: 'buyer@example.com', currency: 'USD',
    orderMerchantExternalId: order.orderId, chargedAmount: '4.99', amount: '4.99', total: '4.99',
    paymentId: 'PAY_alert_1', paymentStatus: 'succeeded',
  });
  assert.equal((await (await webhook(env, paid, { fetch: fetchFn })).json()).fulfilled, true);
  assert.equal((await (await webhook(env, paid, { fetch: fetchFn })).json()).duplicate, true);
  assert.equal(countEmails(env, 'payment_succeeded'), 1);

  const failed = evt('payment.failed', 'FAIL_alert_1', {
    orderId: 'ORD_alert_1', currency: 'USD', amount: '4.99', paymentId: 'PAY_fail_1',
    orderMerchantExternalId: order.orderId,
  });
  const fail1 = await (await webhook(env, failed, { fetch: fetchFn })).json();
  const fail2 = await (await webhook(env, failed, { fetch: fetchFn })).json();
  assert.equal(fail1.notified, true);
  assert.equal(fail1.duplicate, false);
  assert.equal(fail2.duplicate, true);
  assert.equal(fail2.notified, false);
  assert.equal(countEmails(env, 'payment_failed'), 1);

  const refund = evt('refund.succeeded', 'REF_alert_1', {
    orderId: 'ORD_alert_1', buyerEmail: 'buyer@example.com', currency: 'USD',
    orderMerchantExternalId: order.orderId, paymentId: 'PAY_alert_1', refundedAmount: '4.99',
  });
  const ref1 = await (await webhook(env, refund, { fetch: fetchFn })).json();
  const ref2 = await (await webhook(env, refund, { fetch: fetchFn })).json();
  assert.equal(ref1.refunded, true);
  assert.equal(ref1.duplicate, false);
  assert.equal(ref2.duplicate, true);
  assert.equal(countEmails(env, 'refund_succeeded'), 1);
  assert.equal(sent.length, 3);
  assert.equal(new Set(sent.map(s => s.key)).size, 3);
});

test('two signed partial refunds on one order notify with distinct idempotency keys', async () => {
  const env = envWithAlerts();
  const sent = [];
  const fetchFn = recordingFetch(sent);
  const order = await checkout(env);
  await webhook(env, evt('order.completed', 'PAY_part', {
    orderId: 'ORD_part', orderStatus: 'completed', buyerEmail: 'buyer@example.com', currency: 'USD',
    orderMerchantExternalId: order.orderId, chargedAmount: '4.99', amount: '4.99', total: '4.99',
    paymentId: 'PAY_part', paymentStatus: 'succeeded',
  }), { fetch: fetchFn });
  const part1 = evt('refund.succeeded', 'REF_part_1', {
    orderId: 'ORD_part', buyerEmail: 'buyer@example.com', currency: 'USD',
    orderMerchantExternalId: order.orderId, paymentId: 'PAY_part',
    refundedAmount: '2.50', originalChargedAmount: '4.99',
  });
  const part2 = evt('refund.succeeded', 'REF_part_2', {
    orderId: 'ORD_part', buyerEmail: 'buyer@example.com', currency: 'USD',
    orderMerchantExternalId: order.orderId, paymentId: 'PAY_part',
    refundedAmount: '2.49', originalChargedAmount: '4.99',
  });
  assert.equal((await (await webhook(env, part1, { fetch: fetchFn })).json()).partial, true);
  assert.equal((await (await webhook(env, part2, { fetch: fetchFn })).json()).refunded, true);
  const refundMails = sent.filter(s => s.body.subject.includes('Refund succeeded'));
  assert.equal(refundMails.length, 2);
  assert.notEqual(refundMails[0].key, refundMails[1].key);
  assert.match(refundMails[0].key, /REF_part_1$/);
  assert.match(refundMails[1].key, /REF_part_2$/);
  assert.equal(refundMails[0].body.subject, '[PhotoAnim] Refund succeeded $2.50 USD');
  assert.match(refundMails[0].body.text, /\$2\.50 USD/);
  assert.equal(refundMails[1].body.subject, '[PhotoAnim] Refund succeeded $2.49 USD');
  assert.equal(countEmails(env, 'refund_succeeded'), 2);
  await webhook(env, part1, { fetch: fetchFn });
  assert.equal(countEmails(env, 'refund_succeeded'), 2);
  assert.equal(sent.filter(s => s.body.subject.includes('Refund succeeded')).length, 2);
});

test('a renewal charge notifies once; the first period does not double the activation email', async () => {
  const env = envWithAlerts();
  const sent = [];
  const fetchFn = recordingFetch(sent);
  const order = await checkout(env, 'pro_monthly');
  const activated = evt('subscription.activated', 'ACT_1', {
    orderId: 'ORD_sub_alert', orderStatus: 'active', buyerEmail: 'buyer@example.com', currency: 'USD',
    orderMerchantExternalId: order.orderId, amount: '9.99', total: '9.99', periodNumber: 1,
    currentPeriodStart: '2026-12-12', currentPeriodEnd: '2027-01-12',
  });
  assert.equal((await webhook(env, activated, { fetch: fetchFn })).status, 200);
  await webhook(env, evt('subscription.payment_succeeded', 'PAY_sub_1', {
    orderId: 'ORD_sub_alert', currency: 'USD', amount: '9.99', chargedAmount: '9.99', paymentId: 'PAY_sub_1',
    orderMerchantExternalId: order.orderId, periodNumber: 1,
  }), { fetch: fetchFn });
  assert.equal(countEmails(env, 'payment_succeeded'), 1);
  const renewal = evt('subscription.payment_succeeded', 'PAY_sub_2', {
    orderId: 'ORD_sub_alert', currency: 'USD', amount: '9.99', chargedAmount: '9.99', paymentId: 'PAY_sub_2',
    orderMerchantExternalId: order.orderId, periodNumber: 2,
  });
  assert.equal((await (await webhook(env, renewal, { fetch: fetchFn })).json()).recorded, true);
  await webhook(env, renewal, { fetch: fetchFn });
  assert.equal(countEmails(env, 'payment_succeeded'), 2);
  const keys = sent.map(s => s.key);
  assert.equal(new Set(keys).size, keys.length);
  assert.ok(keys.some(k => k.endsWith('PAY_sub_2')));
});

test('hanging Resend does not block the Waffo webhook when ctx.waitUntil is set', async () => {
  const env = envWithAlerts();
  let release;
  const hung = new Promise((resolve) => { release = resolve; });
  let started = 0;
  const tasks = [];
  const ctx = { waitUntil(p) { tasks.push(p); } };
  const fetchFn = () => {
    started += 1;
    return hung.then(() => new Response('{}', { status: 200 }));
  };
  const failed = evt('payment.failed', 'FAIL_HANG', {
    orderId: 'ORD_hang', currency: 'USD', amount: '4.99', paymentId: 'PAY_hang',
  });
  const startedAt = Date.now();
  const res = await webhook(env, failed, { fetch: fetchFn, ctx });
  assert.ok(Date.now() - startedAt < 300);
  assert.equal(res.status, 200);
  assert.equal((await res.json()).notified, true);
  release();
  await Promise.all(tasks);
  assert.equal(started, 1);
  assert.equal(countEmails(env, 'payment_failed'), 1);
  const again = await webhook(env, failed, { fetch: fetchFn, ctx });
  await Promise.all(tasks);
  assert.equal((await again.json()).duplicate, true);
  assert.equal(started, 1);
});

test('replaying a signed Dodo payment.failed webhook notifies once', async () => {
  const env = envWithAlerts();
  const sent = [];
  const fetchFn = recordingFetch(sent);
  const nowMs = T0;
  const eventObj = {
    type: 'payment.failed',
    timestamp: new Date(nowMs).toISOString(),
    data: { payment_id: 'pay_dodo_fail_1', total_amount: 499, currency: 'USD', metadata: {} },
  };
  async function post(webhookId) {
    const raw = JSON.stringify(eventObj);
    const ts = Math.floor(nowMs / 1000);
    const sig = await signDodoWebhook(raw, webhookId, ts, DODO_SECRET);
    return handleDodoWebhook(new Request('https://photoanim.net/api/dodo-webhook', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'webhook-id': webhookId,
        'webhook-timestamp': String(ts),
        'webhook-signature': sig,
      },
      body: raw,
    }), env, { now: () => nowMs, fetch: fetchFn });
  }
  const first = await (await post('msg_dodo_fail_1')).json();
  const replay = await (await post('msg_dodo_fail_1')).json();
  assert.equal(first.notified, true);
  assert.equal(first.duplicate, false);
  assert.equal(replay.duplicate, true);
  assert.equal(replay.notified, false);
  assert.equal(sent.length, 1);
  assert.match(sent[0].body.subject, /\[PhotoAnim\] Payment failed \$4\.99 USD/);
  assert.match(sent[0].body.text, /\$4\.99 USD/);
  assert.match(sent[0].key, /pay_dodo_fail_1$/);
  assert.equal(countEmails(env, 'payment_failed'), 1);
});

test('replaying a Dodo subscription refund fallback without refund_id sends one email', async () => {
  const env = envWithAlerts({
    PAYMENT_PROVIDER: 'dodo',
    DODO_PAYMENTS_API_KEY: 'fake-dodo-api-key',
    DODO_PRODUCT_ID_CREDITS_200: 'pdt_test_credits_200',
    DODO_PRODUCT_ID_PRO_MONTHLY: 'pdt_test_pro_monthly',
  });
  const sent = [];
  const fetchFn = async (url, init) => {
    if (String(url).includes('resend.com')) {
      sent.push({ key: init.headers['Idempotency-Key'], body: JSON.parse(init.body) });
      return new Response(JSON.stringify({ id: 'email_1' }), { status: 200 });
    }
    return new Response(JSON.stringify({ status: 'cancelled' }), { status: 200 });
  };
  const checkoutRes = await handleCheckout(new Request('https://photoanim.net/api/checkout', {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ plan: 'pro_monthly', email: 'Buyer@Example.com', token: TOKEN }),
  }), env, {
    now: () => T0,
    fetch: async () => new Response(JSON.stringify({
      session_id: 'cks_dodo_fallback',
      checkout_url: 'https://test.checkout.dodopayments.com/session/cks_dodo_fallback',
    }), { status: 200 }),
  });
  assert.equal(checkoutRes.status, 200);
  const order = await checkoutRes.json();

  async function postDodo(eventObj, webhookId) {
    const raw = JSON.stringify(eventObj);
    const ts = Math.floor(T0 / 1000);
    const sig = await signDodoWebhook(raw, webhookId, ts, DODO_SECRET);
    return handleDodoWebhook(new Request('https://photoanim.net/api/dodo-webhook', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'webhook-id': webhookId,
        'webhook-timestamp': String(ts),
        'webhook-signature': sig,
      },
      body: raw,
    }), env, { now: () => T0, fetch: fetchFn });
  }

  assert.equal((await postDodo({
    type: 'subscription.active',
    timestamp: new Date(T0).toISOString(),
    data: {
      subscription_id: 'sub_dodo_fallback',
      product_id: 'pdt_test_pro_monthly',
      recurring_pre_tax_amount: 999,
      currency: 'USD',
      next_billing_date: '2027-01-12T12:00:00Z',
      customer: { email: 'buyer@example.com' },
      metadata: { order_id: order.orderId },
    },
  }, 'msg_dodo_fallback_act')).status, 200);

  // No subscription_payments row, and the order is not in an editable refund status,
  // so refund.succeeded takes the subscription fallback branch.
  env.DB._db.prepare('UPDATE orders SET status = ? WHERE id = ?').run('failed', order.orderId);

  const refundEvent = {
    type: 'refund.succeeded',
    timestamp: new Date(T0 + 1000).toISOString(),
    data: {
      payment_id: 'pay_dodo_fallback',
      amount: 999,
      currency: 'USD',
      is_partial: false,
      subscription_id: 'sub_dodo_fallback',
      metadata: { order_id: order.orderId },
    },
  };
  const first = await (await postDodo(refundEvent, 'msg_dodo_fallback_ref_1')).json();
  const replay = await (await postDodo(refundEvent, 'msg_dodo_fallback_ref_2')).json();
  assert.equal(first.refunded, true);
  assert.equal(first.duplicate, false);
  assert.equal(replay.refunded, true);
  const fallbackOrder = env.DB._db.prepare(
    'SELECT status, refunded_amount_cents FROM orders WHERE id = ?'
  ).get(order.orderId);
  assert.equal(fallbackOrder.status, 'failed');
  assert.equal(fallbackOrder.refunded_amount_cents, 0);
  assert.equal(
    env.DB._db.prepare('SELECT COUNT(*) AS n FROM subscription_payments').get().n,
    0
  );
  const refundMails = sent.filter(s => String(s.body.subject || '').includes('Refund succeeded'));
  assert.equal(refundMails.length, 1);
  assert.equal(countEmails(env, 'refund_succeeded'), 1);

  // A second, distinct refund (explicit refund_id + different payment_id) on the
  // same order is a new event and must send its own email (pre-merge P2).
  const second = await (await postDodo({
    ...refundEvent,
    data: { ...refundEvent.data, refund_id: 'ref_dodo_fallback_2', payment_id: 'pay_dodo_fallback_2' },
  }, 'msg_dodo_fallback_ref_3')).json();
  assert.equal(second.refunded, true);
  assert.equal(second.duplicate, false);
  const refundMailsAfter = sent.filter(s => String(s.body.subject || '').includes('Refund succeeded'));
  assert.equal(refundMailsAfter.length, 2);
  assert.equal(countEmails(env, 'refund_succeeded'), 2);
  assert.notEqual(refundMailsAfter[0].key, refundMailsAfter[1].key);
});
