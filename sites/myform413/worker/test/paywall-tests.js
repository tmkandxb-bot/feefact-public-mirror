import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import { createHash } from 'node:crypto';

const paywall = readFileSync(new URL('../../paywall.js', import.meta.url), 'utf8');
const html = readFileSync(new URL('../../index.html', import.meta.url), 'utf8');
const privacy = readFileSync(new URL('../../privacy/index.html', import.meta.url), 'utf8');
const DRAFT = 'mf413.applicantDraft';
const DRAFT_CLEAR = 'mf413.draftCleared';
const CHECKOUT_DRAFT = 'mf413.checkoutDraft';
const ORDER_PREFIX = 'mf413.applicantOrders.';

function loadPage(storage, orders, fetch, downloadMode = 'test-checkout', now = Date.now, search = '') {
  const listeners = {};
  const windowListeners = {};
  const timers = new Map();
  let nextTimer = 0;
  let step = 1;
  const state = { personal: {}, assets: {}, notes: [{}] };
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
  function field(dataset) {
    return { dataset, value: '', matches: () => true, dispatchEvent(event) { dispatch(event.type, this); } };
  }
  const fields = {
    name: field({ g: 'personal', k: 'name' }),
    ssn: field({ g: 'personal', k: 'ssn' }),
    cash: field({ g: 'assets', k: 'cash' }),
    holder: field({ arr: 'notes', idx: '0', k: 'holder' }),
  };
  function dispatch(type, target) {
    for (const handler of listeners[type] || []) handler({ target });
  }
  const draftStatus = {};
  const clearDraft = { addEventListener(type, handler) { this.click = handler; } };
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
  const location = { search, href: search ? 'https://myform413.com/' + search + '#start' : undefined };
  const document = {
    getElementById: id => ({ downloadBtn: btn, draftStatus, clearDraft }[id]),
    createElement: () => panel,
    querySelector: () => fields.name,
    querySelectorAll: () => Object.values(fields),
    addEventListener(type, handler) { (listeners[type] ||= []).push(handler); },
  };
  document.addEventListener('input', ({ target: { dataset, value } }) => {
    const group = dataset.arr ? state[dataset.arr][dataset.idx] : state[dataset.g];
    group[dataset.k] = value;
  });
  const localStorage = { getItem: k => orders.get(k), setItem: (k, v) => orders.set(k, v), removeItem: k => orders.delete(k) };
  runInNewContext(paywall, {
    document, state, location, crypto, fetch, TextEncoder, Date: { now }, Event, URL,
    window: { location, addEventListener(type, handler) { windowListeners[type] = handler; } },
    history: { replaceState(_state, _title, path) { location.search = new URL(path, 'https://myform413.com').search; } },
    setTimeout(handler) { timers.set(++nextTimer, handler); return nextTimer; },
    clearTimeout: id => timers.delete(id),
    sessionStorage: { getItem: k => storage.get(k), setItem: (k, v) => storage.set(k, v), removeItem: k => storage.delete(k) },
    localStorage,
    refreshTotals() {}, showStep(n) { step = n; },
  });
  dispatch('DOMContentLoaded');
  return {
    btn, pay, location, state, code, issued, continueButton, restore, email, next, panel, fields, clearDraft, draftStatus,
    downloads: () => downloads,
    step: () => step,
    flushTimers() { for (const handler of [...timers.values()]) handler(); },
    close() { windowListeners.pagehide(); },
    storageChanged(key, oldValue) { windowListeners.storage({ key, oldValue, newValue: orders.get(key) ?? null, storageArea: localStorage }); },
    edit(value, key = 'name') { fields[key].value = value; dispatch('input', fields[key]); },
  };
}

