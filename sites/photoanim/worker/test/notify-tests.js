import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import {
  DEFAULT_ALERT_EMAIL,
  formatOrderSubject,
  notifyOrderEvent,
  createOrderNotifier,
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
