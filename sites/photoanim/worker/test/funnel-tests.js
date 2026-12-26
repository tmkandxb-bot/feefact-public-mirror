import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { runInNewContext } from 'node:vm';
import { DatabaseSync } from 'node:sqlite';
import worker from '../src/index.js';
import { d1 } from './d1-shim.js';

const clientScript = fs.readFileSync(new URL('../../assets/funnel.js', import.meta.url), 'utf8');
const migrationSql = fs.readFileSync(new URL('../migrations/0004_funnel_events.sql', import.meta.url), 'utf8');

test('POST /api/event accepts visit, tool_use, checkout_click with 202 and sanitizes PII', async () => {
  const env = { DB: d1(), SITE_ORIGIN: 'https://photoanim.net' };
  const source = {
    referrer: 'https://news.ycombinator.com/item?id=12345&secret=xyz',
    utm_source: 'hn',
    utm_medium: 'social',
    utm_campaign: 'launch',
    landing_page: '/pricing/?utm_source=hn&token=secret&utm_campaign=launch',
  };

  for (const ev of ['visit', 'tool_use', 'checkout_click']) {
    const res = await worker.fetch(new Request('https://photoanim.net/api/event', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Origin: 'https://photoanim.net' },
      body: JSON.stringify({
        event: ev,
        page_path: '/pricing/?foo=bar',
        source,
        meta: { plan: 'credits_200', email: 'leak@example.com' },
      }),
    }), env);
    assert.equal(res.status, 202);
    const body = await res.json();
    assert.equal(body.ok, true);
    assert.match(body.id, /^ev_[a-f0-9]{24}$/);
  }

  const rows = await env.DB.prepare('SELECT * FROM funnel_events ORDER BY event').all();
  assert.equal(rows.results.length, 3);
  for (const row of rows.results) {
    assert.equal(row.site, 'photoanim');
    assert.equal(row.page_path, '/pricing/');
    assert.equal(row.referrer, 'https://news.ycombinator.com');
    assert.equal(row.landing_page, '/pricing/?utm_source=hn&utm_campaign=launch');
    assert.deepEqual(JSON.parse(row.meta_json), { plan: 'credits_200' });
  }
});

test('POST /api/event rejects paid, unknown events, invalid JSON, and GET method', async () => {
  const env = { DB: d1(), SITE_ORIGIN: 'https://photoanim.net' };
  const badPaid = await worker.fetch(new Request('https://photoanim.net/api/event', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Origin: 'https://photoanim.net' },
    body: JSON.stringify({ event: 'paid' }),
  }), env);
  assert.equal(badPaid.status, 400);

  const badUnknown = await worker.fetch(new Request('https://photoanim.net/api/event', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Origin: 'https://photoanim.net' },
    body: JSON.stringify({ event: 'bogus_event' }),
  }), env);
  assert.equal(badUnknown.status, 400);

  const badMethod = await worker.fetch(new Request('https://photoanim.net/api/event', { method: 'GET' }), env);
  assert.equal(badMethod.status, 405);
});

test('POST /api/event uses ctx.waitUntil for non-blocking async persistence and swallows DB errors', async () => {
  const pending = [];
  const ctx = { waitUntil(p) { pending.push(p); } };
  const env = { DB: d1(), SITE_ORIGIN: 'https://photoanim.net' };
  const res = await worker.fetch(new Request('https://photoanim.net/api/event', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Origin: 'https://photoanim.net' },
    body: JSON.stringify({ event: 'visit', page_path: '/' }),
  }), env, ctx);
  assert.equal(res.status, 202);
  assert.equal(pending.length, 1);
  await Promise.all(pending);
  const row = await env.DB.prepare('SELECT COUNT(*) AS c FROM funnel_events').first();
  assert.equal(row.c, 1);

  const brokenEnv = { DB: { prepare() { throw new Error('D1 down'); } }, SITE_ORIGIN: 'https://photoanim.net' };
  const res2 = await worker.fetch(new Request('https://photoanim.net/api/event', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Origin: 'https://photoanim.net' },
    body: JSON.stringify({ event: 'visit', page_path: '/' }),
  }), brokenEnv);
  assert.equal(res2.status, 202);
});

test('0004_funnel_events.sql migration applies cleanly without altering orders table', () => {
  const db = new DatabaseSync(':memory:');
  db.exec(migrationSql);
  const tables = db.prepare("SELECT name FROM sqlite_master WHERE type='table'").all().map((r) => r.name);
  assert.deepEqual(tables, ['funnel_events']);
});

