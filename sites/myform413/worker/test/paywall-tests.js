import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import { createHash } from 'node:crypto';

const paywall = readFileSync(new URL('../../paywall.js', import.meta.url), 'utf8');
const html = readFileSync(new URL('../../index.html', import.meta.url), 'utf8');
const DRAFT = 'mf413.applicantDraft';
const ORDER_PREFIX = 'mf413.applicantOrders.';

function loadPage(storage, orders, fetch) {
  const listeners = {};
  const state = { personal: {} };
  const pay = { addEventListener(type, handler) { this.click = handler; } };
  const email = { value: 'a@example.com', focus() {} };
  const msg = { style: {} };
  const panel = { style: {}, querySelector(s) { return { '.pw-pay': pay, '.pw-email': email, '.pw-msg': msg }[s]; } };
  const nameField = { matches: () => true };
  let downloads = 0;
  const btn = {
    closest: () => ({ insertAdjacentElement() {} }),
    addEventListener(type, handler) { this.onClick = handler; },
    click() {
      let stopped = false;
      const result = this.onClick({ stopImmediatePropagation() { stopped = true; }, preventDefault() {} });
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
    document, state, location, window: { location }, crypto, fetch, TextEncoder,
    sessionStorage: { getItem: k => storage.get(k), setItem: (k, v) => storage.set(k, v), removeItem: k => storage.delete(k) },
    localStorage: { getItem: k => orders.get(k), setItem: (k, v) => orders.set(k, v) },
    refreshTotals() {}, showStep() {},
  });
  listeners.DOMContentLoaded();
  return {
    btn, pay, location, state,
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
    if (path === '/api/checkout') {
      checkout.push(JSON.parse(init.body));
      return { ok: true, json: async () => ({ orderId: 'order', checkoutUrl: 'https://checkout.example/path' }) };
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
  assert.equal(page.location.href, 'https://checkout.example/path');
  assert.deepEqual(Object.keys(checkout[0]).sort(), ['applicantHash', 'email', 'token']);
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
  assert.deepEqual(statusChecks, [paidApplicant]);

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
  assert.deepEqual(statusChecks, [paidApplicant, paidApplicant]);
  assert.equal(checkout.length, 1);
});
