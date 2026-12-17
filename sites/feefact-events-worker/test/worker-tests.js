import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import worker, { recordPaidFunnelEvent } from '../src/index.js';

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

test('feefact-events worker accepts visit/tool_use/checkout_click, rejects client paid, and supports server-side paid', async () => {
  const env = { DB: makeDb(), SITE_ORIGIN: 'https://feefact.com' };
  const source = {
    referrer: 'https://x.com/feefact?user=alice',
    utm_source: 'x',
    utm_medium: 'social',
    utm_campaign: 'tiktok_fees',
    landing_page: '/tiktok-shop-refund-fee?utm_source=x&email=secret@example.com',
  };

  for (const ev of ['visit', 'tool_use', 'checkout_click']) {
    const res = await worker.fetch(new Request('https://feefact.com/api/event', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Origin: 'https://feefact.com' },
      body: JSON.stringify({ event: ev, page_path: '/tiktok-shop-refund-fee?token=secret', source, meta: { tool: 'calculator', email: 'drop@me.com' } }),
    }), env);
    assert.equal(res.status, 202);
    const body = await res.json();
    assert.equal(body.ok, true);
    assert.match(body.id, /^ev_[a-f0-9]{24}$/);
  }

  const visitRow = await env.DB.prepare("SELECT referrer, landing_page, page_path, meta_json FROM funnel_events WHERE event = 'visit'").first();
  assert.equal(visitRow.referrer, 'https://x.com');
  assert.equal(visitRow.landing_page, '/tiktok-shop-refund-fee?utm_source=x');
  assert.equal(visitRow.page_path, '/tiktok-shop-refund-fee');
  assert.deepEqual(JSON.parse(visitRow.meta_json), { tool: 'calculator' });

  const badPaid = await worker.fetch(new Request('https://feefact.com/api/event', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ event: 'paid', source }),
  }), env);
  assert.equal(badPaid.status, 400);

  const paidId = await recordPaidFunnelEvent(env, {
    orderId: 'ff_ord_1',
    source,
    amountCents: 990,
    currency: 'USD',
    meta: { plan: 'pro_monthly' },
  });
  assert.match(paidId, /^ev_[a-f0-9]{24}$/);

  const row = await env.DB.prepare("SELECT * FROM funnel_events WHERE event = 'paid' AND order_id = 'ff_ord_1'").first();
  assert.ok(row);
  assert.equal(row.site, 'feefact');
  assert.equal(row.utm_source, 'x');
  assert.equal(row.amount_cents, 990);
});
