import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';

const paywall = readFileSync(new URL('../../paywall.js', import.meta.url), 'utf8');
const html = readFileSync(new URL('../../index.html', import.meta.url), 'utf8');
const DRAFT = 'mf413.draft';
const flush = () => new Promise(resolve => setImmediate(resolve));

function loadPage(storage, fetch) {
  const listeners = {};
  const state = { personal: {} };
  const pay = { addEventListener(type, handler) { this.click = handler; } };
  const email = { value: 'a@example.com', focus() {} };
  const msg = { style: {} };
  const panel = { style: {}, querySelector(s) { return { '.pw-pay': pay, '.pw-email': email, '.pw-msg': msg }[s]; } };
  let downloads = 0;
  const btn = {
    closest: () => ({ insertAdjacentElement() {} }),
    addEventListener(type, handler) { this.onClick = handler; },
    click() {
      let stopped = false;
      this.onClick({ stopImmediatePropagation() { stopped = true; }, preventDefault() {} });
      if (!stopped) downloads++;
    },
  };
  const location = { search: '' };
  const document = {
    getElementById: () => btn,
    createElement: () => panel,
    querySelectorAll: () => [],
    addEventListener(type, handler) { listeners[type] = handler; },
  };
  runInNewContext(paywall, {
    document, state, location, window: { location }, crypto, fetch,
    sessionStorage: { getItem: k => storage.get(k), setItem: (k, v) => storage.set(k, v), removeItem: k => storage.delete(k) },
    refreshTotals() {}, showStep() {},
  });
  listeners.DOMContentLoaded();
  return {
    btn, pay, location, state,
    downloads: () => downloads,
    edit(name) { state.personal.name = name; listeners.input({ target: { matches: () => true } }); },
  };
}

test('paywall keeps the paid statement ID through corrections and reload, not a fresh tab', async () => {
  assert.match(html, /href="\/#start" target="_blank" rel="noopener">Start a new statement/);
  const storage = new Map();
  let paidForm;
  const checkout = [];
  const statusChecks = [];
  const fakeFetch = async (path, init) => {
    if (path === '/api/checkout') {
      checkout.push(JSON.parse(init.body));
      return { ok: true, json: async () => ({ orderId: 'order', checkoutUrl: 'https://checkout.example/path' }) };
    }
    const form = new URL(path, 'https://myform413.com').searchParams.get('form');
    statusChecks.push(form);
    return { json: async () => ({ paid: paidForm === form }) };
  };
  const page = loadPage(storage, fakeFetch);
  page.edit('Private answer');
  const draft = JSON.parse(storage.get(DRAFT));
  page.btn.click();
  await flush();
  assert.equal(page.downloads(), 0);
  page.pay.click();
  await flush();
  assert.equal(page.location.href, 'https://checkout.example/path');
  assert.deepEqual(Object.keys(checkout[0]).sort(), ['email', 'formId', 'token']);
  assert.equal(checkout[0].formId, draft.formId);

  paidForm = draft.formId;
  const returned = loadPage(storage, fakeFetch);
  await flush();
  assert.equal(returned.state.personal.name, 'Private answer');
  returned.edit('Corrected answer');
  returned.btn.click();
  returned.btn.click();
  assert.equal(returned.downloads(), 2);
  assert.equal(JSON.parse(storage.get(DRAFT)).formId, paidForm);
  assert.deepEqual(statusChecks, [paidForm]);

  const freshStorage = new Map();
  const fresh = loadPage(freshStorage, fakeFetch);
  fresh.edit('New statement');
  fresh.btn.click();
  await flush();
  assert.equal(fresh.downloads(), 0);
  assert.notEqual(JSON.parse(freshStorage.get(DRAFT)).formId, paidForm);
  assert.deepEqual(statusChecks, [paidForm]);
});
