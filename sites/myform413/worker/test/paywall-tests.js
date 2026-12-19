import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import { createHash } from 'node:crypto';

const paywall = readFileSync(new URL('../../paywall.js', import.meta.url), 'utf8');
const html = readFileSync(new URL('../../index.html', import.meta.url), 'utf8');
const DRAFT = 'mf413.applicantDraft';
const ORDER_PREFIX = 'mf413.applicantOrders.';

function loadPage(storage, orders, fetch, downloadMode = 'test-checkout', now = Date.now) {
  const listeners = {};
  const state = { personal: {} };
  const pay = { addEventListener(type, handler) { this.click = handler; } };
  const restore = { addEventListener(type, handler) { this.click = handler; } };
  const code = {};
  const issued = {};
  const continueButton = {};
  const email = { value: 'a@example.com', focus() {} };
  const msg = { style: {} };
  const next = { hidden: true };
  const panel = { style: {}, querySelector(s) {
    return { '.pw-pay': pay, '.pw-email': email, '.pw-msg': msg, '.pw-recovery': code,
      '.pw-restore': restore, '.pw-issued-code': issued, '.pw-continue': continueButton, '.pw-next': next }[s];
  } };
  const nameField = { matches: () => true };
  let downloads = 0;
  const btn = {
    dataset: { downloadMode },
    closest: () => ({ insertAdjacentElement() {} }),
    addEventListener(type, handler) { this.onClick = handler; },
    click() {
      let stopped = false;
      const result = this.onClick?.({ stopImmediatePropagation() { stopped = true; }, preventDefault() {} });
      if (!stopped) downloads++;
      return result;
    },
  };
  const location = { search: '' };
  const document = {
    getElementById: () => btn,
    createElement: () => panel,
    querySelector: () => nameField,
    querySelectorAll: () => [],
    addEventListener(type, handler) { listeners[type] = handler; },
  };
  runInNewContext(paywall, {
    document, state, location, window: { location }, crypto, fetch, TextEncoder, Date: { now },
    sessionStorage: { getItem: k => storage.get(k), setItem: (k, v) => storage.set(k, v), removeItem: k => storage.delete(k) },
    localStorage: { getItem: k => orders.get(k), setItem: (k, v) => orders.set(k, v) },
    refreshTotals() {}, showStep() {},
  });
  listeners.DOMContentLoaded();
  return {
    btn, pay, location, state, code, issued, continueButton, restore, email, next, panel,
    downloads: () => downloads,
    edit(name) { state.personal.name = name; listeners.input({ target: nameField }); },
  };
}

test('paywall permits free re-download by the same normalized applicant name, not a different name', async () => {
  assert.match(html, /href="\/#start" target="_blank" rel="noopener">Start a new statement/);
  assert.match(html, /Launch offer: downloads are free while we launch\./);
  const storage = new Map();
  const orders = new Map();
  let paidApplicant;
  const checkout = [];
  const statusChecks = [];
  const fakeFetch = async (path, init) => {
    if (path === '/api/event') {
      return { ok: true, json: async () => ({ ok: true, id: 'ev_test' }) };
    }
    if (path === '/api/checkout') {
      checkout.push(JSON.parse(init.body));
      return { ok: true, json: async () => ({
        orderId: 'order', checkoutUrl: 'https://checkout.example/path', expiresAt: Date.now() + 60_000,
      }) };
    }
    const applicant = new URL(path, 'https://myform413.com').searchParams.get('applicant');
    statusChecks.push(applicant);
    return { json: async () => ({ paid: paidApplicant === applicant }) };
  };
  const page = loadPage(storage, orders, fakeFetch);
  page.edit('  First   Applicant  ');
  await page.btn.click();
  assert.equal(page.downloads(), 0);
  await page.pay.click();
  assert.equal(page.issued.value, checkout[0].token);
  assert.equal(page.location.href, undefined);
  page.continueButton.onclick();
  assert.equal(page.location.href, 'https://checkout.example/path');
  assert.deepEqual(Object.keys(checkout[0]).sort(), ['applicantHash', 'email', 'source', 'token']);
  paidApplicant = createHash('sha256').update('first applicant').digest('hex');
  assert.equal(checkout[0].applicantHash, paidApplicant);
  assert.ok(orders.has(ORDER_PREFIX + paidApplicant));

  storage.delete('mf413.waiting');
  const returned = loadPage(storage, orders, fakeFetch);
  assert.equal(returned.state.personal.name, '  First   Applicant  ');
  returned.edit('FIRST APPLICANT');
  await returned.btn.click();
  await returned.btn.click();
  assert.equal(returned.downloads(), 2);
  assert.equal(JSON.parse(storage.get(DRAFT)).personal.name, 'FIRST APPLICANT');
  assert.deepEqual(statusChecks, [paidApplicant, paidApplicant]);

  returned.edit('Different Applicant');
  await returned.btn.click();
  assert.equal(returned.downloads(), 2);

  const freshStorage = new Map();
  const fresh = loadPage(freshStorage, orders, fakeFetch);
  fresh.edit('Different Applicant');
  await fresh.btn.click();
  assert.equal(fresh.downloads(), 0);
  fresh.edit('First Applicant');
  await fresh.btn.click();
  assert.equal(fresh.downloads(), 1);
  assert.deepEqual(statusChecks, [paidApplicant, paidApplicant, paidApplicant]);
  assert.equal(checkout.length, 1);
});

