import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import { DEFAULT_ALERT_EMAIL, notifyOrderEvent, createOrderNotifier, scheduleOrderNotification, resendIdempotencyKey } from '../src/notify.js';

const migrationSql = fs.readFileSync(new URL('../migrations/0001_order_notifications.sql', import.meta.url), 'utf8');

function makeDb() {
  const db = new DatabaseSync(':memory:');
  db.exec(migrationSql);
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

test('feefact-order-notify persists D1 rows, formats subject with site+amount, suppresses test mode, and supports pluggable Feishu sender', async () => {
  const db = makeDb();
  const sent = [];
  const resLive = await notifyOrderEvent(
    { DB: db, RESEND_API_KEY: 're_key', ORDER_ALERT_EMAIL_FROM: 'alerts@feefact.com' },
    { site: 'feefact', siteLabel: 'FeeFact', eventType: 'payment_succeeded', mode: 'live', orderId: 'ff_1', amountCents: 990, currency: 'USD' },
    { fetch: async (_u, init) => { sent.push(JSON.parse(init.body)); return new Response('{}', { status: 200 }); } }
  );
  assert.equal(resLive.status, 'sent');
  assert.equal(sent[0].to[0], DEFAULT_ALERT_EMAIL);
  assert.equal(sent[0].subject, '[FeeFact] Payment succeeded $9.90 USD');

  const resTest = await notifyOrderEvent(
    { DB: db, RESEND_API_KEY: 're_key', ORDER_ALERT_EMAIL_FROM: 'alerts@feefact.com' },
    { site: 'feefact', siteLabel: 'FeeFact', eventType: 'refund_succeeded', mode: 'test', orderId: 'ff_2', amountCents: 990, currency: 'USD' },
    { fetch: async () => { throw new Error('must not send in test mode'); } }
  );
  assert.equal(resTest.status, 'skipped_test_mode');

  const feishuHits = [];
  const notifier = createOrderNotifier([
    async (_env, n) => { feishuHits.push(n.subject); return { ok: true, status: 'sent', channel: 'feishu', errorCode: null }; },
  ]);
  const resFeishu = await notifyOrderEvent(
    { DB: db },
    { site: 'feefact', siteLabel: 'FeeFact', eventType: 'payment_failed', mode: 'live', orderId: 'ff_3', amountCents: 990, currency: 'USD' },
    { notifier }
  );
  assert.equal(resFeishu.channel, 'feishu');
  assert.deepEqual(feishuHits, ['[FeeFact] Payment failed $9.90 USD']);
});

function liveEnv(db) {
  return { DB: db, RESEND_API_KEY: 're_key', ORDER_ALERT_EMAIL_FROM: 'alerts@feefact.com' };
}

test('feefact notifier dedupes one source event and keeps distinct partial-refund keys', async () => {
  const db = makeDb();
  const sent = [];
  const fetchFn = async (_url, init) => {
    sent.push({ key: init.headers['Idempotency-Key'], body: JSON.parse(init.body) });
    return new Response('{}', { status: 200 });
  };
  const env = liveEnv(db);
  const base = {
    site: 'feefact', siteLabel: 'FeeFact', eventType: 'refund_succeeded', mode: 'live',
    provider: 'stripe', orderId: 'ff_order_1', currency: 'USD',
  };
  const first = await notifyOrderEvent(env, { ...base, sourceEventId: 're_1', amountCents: 400 }, { fetch: fetchFn });
  const replay = await notifyOrderEvent(env, { ...base, sourceEventId: 're_1', amountCents: 400 }, { fetch: fetchFn });
  const second = await notifyOrderEvent(env, { ...base, sourceEventId: 're_2', amountCents: 590 }, { fetch: fetchFn });
  assert.equal(first.status, 'sent');
  assert.equal(replay.status, 'duplicate_skipped');
  assert.equal(replay.deduplicated, true);
  assert.equal(second.status, 'sent');
  assert.notEqual(first.dedupeKey, second.dedupeKey);
  assert.equal(sent.length, 2);
  assert.equal(sent[0].key, resendIdempotencyKey(first.dedupeKey));
  assert.equal(sent[1].key, resendIdempotencyKey(second.dedupeKey));
  assert.equal(sent[0].body.subject, '[FeeFact] Refund succeeded $4.00 USD');
  assert.match(sent[0].body.text, /\$4\.00 USD/);
  assert.equal(sent[1].body.subject, '[FeeFact] Refund succeeded $5.90 USD');
  for (const eventType of ['payment_succeeded', 'payment_failed']) {
    const before = sent.length;
    await notifyOrderEvent(env, { ...base, eventType, sourceEventId: eventType, amountCents: 990 }, { fetch: fetchFn });
    const again = await notifyOrderEvent(env, { ...base, eventType, sourceEventId: eventType, amountCents: 990 }, { fetch: fetchFn });
    assert.equal(again.status, 'duplicate_skipped');
    assert.equal(sent.length, before + 1);
  }
  assert.equal((await db.prepare('SELECT COUNT(*) AS n FROM order_notifications').first()).n, 4);

  const [a, b] = await Promise.all([
    notifyOrderEvent(env, { ...base, eventType: 'payment_succeeded', sourceEventId: 'pay_race', amountCents: 990 }, { fetch: fetchFn }),
    notifyOrderEvent(env, { ...base, eventType: 'payment_succeeded', sourceEventId: 'pay_race', amountCents: 990 }, { fetch: fetchFn }),
  ]);
  assert.deepEqual([a.status, b.status].sort(), ['duplicate_skipped', 'sent']);
  assert.equal(sent.length, 5);
});

test('feefact Resend timeout and waitUntil do not block or double-send', async () => {
  const db = makeDb();
  const env = liveEnv(db);
  const event = {
    site: 'feefact', siteLabel: 'FeeFact', eventType: 'payment_failed', mode: 'live',
    provider: 'stripe', sourceEventId: 'fail_to', orderId: 'ff_to', amountCents: 990, currency: 'USD',
  };
  const timed = await notifyOrderEvent(env, event, {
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
  });
  assert.equal(timed.errorCode, 'EMAIL_TIMEOUT');
  let calls = 0;
  const replay = await notifyOrderEvent(env, event, {
    fetch: async () => { calls += 1; return new Response('{}', { status: 200 }); },
  });
  assert.equal(replay.status, 'duplicate_skipped');
  assert.equal(calls, 0);

  let release;
  const hung = new Promise((resolve) => { release = resolve; });
  const tasks = [];
  let started = 0;
  const startedAt = Date.now();
  const scheduled = await scheduleOrderNotification(
    { ...env, ORDER_ALERT_SEND_IN_TEST: 'true' },
    {
      site: 'feefact', siteLabel: 'FeeFact', eventType: 'payment_succeeded', mode: 'test',
      provider: 'stripe', sourceEventId: 'pay_wait', amountCents: 990, currency: 'USD',
    },
    {
      ctx: { waitUntil(p) { tasks.push(p); } },
      fetch: () => { started += 1; return hung.then(() => new Response('{}', { status: 200 })); },
    }
  );
  assert.ok(Date.now() - startedAt < 300);
  assert.equal(scheduled.status, 'scheduled');
  release();
  await Promise.all(tasks);
  assert.equal(started, 1);
});