test('paywall permits free re-download by the same normalized applicant name, not a different name', async () => {
  assert.match(html, /href="\/\?new-statement=1#start" target="_blank" rel="noopener">Start a new statement/);
  assert.match(html, /id="downloadBtn" data-download-mode="live-checkout"/);
  assert.doesNotMatch(html, /Launch offer: downloads are free while we launch\./);
  assert.doesNotMatch(html, /data-download-mode="free-launch"/);
  const storage = new Map();
  const orders = new Map();
  let paidApplicant;
  const checkout = [];
  const statusChecks = [];
  const fakeFetch = async (path, init) => {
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
  returned.flushTimers();
  assert.equal(JSON.parse(orders.get(DRAFT)).personal.name, 'FIRST APPLICANT');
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

test('the published live-checkout setting keeps the paywall and intercepts unpaid downloads', async () => {
  const mode = html.match(/id="downloadBtn" data-download-mode="([^"]+)"/)[1];
  assert.equal(mode, 'live-checkout');
  const page = loadPage(new Map(), new Map(), async () => ({ json: async () => ({ paid: false }) }), mode);
  page.edit('First Applicant');
  await page.btn.click();
  assert.equal(page.downloads(), 0);
  assert.equal(typeof page.pay.click, 'function');
  assert.equal(page.panel.hidden, false);
});

test('pricing and the gated checkout panel keep the published download prices', () => {
  assert.match(html, /<div class="pricecard">[\s\S]*?\$29 <span>per statement<\/span>/);
  assert.match(html, /Your first statement: <b>\$19<\/b>/);
  const page = loadPage(new Map(), new Map(), () => assert.fail('rendering makes no payment requests'), 'live-checkout');
  assert.match(page.panel.innerHTML, /Downloading your completed Form 413 is \$29 — \$19 for your first statement/);
});

test('a returning checkout does not load another applicant’s shared draft or overwrite it with a stale snapshot', async () => {
  const checkoutTab = new Map();
  const local = new Map();
  const applicant = createHash('sha256').update('checkout applicant').digest('hex');
  const checkedApplicants = [];
  const fetch = async (path) => {
    if (path === '/api/checkout') return { ok: true, json: async () => ({
      orderId: 'order', checkoutUrl: 'https://checkout.example/path', expiresAt: Date.now() + 60_000,
    }) };
    checkedApplicants.push(new URL(path, 'https://myform413.com').searchParams.get('applicant'));
    return { json: async () => ({ paid: true }) };
  };
  const original = loadPage(checkoutTab, local, fetch);
  original.edit('Checkout Applicant');
  original.edit('test-ssn', 'ssn');
  await original.btn.click();
  await original.pay.click();
  original.continueButton.onclick();
  assert.equal(original.location.href, 'https://checkout.example/path');
  assert.equal(JSON.parse(checkoutTab.get(CHECKOUT_DRAFT)).personal.ssn, undefined);

  const otherTab = loadPage(new Map(), local, fetch, 'free-launch');
  otherTab.edit('Other Applicant');
  otherTab.flushTimers();
  const returned = loadPage(checkoutTab, local, fetch);
  assert.equal(returned.fields.name.value, '');
  assert.equal(returned.step(), 1);
  assert.deepEqual(checkedApplicants, []);
  returned.edit('Checkout Applicant');
  await returned.btn.click();
  assert.deepEqual(checkedApplicants, [applicant]);
  assert.equal(returned.downloads(), 1);
  returned.flushTimers();
  assert.equal(JSON.parse(local.get(DRAFT)).personal.name, 'Other Applicant');
  assert.equal(loadPage(checkoutTab, local, fetch).fields.name.value, 'Other Applicant');
  returned.clearDraft.click();
  assert.equal(checkoutTab.has(CHECKOUT_DRAFT), false);
});

test('a returning snapshot is discarded when its observed revision has been replaced and cleared', async () => {
  const session = new Map();
  const local = new Map();
  const fetch = async (path) => ({
    ok: true,
    json: async () => path === '/api/checkout'
      ? { orderId: 'order', checkoutUrl: 'https://checkout.example/path', expiresAt: Date.now() + 60_000 }
      : { paid: true },
  });
  const original = loadPage(session, local, fetch);
  original.edit('Checkout Applicant');
  original.edit('100', 'cash');
  await original.btn.click();
  await original.pay.click();
  original.continueButton.onclick();
  assert.equal(original.location.href, 'https://checkout.example/path');

  const otherTab = loadPage(new Map(), local, fetch, 'free-launch', Date.now, '?new-statement=1');
  otherTab.edit('Other Applicant');
  otherTab.flushTimers();
  otherTab.clearDraft.click();
  assert.equal(local.has(DRAFT), false);

  const returned = loadPage(session, local, fetch);
  assert.equal(returned.fields.name.value, '');
  assert.equal(returned.fields.cash.value, '');
  assert.equal(returned.step(), 1);
  returned.edit('Checkout Applicant');
  await returned.btn.click();
  assert.equal(returned.downloads(), 1);
});

test('clear during checkout invalidates the returning draft but leaves its order available', async () => {
  const session = new Map();
  const local = new Map();
  const hash = createHash('sha256').update('checkout applicant').digest('hex');
  const requests = [];
  const fetch = async (path) => {
    requests.push(path);
    return { ok: true, json: async () => path === '/api/checkout'
      ? { orderId: 'order', checkoutUrl: 'https://checkout.example/path', expiresAt: Date.now() + 60_000 }
      : { paid: true } };
  };
  const original = loadPage(session, local, fetch);
  original.edit('Checkout Applicant');
  original.edit('100', 'cash');
  await original.btn.click();
  await original.pay.click();
  original.continueButton.onclick();
  assert.equal(original.location.href, 'https://checkout.example/path');

  const otherTab = loadPage(new Map(), local, fetch, 'free-launch');
  assert.equal(otherTab.fields.name.value, 'Checkout Applicant');
  otherTab.clearDraft.click();

  const returned = loadPage(session, local, fetch);
  assert.equal(session.has(CHECKOUT_DRAFT), false);
  assert.equal(returned.fields.name.value, '');
  assert.equal(returned.fields.cash.value, '');
  assert.deepEqual(requests, ['/api/checkout']);
  returned.edit('200', 'cash');
  returned.flushTimers();
  assert.equal(JSON.parse(local.get(DRAFT)).personal.name, undefined);

  returned.edit('Checkout Applicant');
  await returned.btn.click();
  assert.equal(returned.downloads(), 1);
  assert.deepEqual(requests, ['/api/checkout', '/api/order-status?order=order&applicant=' + hash]);
});

test('a failed autosave write does not block preparing or continuing checkout', async () => {
  const session = new Map();
  const local = new Map();
  let writesRejected = 0;
  local.set = (key, value) => {
    if (key === DRAFT) {
      writesRejected++;
      throw new Error('Storage quota exceeded');
    }
    return Map.prototype.set.call(local, key, value);
  };
  const checkoutUrl = 'https://checkout.example/path';
  const page = loadPage(session, local, async (path) => {
    assert.equal(path, '/api/checkout');
    return { ok: true, json: async () => ({ orderId: 'order', checkoutUrl, expiresAt: Date.now() + 60_000 }) };
  });
  page.edit('Checkout Applicant');
  page.flushTimers();
  assert.equal(writesRejected, 1);
  await page.btn.click();
  await page.pay.click();
  assert.equal(page.next.hidden, false);
  page.continueButton.onclick();
  assert.equal(page.location.href, checkoutUrl);
  assert.equal(JSON.parse(session.get(CHECKOUT_DRAFT)).personal.name, 'Checkout Applicant');
});

test('rejecting an invalid checkout email does not overwrite the shared draft', async () => {
  const local = new Map([[DRAFT, JSON.stringify({ personal: { name: 'Checkout Applicant' } })]]);
  const page = loadPage(new Map(), local, () => assert.fail('invalid email must not start checkout'));
  const newer = JSON.stringify({ personal: { name: 'Another Applicant' } });
  local.set(DRAFT, newer);
  await page.btn.click();
  page.email.value = 'invalid';
  await page.pay.click();
  assert.equal(local.get(DRAFT), newer);
  assert.equal(page.next.hidden, true);
});

test('the launch wizard autosaves answers and schedules, excludes SSN, and clears the draft', () => {
  assert.match(html, /id="draftStatus"[^>]*>Autosaved in this browser on this device only — never uploaded\./);
  assert.match(html, /id="clearDraft">Clear saved data/);
  const local = new Map([[ORDER_PREFIX + 'existing', '[]']]);
  const open = () => loadPage(new Map(), local, () => assert.fail('draft makes no requests'), 'free-launch');
  const page = open();
  page.edit('Test Applicant');
  page.edit('100', 'cash');
  page.edit('Test Noteholder', 'holder');
  page.edit('test-ssn', 'ssn');
  assert.equal(local.has(DRAFT), false);
  page.close();
  assert.equal(JSON.parse(local.get(DRAFT)).personal.ssn, undefined);

  const reopened = open();
  assert.equal(reopened.fields.name.value, 'Test Applicant');
  assert.equal(reopened.fields.cash.value, '100');
  assert.equal(reopened.state.assets.cash, '100');
  assert.equal(reopened.fields.holder.value, 'Test Noteholder');
  assert.equal(reopened.state.notes[0].holder, 'Test Noteholder');
  assert.equal(reopened.fields.ssn.value, '');
  reopened.edit('another test-ssn', 'ssn');
  reopened.edit('200', 'cash');
  reopened.clearDraft.click();
  reopened.close();
  reopened.flushTimers();
  assert.equal(local.has(DRAFT), false);
  assert.equal(local.get(ORDER_PREFIX + 'existing'), '[]');
  assert.equal(reopened.step(), 1);
  assert.ok(Object.values(reopened.fields).every(field => field.value === ''));
  assert.equal(reopened.state.assets.cash, undefined);
  assert.equal(reopened.state.notes[0].holder, undefined);
  assert.equal(reopened.state.personal.ssn, undefined);
  assert.equal(open().fields.name.value, '');
});

test('a new statement starts blank without clearing the existing draft before editing', () => {
  const local = new Map([[DRAFT, JSON.stringify({ personal: { name: 'Existing Applicant' } })]]);
  const page = loadPage(new Map(), local, () => {}, 'free-launch', Date.now, '?new-statement=1');
  assert.equal(page.fields.name.value, '');
  assert.equal(JSON.parse(local.get(DRAFT)).personal.name, 'Existing Applicant');
  page.edit('New Applicant');
  page.flushTimers();
  assert.equal(page.location.search, '');
  assert.equal(JSON.parse(local.get(DRAFT)).personal.name, 'New Applicant');
});

test('clearing a draft in one tab prevents another tab from rewriting old answers', () => {
  const local = new Map();
  const open = () => loadPage(new Map(), local, () => {}, 'free-launch');
  const first = open();
  first.edit('Old Applicant');
  first.flushTimers();
  const second = open();
  const third = open();
  second.edit('100', 'cash');
  first.clearDraft.click();
  second.close();
  assert.equal(local.has(DRAFT), false);
  assert.equal(second.fields.name.value, '');

  third.storageChanged(DRAFT_CLEAR);
  third.edit('200', 'cash');
  third.flushTimers();
  assert.equal(open().fields.name.value, '');
  assert.equal(open().fields.cash.value, '200');
});

test('clearing removes the saved draft even when the clear marker write hits quota', () => {
  const local = new Map();
  local.set = (key, value) => {
    if (key === DRAFT_CLEAR) throw new Error('Storage quota exceeded');
    return Map.prototype.set.call(local, key, value);
  };
  const open = () => loadPage(new Map(), local, () => {}, 'free-launch');
  const page = open();
  page.edit('Old Applicant');
  page.flushTimers();
  assert.equal(open().fields.name.value, 'Old Applicant');

  page.clearDraft.click();
  assert.equal(local.has(DRAFT), false);
  assert.equal(page.fields.name.value, '');
  assert.equal(open().fields.name.value, '');
  assert.equal(page.draftStatus.textContent, 'Saved form data cleared from this browser.');
});

test('a quota error writing the clear marker cannot resurrect the deleted draft', async () => {
  const session = new Map();
  const local = new Map();
  local.set = (key, value) => {
    if (key === DRAFT_CLEAR) throw new Error('Storage quota exceeded');
    return Map.prototype.set.call(local, key, value);
  };
  const fetch = async (path) => ({
    ok: true,
    json: async () => path === '/api/checkout'
      ? { orderId: 'order', checkoutUrl: 'https://checkout.example/path', expiresAt: Date.now() + 60_000 }
      : { paid: true },
  });
  const checkout = loadPage(session, local, fetch);
  checkout.edit('Old Applicant');
  await checkout.btn.click();
  await checkout.pay.click();
  checkout.continueButton.onclick();
  assert.equal(checkout.location.href, 'https://checkout.example/path');

  const open = () => loadPage(new Map(), local, fetch, 'free-launch');
  const clearingTab = open();
  const staleTab = open();
  const closingTab = open();
  assert.equal(staleTab.fields.name.value, 'Old Applicant');
  closingTab.edit('50', 'cash');
  const deletedDraft = local.get(DRAFT);
  clearingTab.clearDraft.click();
  assert.equal(local.has(DRAFT_CLEAR), false);
  assert.equal(local.has(DRAFT), false);

  const returned = loadPage(session, local, fetch);
  staleTab.storageChanged(DRAFT, deletedDraft);
  closingTab.close();
  assert.equal(local.has(DRAFT), false);

  staleTab.edit('100', 'cash');
  staleTab.flushTimers();
  assert.equal(open().fields.name.value, '');
  assert.equal(open().fields.cash.value, '100');

  assert.equal(session.has(CHECKOUT_DRAFT), false);
  returned.edit('200', 'cash');
  returned.flushTimers();
  assert.equal(open().fields.name.value, '');
  assert.equal(open().fields.cash.value, '100');
});

for (const markerFails of [false, true]) {
  for (const action of ['save another revision', 'clear and save a replacement']) {
    test(`${action} with marker writes ${markerFails ? 'rejected' : 'allowed'} blocks stale edits and checkout snapshots`, async () => {
      const session = new Map();
      const local = new Map();
      let markerAttempts = 0;
      local.set = (key, value) => {
        if (key === DRAFT_CLEAR) {
          markerAttempts++;
          if (markerFails) throw new Error('Storage quota exceeded');
        }
        return Map.prototype.set.call(local, key, value);
      };
      const fetch = async (path) => ({
        ok: true,
        json: async () => path === '/api/checkout'
          ? { orderId: 'order', checkoutUrl: 'https://checkout.example/path', expiresAt: Date.now() + 60_000 }
          : { paid: true },
      });
      const checkout = loadPage(session, local, fetch);
      checkout.edit('Checkout Applicant');
      await checkout.btn.click();
      await checkout.pay.click();
      checkout.continueButton.onclick();
      assert.equal(checkout.location.href, 'https://checkout.example/path');

      const open = () => loadPage(new Map(), local, fetch, 'free-launch');
      const writer = open();
      const stale = open();
      const before = JSON.parse(local.get(DRAFT));
      if (action.startsWith('clear')) writer.clearDraft.click();
      writer.edit('New Applicant');
      writer.flushTimers();
      const latest = local.get(DRAFT);
      const after = JSON.parse(latest);
      assert.equal(after.personal.name, 'New Applicant');
      assert.notEqual(after.draftRevision, before.draftRevision);
      assert.equal(after.statementId === before.statementId, action === 'save another revision');
      assert.equal(markerAttempts, action.startsWith('clear') ? 1 : 0);

      stale.edit('100', 'cash');
      stale.flushTimers();
      assert.equal(local.get(DRAFT), latest);

      const returning = loadPage(session, local, fetch);
      assert.equal(session.has(CHECKOUT_DRAFT), false);
      assert.equal(returning.fields.name.value, '');
      returning.edit('200', 'cash');
      returning.flushTimers();
      assert.equal(local.get(DRAFT), latest);
      returning.edit('Checkout Applicant');
      await returning.btn.click();
      assert.equal(returning.downloads(), 1);
    });
  }
}

test('clearing the shared draft preserves an independent new statement without saving it again', () => {
  const local = new Map();
  const openNew = () => loadPage(new Map(), local, () => {}, 'free-launch', Date.now, '?new-statement=1');
  const first = loadPage(new Map(), local, () => {}, 'free-launch');
  first.edit('Old Applicant');
  first.flushTimers();

  const independent = openNew();
  independent.edit('New Applicant');
  independent.flushTimers();
  assert.equal(independent.location.search, '');
  independent.edit('100', 'cash');
  const pending = openNew();
  pending.edit('Another New Applicant');
  first.clearDraft.click();
  independent.storageChanged(DRAFT_CLEAR);
  independent.flushTimers();
  pending.close();
  assert.equal(independent.fields.name.value, 'New Applicant');
  assert.equal(independent.fields.cash.value, '100');
  assert.equal(pending.fields.name.value, 'Another New Applicant');
  assert.equal(local.has(DRAFT), false);
});

test('an independent new statement can autosave its next edit after another statement is cleared', () => {
  const local = new Map();
  const open = (search = '') => loadPage(new Map(), local, () => {}, 'free-launch', Date.now, search);
  const original = open();
  original.edit('Old Applicant');
  original.flushTimers();

  const independent = open('?new-statement=1');
  independent.edit('New Applicant');
  independent.flushTimers();

  original.clearDraft.click();
  independent.storageChanged(DRAFT_CLEAR);
  assert.equal(independent.fields.name.value, 'New Applicant');
  assert.equal(local.has(DRAFT), false);

  independent.edit('200', 'cash');
  independent.flushTimers();
  assert.equal(independent.fields.name.value, 'New Applicant');
  const reopened = open();
  assert.equal(reopened.fields.name.value, 'New Applicant');
  assert.equal(reopened.fields.cash.value, '200');
});

test('clearing a restored new statement prevents its originating tab from saving old answers again', () => {
  const local = new Map();
  const open = (search = '') => loadPage(new Map(), local, () => {}, 'free-launch', Date.now, search);
  const original = open('?new-statement=1');
  original.edit('Old Applicant');
  original.edit('100', 'cash');
  original.flushTimers();
  const restored = open();
  assert.equal(restored.fields.name.value, 'Old Applicant');
  assert.equal(restored.fields.cash.value, '100');

  original.edit('Unsaved Name');
  restored.clearDraft.click();
  original.storageChanged(DRAFT_CLEAR);
  original.edit('200', 'cash');
  original.flushTimers();

  const reopened = open();
  assert.equal(reopened.fields.name.value, '');
  assert.equal(reopened.fields.cash.value, '200');
});

test('a legacy checkout draft moves to local storage without the SSN', () => {
  const session = new Map([[DRAFT, JSON.stringify({ personal: { name: 'Legacy Applicant', ssn: 'test-ssn' } })]]);
  const local = new Map();
  const page = loadPage(session, local, () => {});
  assert.equal(page.fields.name.value, 'Legacy Applicant');
  assert.equal(page.fields.ssn.value, '');
  assert.equal(session.has(DRAFT), false);
  assert.deepEqual(JSON.parse(local.get(DRAFT)).personal, { name: 'Legacy Applicant' });
});

test('a legacy draft is retained if the browser rejects the migration write', () => {
  const raw = JSON.stringify({ personal: { name: 'Legacy Applicant', ssn: 'test-ssn' } });
  const session = new Map([[DRAFT, raw]]);
  const local = new Map();
  local.set = () => { throw new Error('Storage quota exceeded'); };
  const page = loadPage(session, local, () => {});
  assert.equal(page.fields.name.value, 'Legacy Applicant');
  assert.equal(local.has(DRAFT), false);
  assert.deepEqual(JSON.parse(session.get(DRAFT)), { personal: { name: 'Legacy Applicant' } });
});

test('a legacy draft does not overwrite an existing shared draft on reload', () => {
  const legacy = JSON.stringify({ personal: { name: 'Legacy Applicant', ssn: 'test-ssn' } });
  const shared = JSON.stringify({ personal: { name: 'Shared Applicant' } });
  const session = new Map([[DRAFT, legacy]]);
  const local = new Map([[DRAFT, shared]]);
  const page = loadPage(session, local, () => {});
  assert.equal(page.fields.name.value, 'Shared Applicant');
  assert.equal(local.get(DRAFT), shared);
  assert.deepEqual(JSON.parse(session.get(DRAFT)), { personal: { name: 'Legacy Applicant' } });

  session.set('mf413.waiting', '1');
  const returned = loadPage(session, local, () => {});
  assert.equal(returned.fields.name.value, 'Legacy Applicant');
  assert.equal(returned.step(), 6);
  assert.equal(local.get(DRAFT), shared);
});

test('a shared draft seeded with an SSN is stripped on load and still autosaves', () => {
  const local = new Map([[DRAFT, JSON.stringify({ personal: { name: 'Shared Applicant', ssn: 'test-ssn' } })]]);
  const page = loadPage(new Map(), local, () => {}, 'free-launch');
  const stored = JSON.parse(local.get(DRAFT));
  assert.equal(stored.personal.name, 'Shared Applicant');
  assert.equal(stored.personal.ssn, undefined);
  assert.equal(local.get(DRAFT).includes('ssn'), false);
  assert.equal(page.fields.name.value, 'Shared Applicant');
  assert.equal(page.fields.ssn.value, '');
  page.edit('200', 'cash');
  page.flushTimers();
  const saved = JSON.parse(local.get(DRAFT));
  assert.equal(saved.personal.name, 'Shared Applicant');
  assert.equal(saved.assets.cash, '200');
  assert.equal(saved.personal.ssn, undefined);
  assert.equal(page.draftStatus.textContent, 'Autosaved in this browser on this device only — never uploaded.');
});

test('a returning checkout snapshot seeded with an SSN is rewritten without it', () => {
  const session = new Map([
    ['mf413.waiting', '1'],
    [CHECKOUT_DRAFT, JSON.stringify({
      personal: { name: 'Checkout Applicant', ssn: 'test-ssn' },
      checkoutBase: { revision: null, generation: null },
    })],
  ]);
  const page = loadPage(session, new Map(), () => ({ json: async () => ({ paid: false }) }));
  const stored = JSON.parse(session.get(CHECKOUT_DRAFT));
  assert.equal(stored.personal.name, 'Checkout Applicant');
  assert.equal(stored.personal.ssn, undefined);
  assert.equal(session.get(CHECKOUT_DRAFT).includes('ssn'), false);
  assert.equal(page.fields.name.value, 'Checkout Applicant');
  assert.equal(page.fields.ssn.value, '');
});

test('a returning legacy draft does not overwrite a different shared draft after an edit', () => {
  const shared = JSON.stringify({
    personal: { name: 'Applicant A' }, statementId: 'applicant-a', draftRevision: 'a'.repeat(32),
  });
  const legacy = JSON.stringify({ personal: { name: 'Applicant B', ssn: 'test-ssn' } });
  const session = new Map([[DRAFT, legacy], ['mf413.waiting', '1']]);
  const local = new Map([[DRAFT, shared]]);
  const page = loadPage(session, local, () => {});
  assert.equal(page.fields.name.value, 'Applicant B');
  assert.equal(page.fields.ssn.value, '');
  assert.equal(page.step(), 6);
  page.edit('200', 'cash');
  page.flushTimers();
  assert.equal(local.get(DRAFT), shared);
  assert.equal(page.draftStatus.textContent, 'Another tab saved a newer draft. Reopen the form to edit it.');
});

test('a returning legacy draft with the same statement id and revision does not overwrite a different shared body', () => {
  const shared = JSON.stringify({
    personal: { name: 'Applicant A' }, statementId: 'same-statement', draftRevision: 'a'.repeat(32),
  });
  const legacy = JSON.stringify({
    personal: { name: 'Applicant B', ssn: 'test-ssn' }, statementId: 'same-statement', draftRevision: 'a'.repeat(32),
  });
  const session = new Map([[DRAFT, legacy], ['mf413.waiting', '1']]);
  const local = new Map([[DRAFT, shared]]);
  const page = loadPage(session, local, () => {});
  assert.equal(page.fields.name.value, 'Applicant B');
  assert.equal(page.fields.ssn.value, '');
  assert.equal(page.step(), 6);
  page.edit('200', 'cash');
  page.flushTimers();
  assert.equal(local.get(DRAFT), shared);
  assert.equal(page.draftStatus.textContent, 'Another tab saved a newer draft. Reopen the form to edit it.');
});

test('a shared draft seeded with an SSN is removed when the stripped rewrite throws', () => {
  const local = new Map([[DRAFT, JSON.stringify({ personal: { name: 'Shared Applicant', ssn: 'test-ssn' } })]]);
  local.set = (key, value) => {
    if (key === DRAFT) throw new Error('Storage quota exceeded');
    return Map.prototype.set.call(local, key, value);
  };
  let page;
  assert.doesNotThrow(() => {
    page = loadPage(new Map(), local, () => {}, 'free-launch');
  });
  assert.equal(page.fields.name.value, 'Shared Applicant');
  assert.equal(page.fields.ssn.value, '');
  assert.equal(page.state.personal.ssn, undefined);
  for (const value of local.values()) assert.equal(String(value).includes('test-ssn'), false);
  assert.equal(local.has(DRAFT), false);
});

test('a new statement strips an SSN from the shared draft without showing it', () => {
  const local = new Map([[DRAFT, JSON.stringify({ personal: { name: 'Existing Applicant', ssn: 'test-ssn' } })]]);
  const page = loadPage(new Map(), local, () => {}, 'free-launch', Date.now, '?new-statement=1');
  assert.equal(page.fields.name.value, '');
  assert.equal(page.fields.ssn.value, '');
  const stored = JSON.parse(local.get(DRAFT));
  assert.equal(stored.personal.name, 'Existing Applicant');
  assert.equal(stored.personal.ssn, undefined);
  assert.equal(local.get(DRAFT).includes('ssn'), false);
  page.edit('New Applicant');
  page.flushTimers();
  assert.equal(page.location.search, '');
  assert.equal(JSON.parse(local.get(DRAFT)).personal.name, 'New Applicant');
  assert.equal(JSON.parse(local.get(DRAFT)).personal.ssn, undefined);
});

test('live-checkout strips SSNs from checkout and shared drafts, restores other fields, and keeps the paywall', async () => {
  const local = new Map([[DRAFT, JSON.stringify({
    personal: { name: 'Shared Applicant', ssn: 'shared-ssn', homePhone: '555-0199' },
    assets: { cash: '250' },
  })]]);
  const sharedPage = loadPage(new Map(), local, async () => ({ json: async () => ({ paid: false }) }), 'live-checkout');
  const strippedShared = JSON.parse(local.get(DRAFT));
  assert.equal(strippedShared.personal.name, 'Shared Applicant');
  assert.equal(strippedShared.personal.homePhone, '555-0199');
  assert.equal(strippedShared.assets.cash, '250');
  assert.equal(strippedShared.personal.ssn, undefined);
  assert.equal(local.get(DRAFT).includes('ssn'), false);
  assert.equal(local.get(DRAFT).includes('shared-ssn'), false);
  assert.equal(sharedPage.fields.name.value, 'Shared Applicant');
  assert.equal(sharedPage.fields.cash.value, '250');
  assert.equal(sharedPage.fields.ssn.value, '');
  await sharedPage.btn.click();
  assert.equal(sharedPage.downloads(), 0);
  assert.equal(typeof sharedPage.pay.click, 'function');
  assert.equal(sharedPage.panel.hidden, false);

  const session = new Map([
    [CHECKOUT_DRAFT, JSON.stringify({
      personal: { name: 'Checkout Applicant', ssn: 'test-ssn', homePhone: '555-0100' },
      assets: { cash: '100' },
      checkoutBase: { revision: null, generation: null },
    })],
  ]);
  const checkoutPage = loadPage(session, new Map(), async () => ({ json: async () => ({ paid: false }) }), 'live-checkout');
  const strippedCheckout = JSON.parse(session.get(CHECKOUT_DRAFT));
  assert.equal(strippedCheckout.personal.name, 'Checkout Applicant');
  assert.equal(strippedCheckout.personal.homePhone, '555-0100');
  assert.equal(strippedCheckout.assets.cash, '100');
  assert.equal(strippedCheckout.personal.ssn, undefined);
  assert.equal(session.get(CHECKOUT_DRAFT).includes('ssn'), false);
  assert.equal(session.get(CHECKOUT_DRAFT).includes('test-ssn'), false);
  assert.equal(checkoutPage.fields.name.value, 'Checkout Applicant');
  assert.equal(checkoutPage.fields.cash.value, '100');
  assert.equal(checkoutPage.fields.ssn.value, '');
  assert.equal(checkoutPage.state.personal.ssn, undefined);
  await checkoutPage.btn.click();
  assert.equal(checkoutPage.downloads(), 0);
  assert.equal(typeof checkoutPage.pay.click, 'function');
  assert.equal(checkoutPage.panel.hidden, false);

  const bothSession = new Map([[CHECKOUT_DRAFT, JSON.stringify({
    personal: { name: 'Checkout Applicant', ssn: 'test-ssn' },
    checkoutBase: { revision: null, generation: null },
  })]]);
  const bothLocal = new Map([[DRAFT, JSON.stringify({
    personal: { name: 'Shared Applicant', ssn: 'shared-ssn' },
  })]]);
  loadPage(bothSession, bothLocal, async () => ({ json: async () => ({ paid: false }) }), 'live-checkout');
  assert.equal(String(bothSession.get(CHECKOUT_DRAFT) || '').includes('ssn'), false);
  assert.equal(String(bothLocal.get(DRAFT) || '').includes('ssn'), false);
  assert.equal(String(bothSession.get(CHECKOUT_DRAFT) || '').includes('test-ssn'), false);
  assert.equal(String(bothLocal.get(DRAFT) || '').includes('shared-ssn'), false);
});

test('corrupt JSON drafts with SSN fragments are deleted from localStorage and sessionStorage', () => {
  const truncatedLocal = '{"personal":{"name":"Shared Applicant","ssn":"test-ssn"';
  const truncatedCheckout = '{"personal":{"name":"Checkout Applicant","ssn":"checkout-ssn"';
  const session = new Map([[CHECKOUT_DRAFT, truncatedCheckout]]);
  const local = new Map([[DRAFT, truncatedLocal]]);
  let page;
  assert.doesNotThrow(() => {
    page = loadPage(session, local, () => assert.fail('corrupt drafts make no requests'), 'live-checkout');
  });
  assert.equal(local.has(DRAFT), false);
  assert.equal(session.has(CHECKOUT_DRAFT), false);
  assert.equal(page.fields.name.value, '');
  assert.equal(page.fields.ssn.value, '');
  for (const value of [...local.values(), ...session.values()]) {
    assert.equal(String(value).includes('test-ssn'), false);
    assert.equal(String(value).includes('checkout-ssn'), false);
  }
});

test('privacy copy describes localStorage drafts and excludes the SSN', () => {
  assert.match(privacy, /local storage/);
  assert.match(privacy, /save a draft of your answers in local storage as you edit the form, even before you start checkout/);
  assert.match(privacy, /The draft does not include your Social Security number/);
  assert.doesNotMatch(privacy, /save a draft of your answers in session storage/);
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
  assert.equal(calls.length, 3);
  assert.equal(calls[0], '/api/recover');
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