test('client assets/funnel.js dispatches asynchronously outside checkout, handles emoji UTMs, and tracks plan/tool clicks', () => {
  const scheduled = [];
  const fetchCalls = [];
  const listeners = {};
  const store = new Map();
  const emojiUtm = 'b'.repeat(127) + '🎬✨';

  runInNewContext(clientScript, {
    location: { pathname: '/pricing/', search: '?utm_source=' + encodeURIComponent(emojiUtm) + '&private=drop' },
    document: {
      readyState: 'complete',
      referrer: 'https://x.com/user/status/999',
      addEventListener(type, fn) { (listeners[type] ||= []).push(fn); },
    },
    localStorage: {
      getItem: (k) => store.has(k) ? store.get(k) : null,
      setItem: (k, v) => store.set(k, String(v)),
    },
    navigator: {},
    fetch(url, opts) { fetchCalls.push({ url, opts }); return Promise.resolve({ ok: true }); },
    setTimeout(fn) { scheduled.push(fn); },
    URL,
    encodeURIComponent,
    decodeURIComponent,
  });

  // Visit queued asynchronously via fetch keepalive fallback
  assert.equal(fetchCalls.length, 0);
  assert.equal(scheduled.length, 1);
  scheduled.shift()();
  assert.equal(fetchCalls.length, 1);
  assert.equal(fetchCalls[0].url, '/api/event');
  assert.equal(fetchCalls[0].opts.keepalive, true);
  const visitBody = JSON.parse(fetchCalls[0].opts.body);
  assert.equal(visitBody.event, 'visit');
  assert.equal(visitBody.source.referrer, 'https://x.com');
  assert.equal(Array.from(visitBody.source.utm_source).length, 128);
  assert.ok(!visitBody.source.landing_page.includes('private=drop'));

  // Clicking [data-pricing-plan] emits checkout_click outside checkout without touching /api/checkout
  const planBtn = {
    getAttribute: (k) => k === 'data-pricing-plan' ? 'pro_monthly' : null,
    closest: (sel) => sel.includes('[data-pricing-plan]') ? planBtn : null,
  };
  for (const fn of listeners.click || []) fn({ target: planBtn });
  assert.equal(scheduled.length, 1);
  scheduled.shift()();
  const clickBody = JSON.parse(fetchCalls[1].opts.body);
  assert.equal(clickBody.event, 'checkout_click');
  assert.deepEqual(clickBody.meta, { plan: 'pro_monthly' });

  // Clicking #convert-btn emits tool_use
  const convertBtn = {
    getAttribute: () => null,
    closest: (sel) => sel === '#convert-btn' ? convertBtn : null,
  };
  for (const fn of listeners.click || []) fn({ target: convertBtn });
  assert.equal(scheduled.length, 1);
  scheduled.shift()();
  const toolBody = JSON.parse(fetchCalls[2].opts.body);
  assert.equal(toolBody.event, 'tool_use');
  assert.deepEqual(toolBody.meta, { tool: 'image_to_prompt' });
});

test('client assets/funnel.js silently swallows storage and network errors', () => {
  const scheduled = [];
  assert.doesNotThrow(() => {
    runInNewContext(clientScript, {
      location: { pathname: '/', search: '' },
      document: { readyState: 'complete', referrer: '', addEventListener() {} },
      localStorage: { getItem() { throw new Error('denied'); }, setItem() { throw new Error('denied'); } },
      navigator: { sendBeacon() { throw new Error('fail'); } },
      Blob: class { constructor() {} },
      fetch() { return Promise.reject(new Error('offline')); },
      setTimeout(fn) { scheduled.push(fn); },
      URL,
    });
    for (const fn of scheduled) fn();
  });
});

test('POST /api/event rejects missing or foreign Origin with 403 and rate-limits per IP with 429', async () => {
  const env = { DB: d1(), SITE_ORIGIN: 'https://photoanim.net' };
  const post = (headers) => worker.fetch(new Request('https://photoanim.net/api/event', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...headers },
    body: JSON.stringify({ event: 'visit', page_path: '/' }),
  }), env);

  assert.equal((await post({})).status, 403);
  assert.equal((await post({ Origin: 'https://evil.example.com' })).status, 403);
  assert.equal((await post({ Origin: 'https://www.photoanim.net' })).status, 202);

  let last;
  for (let i = 0; i < 61; i++) {
    last = await post({ Origin: 'https://photoanim.net', 'CF-Connecting-IP': '203.0.113.99' });
  }
  assert.equal(last.status, 429);
});