test('refresh after Prepare resumes the same unexpired checkout without another create request', async () => {
  const storage = new Map();
  const orders = new Map();
  const checkoutRequests = [];
  const checkoutUrl = 'https://checkout.example/prepared';
  let expiresAt = 2000;
  let time = 1000;
  const now = () => time;
  const fakeFetch = async (url, init) => {
    if (url !== '/api/checkout') return { json: async () => ({ paid: false }) };
    checkoutRequests.push(JSON.parse(init.body));
    return { ok: true, json: async () => ({ orderId: 'order', checkoutUrl, expiresAt }) };
  };
  const original = loadPage(storage, orders, fakeFetch, 'test-checkout', now);
  original.edit('  First   Applicant ');
  original.email.value = 'buyer@example.com';
  await original.btn.click();
  await original.pay.click();
  assert.equal(original.location.href, undefined);

  const refreshed = loadPage(storage, orders, fakeFetch, 'test-checkout', now);
  await refreshed.btn.click();
  assert.equal(refreshed.next.hidden, false);
  assert.equal(refreshed.pay.disabled, true);
  assert.equal(refreshed.issued.value, original.issued.value);
  assert.equal(refreshed.email.value, 'buyer@example.com');
  refreshed.continueButton.onclick();
  assert.equal(refreshed.location.href, checkoutUrl);
  assert.equal(checkoutRequests.length, 1);
  storage.delete('mf413.waiting');

  refreshed.edit('Different Applicant');
  await refreshed.btn.click();
  assert.equal(refreshed.next.hidden, true);
  assert.equal(refreshed.continueButton.onclick, null);

  refreshed.edit('FIRST APPLICANT');
  await refreshed.btn.click();
  time = expiresAt + 1;
  refreshed.location.href = undefined;
  refreshed.continueButton.onclick();
  assert.equal(refreshed.next.hidden, true);
  assert.equal(refreshed.pay.disabled, false);
  assert.equal(refreshed.location.href, undefined);
  const expired = loadPage(storage, orders, fakeFetch, 'test-checkout', now);
  await expired.btn.click();
  assert.equal(expired.next.hidden, true);
  assert.equal(checkoutRequests.length, 1);
  expiresAt = time + 1000;
  await expired.pay.click();
  assert.equal(expired.next.hidden, false);
  assert.equal(checkoutRequests.length, 2);
});

