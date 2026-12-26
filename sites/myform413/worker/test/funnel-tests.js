import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { runInNewContext } from 'node:vm';
import { DatabaseSync } from 'node:sqlite';
import { JSDOM } from 'jsdom';
import worker from '../src/index.js';
import { d1 } from './d1-shim.js';

const clientScript = fs.readFileSync(new URL('../../funnel.js', import.meta.url), 'utf8');
const migrationSql = fs.readFileSync(new URL('../migrations/0001_funnel_events.sql', import.meta.url), 'utf8');

test('POST /api/event accepts visit, tool_use, checkout_click with 202 and sanitizes PII', async () => {
  const env = { DB: d1() };
  const source = {
    referrer: 'https://www.reddit.com/r/SBA/comments/secret?token=abc',
    utm_source: 'reddit',
    utm_medium: 'organic',
    utm_campaign: 'p0_launch',
    landing_page: '/?utm_source=reddit&email=private@example.com&utm_campaign=p0_launch',
  };

  for (const ev of ['visit', 'tool_use', 'checkout_click']) {
    const res = await worker.fetch(new Request('https://myform413.com/api/event', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Origin: 'https://myform413.com' },
      body: JSON.stringify({
        event: ev,
        page_path: '/?secret=123#hash',
        source,
        meta: { tool: 'form413', mode: 'free-launch', email: 'leak@example.com', extra: 'drop' },
      }),
    }), env);
    assert.equal(res.status, 202);
    const body = await res.json();
    assert.equal(body.ok, true);
    assert.match(body.id, /^ev_[a-f0-9]{24}$/);
  }

  const countRow = await env.DB.prepare('SELECT COUNT(*) AS c FROM funnel_events').first();
  assert.equal(countRow.c, 3);
  for (const ev of ['visit', 'tool_use', 'checkout_click']) {
    const row = await env.DB.prepare('SELECT * FROM funnel_events WHERE event = ?1').bind(ev).first();
    assert.ok(row, 'missing row for ' + ev);
    assert.equal(row.site, 'myform413');
    assert.equal(row.page_path, '/');
    assert.equal(row.referrer, 'https://www.reddit.com');
    assert.equal(row.landing_page, '/?utm_source=reddit&utm_campaign=p0_launch');
    assert.equal(row.utm_source, 'reddit');
    const meta = JSON.parse(row.meta_json);
    assert.deepEqual(meta, { tool: 'form413', mode: 'free-launch' });
  }
});

test('POST /api/event rejects paid, unknown events, invalid JSON, and GET method', async () => {
  const env = { DB: d1() };
  const badPaid = await worker.fetch(new Request('https://myform413.com/api/event', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Origin: 'https://myform413.com' },
    body: JSON.stringify({ event: 'paid' }),
  }), env);
  assert.equal(badPaid.status, 400);

  const badUnknown = await worker.fetch(new Request('https://myform413.com/api/event', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Origin: 'https://myform413.com' },
    body: JSON.stringify({ event: 'bogus' }),
  }), env);
  assert.equal(badUnknown.status, 400);

  const badJson = await worker.fetch(new Request('https://myform413.com/api/event', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Origin: 'https://myform413.com' },
    body: '{bad',
  }), env);
  assert.equal(badJson.status, 400);

  const badMethod = await worker.fetch(new Request('https://myform413.com/api/event', { method: 'GET' }), env);
  assert.equal(badMethod.status, 405);
});

test('POST /api/event uses ctx.waitUntil for non-blocking async persistence and swallows DB errors', async () => {
  const pending = [];
  const ctx = { waitUntil(p) { pending.push(p); } };
  const env = { DB: d1() };
  const res = await worker.fetch(new Request('https://myform413.com/api/event', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Origin: 'https://myform413.com' },
    body: JSON.stringify({ event: 'visit', page_path: '/' }),
  }), env, ctx);
  assert.equal(res.status, 202);
  assert.equal(pending.length, 1);
  await Promise.all(pending);
  const rows = await env.DB.prepare('SELECT COUNT(*) AS c FROM funnel_events').first();
  assert.equal(rows.c, 1);

  // Broken DB must still return 202 without crashing
  const brokenEnv = { DB: { prepare() { throw new Error('D1 down'); } } };
  const res2 = await worker.fetch(new Request('https://myform413.com/api/event', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Origin: 'https://myform413.com' },
    body: JSON.stringify({ event: 'visit', page_path: '/' }),
  }), brokenEnv);
  assert.equal(res2.status, 202);
});

