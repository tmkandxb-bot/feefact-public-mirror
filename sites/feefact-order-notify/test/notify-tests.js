import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import { DEFAULT_ALERT_EMAIL, notifyOrderEvent, createOrderNotifier } from '../src/notify.js';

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