test('the published launch setting bypasses the paywall, makes no payment requests, and still reports funnel events', async () => {
  const mode = html.match(/id="downloadBtn" data-download-mode="([^"]+)"/)[1];
  const events = [];
  const page = loadPage(new Map(), new Map(), async (url, init) => {
    if (url === '/api/event') {
      events.push(JSON.parse(init.body).event);
      return { ok: true, json: async () => ({ ok: true }) };
    }
    assert.fail('launch requests no payment API: ' + url);
  }, mode);
  page.edit('Free Launch User');
  await page.btn.click();
  assert.equal(page.downloads(), 1);
  assert.equal(page.pay.click, undefined);
  assert.deepEqual(events, ['visit', 'tool_use']);
});

test('pricing and the gated checkout panel disclose wallet acceptance', () => {
  assert.match(html, /<div class="pricecard">[\s\S]*?When paid checkout is enabled:[^<]+Apple Pay \/ Google Pay accepted/);
  const page = loadPage(new Map(), new Map(), () => assert.fail('rendering makes no payment requests'));
  assert.match(page.panel.innerHTML, /Apple Pay \/ Google Pay accepted/);
});

test('a new browser can restore the paid download with the original email, applicant and private code', async () => {
  const applicantHash = createHash('sha256').update('first applicant').digest('hex');
  const recoveryCode = 'a'.repeat(64);
  const calls = [];
  const page = loadPage(new Map(), new Map(), async (url, init) => {
    calls.push(url);
    if (url === '/api/recover') {
      assert.deepEqual(JSON.parse(init.body), { email: 'a@example.com', applicantHash, recoveryCode });
      return { ok: true, json: async () => ({ orderId: 'order' }) };
    }
    assert.equal(new URL(url, 'https://myform413.com').searchParams.get('applicant'), applicantHash);
    assert.ok(!url.includes(recoveryCode));
    assert.equal(init.headers.Authorization, 'Bearer ' + recoveryCode);
    return { json: async () => ({ paid: true }) };
  });
  page.edit('First Applicant');
  await page.btn.click();
  assert.equal(page.downloads(), 0);
  page.code.value = recoveryCode;
  await page.restore.click();
  await page.btn.click();
  assert.equal(page.downloads(), 1);
  const payCalls = calls.filter(c => c !== '/api/event');
  assert.equal(payCalls.length, 3);
  assert.equal(payCalls[0], '/api/recover');
});

test('a refunded order blocks re-downloads even in a tab that already downloaded the PDF', async () => {
  const applicantHash = createHash('sha256').update('first applicant').digest('hex');
  const orders = new Map([[ORDER_PREFIX + applicantHash, JSON.stringify([{ orderId: 'order', token: 'token' }])]]);
  let paid = true;
  const page = loadPage(new Map(), orders, async () => ({ json: async () => ({ paid }) }));
  page.edit('First Applicant');
  await page.btn.click();
  assert.equal(page.downloads(), 1);
  paid = false;
  await page.btn.click();
  assert.equal(page.downloads(), 1);
});

test('an unexpired refunded checkout is discarded even if the tab never observed payment', async () => {
  const storage = new Map();
  const orders = new Map();
  let checkoutCount = 0;
  let refunded = false;
  const page = loadPage(storage, orders, async (url) => {
    if (url === '/api/checkout') {
      const orderId = `order${++checkoutCount}`;
      return { ok: true, json: async () => ({
        orderId, checkoutUrl: `https://checkout.example/${orderId}`, expiresAt: 2000,
      }) };
    }
    const orderId = new URL(url, 'https://myform413.com').searchParams.get('order');
    return { json: async () => ({ paid: false, refunded: refunded && orderId === 'order1' }) };
  }, 'test-checkout', () => 1000);
  page.edit('First Applicant');
  await page.btn.click();
  await page.pay.click();
  assert.equal(page.next.hidden, false);
  assert.equal(page.pay.disabled, true);

  refunded = true;
  await page.btn.click();
  assert.equal(page.downloads(), 0);
  assert.equal(page.next.hidden, true);
  assert.equal(page.pay.disabled, false);
  assert.equal(page.continueButton.onclick, null);

  await page.pay.click();
  assert.equal(checkoutCount, 2);
  await page.btn.click();
  assert.equal(page.next.hidden, false);
  page.continueButton.onclick();
  assert.equal(page.location.href, 'https://checkout.example/order2');
});