test('0001_funnel_events.sql migration applies cleanly without altering orders table', () => {
  const db = new DatabaseSync(':memory:');
  db.exec(migrationSql);
  const tables = db.prepare("SELECT name FROM sqlite_master WHERE type='table'").all().map((r) => r.name);
  assert.deepEqual(tables, ['funnel_events']);
});

test('client funnel.js dispatches asynchronously outside checkout, handles emoji UTMs, and never throws', () => {
  const scheduled = [];
  const beacons = [];
  const listeners = {};
  const store = new Map();
  const emojiUtm = 'a'.repeat(127) + '🚀🔥';

  runInNewContext(clientScript, {
    location: { pathname: '/', search: '?utm_source=' + encodeURIComponent(emojiUtm) + '&secret=ignore' },
    document: {
      readyState: 'complete',
      referrer: 'https://google.com/search?q=sba+413',
      addEventListener(type, fn) { (listeners[type] ||= []).push(fn); },
    },
    localStorage: {
      getItem: (k) => store.has(k) ? store.get(k) : null,
      setItem: (k, v) => store.set(k, String(v)),
    },
    navigator: {
      sendBeacon(url, blob) { beacons.push({ url, blob }); return true; },
    },
    Blob: class FakeBlob { constructor(parts, opts) { this.text = parts.join(''); this.type = opts?.type; } },
    setTimeout(fn) { scheduled.push(fn); },
    URL,
    encodeURIComponent,
    decodeURIComponent,
  });

  // Visit is queued asynchronously (not synchronous)
  assert.equal(beacons.length, 0);
  assert.equal(scheduled.length, 1);
  scheduled.shift()();
  assert.equal(beacons.length, 1);
  assert.equal(beacons[0].url, '/api/event');
  const visitPayload = JSON.parse(beacons[0].blob.text);
  assert.equal(visitPayload.event, 'visit');
  assert.equal(visitPayload.source.referrer, 'https://google.com');
  assert.equal(Array.from(visitPayload.source.utm_source).length, 128);
  assert.ok(!visitPayload.source.landing_page.includes('secret=ignore'));

  // tool_use fires once on form input (even in free-launch mode)
  const inputTarget = { matches: (sel) => sel.includes('[data-g][data-k]') };
  for (const fn of listeners.input || []) fn({ target: inputTarget });
  for (const fn of listeners.input || []) fn({ target: inputTarget });
  assert.equal(scheduled.length, 1);
  scheduled.shift()();
  assert.equal(JSON.parse(beacons[1].blob.text).event, 'tool_use');

  // checkout_click fires outside checkout when #downloadBtn is in a checkout mode
  const dlBtn = { id: 'downloadBtn', dataset: { downloadMode: 'test-checkout' }, closest: () => dlBtn };
  for (const fn of listeners.click || []) fn({ target: dlBtn });
  assert.equal(scheduled.length, 1);
  scheduled.shift()();
  assert.equal(JSON.parse(beacons[2].blob.text).event, 'checkout_click');
  assert.equal(JSON.parse(beacons[2].blob.text).meta.mode, 'test-checkout');

  const liveBtn = { id: 'downloadBtn', dataset: { downloadMode: 'live-checkout' }, closest: () => liveBtn };
  for (const fn of listeners.click || []) fn({ target: liveBtn });
  assert.equal(scheduled.length, 1);
  scheduled.shift()();
  assert.equal(JSON.parse(beacons[3].blob.text).event, 'checkout_click');
  assert.equal(JSON.parse(beacons[3].blob.text).meta.mode, 'live-checkout');
});

