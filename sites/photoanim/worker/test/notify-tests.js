import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import {
  DEFAULT_ALERT_EMAIL,
  formatOrderSubject,
  notifyOrderEvent,
  createOrderNotifier,
  scheduleOrderNotification,
  resendIdempotencyKey,
} from '../src/notify.js';

const schemaSql = fs.readFileSync(new URL('../schema.sql', import.meta.url), 'utf8');

function makeDb() {
  const db = new DatabaseSync(':memory:');
  db.exec(schemaSql);
  return {
    prepare(sql) {
      let args = [];
      return {
        bind(...params) { args = params; return this; },
        async run() {
          const info = db.prepare(sql).run(...args);
          return { success: true, meta: { changes: info.changes } };
        },
        async first() { return db.prepare(sql).get(...args) || null; },
        async all() { return { results: db.prepare(sql).all(...args) }; },
      };
    },
  };
}

test('order_notifications suppresses email in test mode, sends via Resend in live mode, and supports pluggable notifier', async () => {
  const db = makeDb();
  const sentRequests = [];
  const mockFetch = async (url, init) => {
    sentRequests.push({ url, init, body: JSON.parse(init.body) });
    return new Response(JSON.stringify({ id: 'email_1' }), { status: 200 });
  };

  // 1. Test mode: persisted to D1 with skipped_test_mode, NO outbound email sent
  const testRes = await notifyOrderEvent(
    { DB: db, RESEND_API_KEY: 're_test', FREE_PASS_EMAIL_FROM: 'verify@photoanim.net' },
    {
      site: 'photoanim',
      siteLabel: 'PhotoAnim',
      eventType: 'payment_succeeded',
      mode: 'test',
      orderId: 'pa_ord_test1',
      amountCents: 499,
      currency: 'USD',
    },
    { fetch: mockFetch }
  );
  assert.equal(testRes.status, 'skipped_test_mode');
  assert.equal(sentRequests.length, 0);

  // 2. Live mode: sends email to xiaojunwang435@gmail.com with site + amount in subject and persists to D1
  const liveRes = await notifyOrderEvent(
    { DB: db, RESEND_API_KEY: 're_live', FREE_PASS_EMAIL_FROM: 'verify@photoanim.net' },
    {
      site: 'photoanim',
      siteLabel: 'PhotoAnim',
      eventType: 'payment_succeeded',
      mode: 'live',
      orderId: 'pa_ord_live1',
      amountCents: 499,
      currency: 'USD',
    },
    { fetch: mockFetch }
  );
  assert.equal(liveRes.status, 'sent');
  assert.equal(sentRequests.length, 1);
  assert.equal(sentRequests[0].body.to[0], DEFAULT_ALERT_EMAIL);
  assert.equal(sentRequests[0].body.subject, '[PhotoAnim] Payment succeeded $4.99 USD');

  // 3. Payment failed & refund subjects include site + amount
  assert.equal(
    formatOrderSubject({ siteLabel: 'PhotoAnim', eventType: 'payment_failed', amountCents: 999, currency: 'USD' }),
    '[PhotoAnim] Payment failed $9.99 USD'
  );
  assert.equal(
    formatOrderSubject({ siteLabel: 'PhotoAnim', eventType: 'refund_succeeded', amountCents: 499, currency: 'USD' }),
    '[PhotoAnim] Refund succeeded $4.99 USD'
  );

  // 4. Pluggable notifier interface (e.g. future Feishu bot)
  const feishuCalls = [];
  const customNotifier = createOrderNotifier([
    async (_env, notification) => {
      feishuCalls.push(notification.subject);
      return { ok: true, status: 'sent', channel: 'feishu', errorCode: null };
    },
  ]);
  const feishuRes = await notifyOrderEvent(
    { DB: db },
    {
      site: 'photoanim',
      siteLabel: 'PhotoAnim',
      eventType: 'refund_succeeded',
      mode: 'live',
      orderId: 'pa_ord_live2',
      amountCents: 999,
      currency: 'USD',
    },
    { notifier: customNotifier }
  );
  assert.equal(feishuRes.channel, 'feishu');
  assert.equal(feishuRes.status, 'sent');
  assert.deepEqual(feishuCalls, ['[PhotoAnim] Refund succeeded $9.99 USD']);

  // Verify all 3 notifications were persisted in D1
  const rows = await db.prepare('SELECT order_id, status, channel FROM order_notifications ORDER BY created_at ASC').all();
  assert.equal(rows.results.length, 3);
});

function liveEnv(db) {
  return { DB: db, RESEND_API_KEY: 're_live', ORDER_ALERT_EMAIL_FROM: 'alerts@photoanim.net' };
}

function recordingFetch(sent) {
  return async (_url, init) => {
    sent.push({ key: init.headers['Idempotency-Key'], body: JSON.parse(init.body) });
    return new Response('{}', { status: 200 });
  };
}