function wait(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function loadLiveDownloadPage(downloadMode) {
  const html = fs.readFileSync(new URL('../../index.html', import.meta.url), 'utf8')
    .replace(/data-download-mode="[^"]+"/, `data-download-mode="${downloadMode}"`)
    .replace(/<script[\s\S]*?<\/script>/g, '');
  const events = [];
  const fetchUrls = [];
  const dom = new JSDOM(html, {
    url: 'https://myform413.com/',
    pretendToBeVisual: true,
    runScripts: 'dangerously',
  });
  const { window } = dom;
  window.scrollTo = () => {};
  window.navigator.sendBeacon = () => false;
  window.fetch = async (url, init = {}) => {
    fetchUrls.push(String(url));
    if (String(url) === '/api/event') {
      events.push(JSON.parse(init.body || '{}'));
      return { ok: true, json: async () => ({ ok: true }) };
    }
    return { ok: true, json: async () => ({ paid: false }), arrayBuffer: async () => new ArrayBuffer(0) };
  };

  for (const rel of ['../../app.js', '../../paywall.js', '../../funnel.js']) {
    const script = window.document.createElement('script');
    script.textContent = fs.readFileSync(new URL(rel, import.meta.url), 'utf8');
    window.document.body.appendChild(script);
  }
  window.document.dispatchEvent(new window.Event('DOMContentLoaded'));
  await wait(20);

  const btn = window.document.getElementById('downloadBtn');
  const step6 = window.document.querySelector('[data-step="6"]');
  if (step6) step6.hidden = false;
  return { window, btn, events, fetchUrls };
}

test('client funnel.js reports live-checkout download clicks through real DOM even when paywall stops capture propagation', async () => {
  for (const downloadMode of ['live-checkout', 'test-checkout']) {
    const page = await loadLiveDownloadPage(downloadMode);
    assert.equal(page.btn.dataset.downloadMode, downloadMode);
    assert.deepEqual(page.events.map((ev) => ev.event), ['visit']);

    // Same capture-phase interception paywall.js installs on #downloadBtn.
    page.btn.addEventListener('click', function (e) {
      e.stopImmediatePropagation();
      e.preventDefault();
    }, true);

    page.btn.dispatchEvent(new page.window.MouseEvent('click', { bubbles: true, cancelable: true }));
    await wait(40);

    const clickEvents = page.events.filter((ev) => ev.event === 'checkout_click');
    assert.equal(clickEvents.length, 1, downloadMode + ' should emit checkout_click');
    assert.equal(clickEvents[0].meta.mode, downloadMode);
    assert.equal(page.fetchUrls.includes('/api/checkout'), false);
    const panel = page.window.document.getElementById('paywall');
    assert.ok(panel, 'paywall panel should still open');
    assert.equal(panel.hidden, false);
  }
});

test('client funnel.js silently swallows sendBeacon/fetch/localStorage failures', () => {
  const scheduled = [];
  assert.doesNotThrow(() => {
    runInNewContext(clientScript, {
      location: { pathname: '/', search: '' },
      document: { readyState: 'complete', referrer: '', addEventListener() {} },
      localStorage: { getItem() { throw new Error('blocked'); }, setItem() { throw new Error('blocked'); } },
      navigator: { sendBeacon() { throw new Error('beacon fail'); } },
      Blob: class { constructor() {} },
      fetch() { return Promise.reject(new Error('network fail')); },
      setTimeout(fn) { scheduled.push(fn); },
      URL,
    });
    for (const fn of scheduled) fn();
  });
});

test('POST /api/event rejects missing or foreign Origin with 403 and rate-limits per IP with 429', async () => {
  const env = { DB: d1(), SITE_ORIGIN: 'https://myform413.com' };
  const post = (headers) => worker.fetch(new Request('https://myform413.com/api/event', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...headers },
    body: JSON.stringify({ event: 'visit', page_path: '/' }),
  }), env);

  assert.equal((await post({})).status, 403);
  assert.equal((await post({ Origin: 'https://evil.example.com' })).status, 403);
  assert.equal((await post({ Origin: 'https://www.myform413.com' })).status, 202);

  let last;
  for (let i = 0; i < 61; i++) {
    last = await post({ Origin: 'https://myform413.com', 'CF-Connecting-IP': '203.0.113.99' });
  }
  assert.equal(last.status, 429);
});