test('same source event is claimed once; distinct partial refunds keep distinct Resend keys', async () => {
  const db = makeDb();
  const sent = [];
  const env = liveEnv(db);
  const base = {
    site: 'photoanim', siteLabel: 'PhotoAnim', eventType: 'refund_succeeded', mode: 'live',
    provider: 'waffo', orderId: 'pa_ord_same', currency: 'USD',
  };
  const first = await notifyOrderEvent(env, { ...base, sourceEventId: 'REF_1', amountCents: 250 }, { fetch: recordingFetch(sent) });
  const replay = await notifyOrderEvent(env, { ...base, sourceEventId: 'REF_1', amountCents: 250 }, { fetch: recordingFetch(sent) });
  const second = await notifyOrderEvent(env, { ...base, sourceEventId: 'REF_2', amountCents: 249 }, { fetch: recordingFetch(sent) });
  assert.equal(first.status, 'sent');
  assert.equal(first.deduplicated, false);
  assert.equal(replay.deduplicated, true);
  assert.equal(replay.status, 'duplicate_skipped');
  assert.equal(second.status, 'sent');
  assert.notEqual(first.dedupeKey, second.dedupeKey);
  assert.equal(sent.length, 2);
  assert.equal(sent[0].key, resendIdempotencyKey(first.dedupeKey));
  assert.equal(sent[1].key, resendIdempotencyKey(second.dedupeKey));
  assert.match(sent[0].key, /:waffo:refund_succeeded:REF_1$/);
  assert.match(sent[1].key, /:waffo:refund_succeeded:REF_2$/);
  assert.equal(sent[0].body.subject, '[PhotoAnim] Refund succeeded $2.50 USD');
  assert.match(sent[0].body.text, /\$2\.50 USD/);
  assert.equal(sent[1].body.subject, '[PhotoAnim] Refund succeeded $2.49 USD');
  const rows = await db.prepare('SELECT dedupe_key, status FROM order_notifications').all();
  assert.equal(rows.results.length, 2);
  assert.deepEqual(rows.results.map(r => r.status).sort(), ['sent', 'sent']);

  for (const eventType of ['payment_succeeded', 'payment_failed']) {
    const before = sent.length;
    const a = await notifyOrderEvent(env, {
      ...base, eventType, sourceEventId: `EVT_${eventType}`, amountCents: 499,
    }, { fetch: recordingFetch(sent) });
    const b = await notifyOrderEvent(env, {
      ...base, eventType, sourceEventId: `EVT_${eventType}`, amountCents: 499,
    }, { fetch: recordingFetch(sent) });
    assert.equal(a.status, 'sent');
    assert.equal(b.status, 'duplicate_skipped');
    assert.equal(sent.length, before + 1);
  }
  const total = await db.prepare('SELECT COUNT(*) AS n FROM order_notifications').first();
  assert.equal(total.n, 4);
});

test('concurrent claims of one source event send a single email', async () => {
  const db = makeDb();
  const sent = [];
  const event = {
    site: 'photoanim', siteLabel: 'PhotoAnim', eventType: 'payment_succeeded', mode: 'live',
    provider: 'waffo', sourceEventId: 'PAY_RACE', orderId: 'pa_ord_race', amountCents: 499, currency: 'USD',
  };
  const [a, b] = await Promise.all([
    notifyOrderEvent(liveEnv(db), event, { fetch: recordingFetch(sent) }),
    notifyOrderEvent(liveEnv(db), event, { fetch: recordingFetch(sent) }),
  ]);
  const statuses = [a.status, b.status].sort();
  assert.deepEqual(statuses, ['duplicate_skipped', 'sent']);
  assert.equal(sent.length, 1);
  assert.equal((await db.prepare('SELECT COUNT(*) AS n FROM order_notifications').first()).n, 1);
});

test('hanging Resend request times out without sending a second time', async () => {
  const db = makeDb();
  const env = liveEnv(db);
  const event = {
    site: 'photoanim', siteLabel: 'PhotoAnim', eventType: 'payment_failed', mode: 'live',
    provider: 'waffo', sourceEventId: 'FAIL_TIMEOUT', orderId: 'pa_ord_to', amountCents: 499, currency: 'USD',
  };
  const res = await notifyOrderEvent(env, event, {
    timeoutMs: 40,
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
  });
  assert.equal(res.status, 'failed');
  assert.equal(res.errorCode, 'EMAIL_TIMEOUT');
  assert.equal(res.deduplicated, false);
  const row = await db.prepare('SELECT status, error_code FROM order_notifications').first();
  assert.equal(row.status, 'failed');
  assert.equal(row.error_code, 'EMAIL_TIMEOUT');
  let calls = 0;
  const replay = await notifyOrderEvent(env, event, {
    fetch: async () => { calls += 1; return new Response('{}', { status: 200 }); },
  });
  assert.equal(replay.status, 'duplicate_skipped');
  assert.equal(calls, 0);
});

test('ctx.waitUntil returns before a hanging Resend request finishes', async () => {
  const db = makeDb();
  let release;
  const hung = new Promise((resolve) => { release = resolve; });
  let started = 0;
  const tasks = [];
  const startedAt = Date.now();
  const scheduled = await scheduleOrderNotification(
    { ...liveEnv(db), ORDER_ALERT_SEND_IN_TEST: 'true' },
    {
      site: 'photoanim', siteLabel: 'PhotoAnim', eventType: 'payment_failed', mode: 'test',
      provider: 'waffo', sourceEventId: 'FAIL_WAIT', amountCents: 499, currency: 'USD',
    },
    {
      ctx: { waitUntil(p) { tasks.push(p); } },
      timeoutMs: 5000,
      fetch: () => {
        started += 1;
        return hung.then(() => new Response('{}', { status: 200 }));
      },
    }
  );
  assert.ok(Date.now() - startedAt < 300);
  assert.equal(scheduled.status, 'scheduled');
  release();
  await Promise.all(tasks);
  assert.equal(started, 1);
  const row = await db.prepare('SELECT status FROM order_notifications').first();
  assert.equal(row.status, 'sent');
});
