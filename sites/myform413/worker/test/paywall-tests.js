import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import { createHash } from 'node:crypto';

const paywall = readFileSync(new URL('../../paywall.js', import.meta.url), 'utf8');
const html = readFileSync(new URL('../../index.html', import.meta.url), 'utf8');
const DRAFT = 'mf413.applicantDraft';
const ORDER_PREFIX = 'mf413.applicantOrders.';
const WAFFO_CHECKOUT = 'https://checkout.waffo.ai/myform413-iihk7of0/checkout/cs_test';

function makeStorage(map) {
  return {
    getItem: k => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => { map.set(k, String(v)); },
    removeItem: k => { map.delete(k); },
    key: i => Array.from(map.keys())[i] ?? null,
    get length() { return map.size; },
  };
}

function loadPage(storage, orders, fetch, downloadMode = 'live-checkout', now = Date.now, search = '') {
  const listeners = {};
  const state = { personal: {} };
  const pay = { addEventListener(type, handler) { this.click = handler; } };
  const restore = { addEventListener(type, handler) { this.click = handler; } };
  const code = { value: '' };
  const issued = { value: '' };
  const continueButton = {};
  const email = { value: 'a@example.com', focus() {} };
  const msg = { classList: { toggle() {} } };
  const next = { hidden: true };
  const panel = { hidden: true, querySelector(s) {
    return { '.pw-pay': pay, '.pw-email': email, '.pw-msg': msg, '.pw-recovery': code,
      '.pw-restore': restore, '.pw-issued-code': issued, '.pw-continue': continueButton, '.pw-next': next }[s];
  } };
  const nameField = { matches: () => true };
  const clearStatus = { textContent: '' };
  const clearBtn = { addEventListener(type, handler) { this.click = handler; } };
  let downloads = 0;
  const btn = {
    dataset: { downloadMode },
    textContent: 'Download completed Form 413 (PDF)',
    closest: () => ({ insertAdjacentElement() {} }),
    addEventListener(type, handler) { this.onClick = handler; },
    click() {
      let stopped = false;
      const result = this.onClick?.({ stopImmediatePropagation() { stopped = true; }, preventDefault() {} });
      if (!stopped) downloads++;
      return result;
    },
  };
  const location = { search, pathname: '/', hash: '', href: undefined };
  const windowObj = {
    location,
    confirm() { return windowObj.confirmResult !== false; },
    confirmResult: true,
  };
  const document = {
    getElementById: id => (id === 'downloadBtn' ? btn : id === 'clearFormBtn' ? clearBtn : id === 'clearFormStatus' ? clearStatus : null),
    createElement: () => panel,
    querySelector: () => nameField,
    querySelectorAll: () => [],
    addEventListener(type, handler) { listeners[type] = handler; },
  };
  runInNewContext(paywall, {
    document, state, location, window: windowObj, history: { replaceState() {} },
    crypto, fetch, TextEncoder, Date: { now }, URL,
    sessionStorage: makeStorage(storage),
    localStorage: makeStorage(orders),
    refreshTotals() {}, showStep() {}, resetWizard() { state.personal = {}; },
  });
  windowObj.state = state;
  windowObj.refreshTotals = () => {};
  windowObj.showStep = () => {};
  windowObj.resetWizard = () => { state.personal = {}; };
  listeners.DOMContentLoaded();
  return {
    btn, pay, location, state, code, issued, continueButton, restore, email, next, panel,
    clearBtn, clearStatus, window: windowObj, msg, storage, orders,
    downloads: () => downloads,
    edit(name) { state.personal.name = name; listeners.input({ target: nameField }); },
    setConfirm(value) { windowObj.confirmResult = value; },
  };
}

test('paywall permits free re-download by the same normalized applicant name, not a different name', async () => {
  assert.match(html, /href="\/#start" target="_blank" rel="noopener">Start a new statement/);
  assert.match(html, /data-download-mode="live-checkout"/);
  assert.match(html, /\$29/);
  assert.match(html, /\$19/);
  const storage = new Map();
  const orders = new Map();
  let paidApplicant;
  const checkout = [];
  const statusChecks = [];
  const fakeFetch = async (path, init) => {
    if (path === '/api/checkout') {
      checkout.push(JSON.parse(init.body));
      return { ok: true, json: async () => ({
        orderId: 'order', checkoutUrl: WAFFO_CHECKOUT, expiresAt: Date.now() + 60_000,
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
  assert.equal(page.location.href, WAFFO_CHECKOUT);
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
  const checkoutUrl = 'https://checkout.waffo.ai/myform413-iihk7of0/checkout/cs_prepared';
  let expiresAt = 2000;
  let time = 1000;
  const now = () => time;
  const fakeFetch = async (url, init) => {
    if (url !== '/api/checkout') return { json: async () => ({ paid: false }) };
    checkoutRequests.push(JSON.parse(init.body));
    return { ok: true, json: async () => ({ orderId: 'order', checkoutUrl, expiresAt }) };
  };
  const original = loadPage(storage, orders, fakeFetch, 'live-checkout', now);
  original.edit('  First   Applicant ');
  original.email.value = 'buyer@example.com';
  await original.btn.click();
  await original.pay.click();
  assert.equal(original.location.href, undefined);

  const refreshed = loadPage(storage, orders, fakeFetch, 'live-checkout', now);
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
  const expired = loadPage(storage, orders, fakeFetch, 'live-checkout', now);
  await expired.btn.click();
  assert.equal(expired.next.hidden, true);
  assert.equal(checkoutRequests.length, 1);
  expiresAt = time + 1000;
  await expired.pay.click();
  assert.equal(expired.next.hidden, false);
  assert.equal(checkoutRequests.length, 2);
});

test('live-checkout intercepts an unpaid download and does not trust ?paid=1', async () => {
  const mode = html.match(/id="downloadBtn" data-download-mode="([^"]+)"/)[1];
  assert.equal(mode, 'live-checkout');
  const page = loadPage(new Map(), new Map(), async () => ({ json: async () => ({ paid: false }) }), mode, Date.now, '?paid=1');
  page.edit('First Applicant');
  await page.btn.click();
  assert.equal(page.downloads(), 0);
  assert.equal(page.panel.hidden, false);
});

test('homepage pricing copy stays $29 and $19 and the paywall panel repeats those amounts', () => {
  assert.match(html, /\$29/);
  assert.match(html, /\$19/);
  assert.match(html, /<div class="price-amt">\$29 <span>per statement<\/span><\/div>/);
  assert.match(html, /Your first statement: <b>\$19<\/b>/);
  const page = loadPage(new Map(), new Map(), () => assert.fail('rendering makes no payment requests'));
  assert.match(page.panel.innerHTML, /\$29/);
  assert.match(page.panel.innerHTML, /\$19/);
  assert.doesNotMatch(page.panel.innerHTML, /style=/);
  assert.doesNotMatch(page.panel.innerHTML, /\son[a-z]+=/i);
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
        orderId, checkoutUrl: `https://checkout.waffo.ai/myform413-iihk7of0/checkout/${orderId}`, expiresAt: 2000,
      }) };
    }
    const orderId = new URL(url, 'https://myform413.com').searchParams.get('order');
    return { json: async () => ({ paid: false, refunded: refunded && orderId === 'order1' }) };
  }, 'live-checkout', () => 1000);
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
  assert.equal(page.location.href, 'https://checkout.waffo.ai/myform413-iihk7of0/checkout/order2');
});

test('checkoutUrl allowlist accepts official Waffo https hosts and rejects unsafe URLs', async () => {
  const page = loadPage(new Map(), new Map(), () => assert.fail('allowlist checks make no payment requests'));
  const allow = page.window.MF413Paywall.isAllowedCheckoutUrl;
  assert.equal(allow('https://checkout.waffo.ai/myform413-iihk7of0/checkout/cs_1'), true);
  assert.equal(allow('https://pancake.waffo.ai/store/myform413-iihk7of0/checkout/cs_1'), true);
  assert.equal(allow('http://checkout.waffo.ai/myform413-iihk7of0/checkout/cs_1'), false);
  assert.equal(allow('javascript:alert(1)'), false);
  assert.equal(allow('https://evil.com/checkout'), false);
  assert.equal(allow('https://checkout.waffo.com.evil.com/cs_1'), false);
  assert.equal(allow('/relative/checkout'), false);
  assert.equal(allow('https://checkout.waffo.ai.evil.com/cs_1'), false);
  assert.equal(allow('https://checkout.waffo.ai:8443/myform413-iihk7of0/checkout/cs_1'), false);
  assert.equal(allow('https://pancake.waffo.ai:8443/store/myform413-iihk7of0/checkout/cs_1'), false);
});

test('a disallowed checkoutUrl is not cached and does not redirect', async () => {
  const storage = new Map();
  const orders = new Map();
  const page = loadPage(storage, orders, async (url) => {
    if (url === '/api/checkout') {
      return { ok: true, json: async () => ({
        orderId: 'order', checkoutUrl: 'https://evil.com/pay', expiresAt: Date.now() + 60_000,
      }) };
    }
    return { json: async () => ({ paid: false }) };
  });
  page.edit('First Applicant');
  await page.btn.click();
  await page.pay.click();
  assert.equal(page.location.href, undefined);
  assert.equal([...storage.keys()].some(k => k.startsWith('mf413.preparedCheckout.')), false);
  assert.equal(page.next.hidden, true);
});

test('changing the applicant name relocks the download button until the server confirms payment again', async () => {
  const applicantHash = createHash('sha256').update('first applicant').digest('hex');
  const orders = new Map([[ORDER_PREFIX + applicantHash, JSON.stringify([{ orderId: 'order', token: 'token' }])]]);
  const page = loadPage(new Map(), orders, async (url) => {
    const applicant = new URL(url, 'https://myform413.com').searchParams.get('applicant');
    return { json: async () => ({ paid: applicant === applicantHash }) };
  });
  page.edit('First Applicant');
  await page.btn.click();
  assert.equal(page.downloads(), 1);
  page.edit('Different Applicant');
  assert.equal(page.btn.textContent, 'Download completed Form 413 (PDF)');
  await page.btn.click();
  assert.equal(page.downloads(), 1);
});

test('clear all data removes mf413 drafts and waiting keys from browser storage', async () => {
  const storage = new Map([
    ['mf413.applicantDraft', JSON.stringify({ personal: { name: 'First Applicant' } })],
    ['mf413.waiting', '1'],
    ['mf413.preparedCheckout.abc', '{"checkoutUrl":"https://checkout.waffo.ai/x"}'],
    ['unrelated', 'keep'],
  ]);
  const orders = new Map([
    ['mf413.applicantOrders.abc', '[]'],
    ['other', 'keep'],
  ]);
  const page = loadPage(storage, orders, async () => ({ json: async () => ({ paid: false }) }));
  page.edit('First Applicant');
  page.email.value = 'keep@example.com';
  page.code.value = 'recovery-code';
  page.setConfirm(true);
  page.clearBtn.click();
  assert.equal(storage.has('mf413.applicantDraft'), false);
  assert.equal(storage.has('mf413.waiting'), false);
  assert.equal(storage.has('mf413.preparedCheckout.abc'), false);
  assert.equal(storage.get('unrelated'), 'keep');
  assert.equal(orders.has('mf413.applicantOrders.abc'), false);
  assert.equal(orders.get('other'), 'keep');
  assert.equal(page.email.value, '');
  assert.equal(page.code.value, '');
  assert.match(page.clearStatus.textContent, /Cleared all form data stored in this browser/);
  assert.equal(page.state.personal.name, undefined);
});

test('clear all data asks for confirmation and keeps values when cancelled', async () => {
  const storage = new Map([
    ['mf413.applicantDraft', JSON.stringify({ personal: { name: 'First Applicant' } })],
    ['mf413.preparedCheckout.abc', '{"email":"keep@example.com"}'],
  ]);
  const orders = new Map([
    ['mf413.applicantOrders.abc', '[]'],
  ]);
  const page = loadPage(storage, orders, async () => ({ json: async () => ({ paid: false }) }));
  page.edit('First Applicant');
  page.email.value = 'keep@example.com';
  page.code.value = 'recovery-code';
  const draftBefore = storage.get('mf413.applicantDraft');
  page.setConfirm(false);
  page.clearBtn.click();
  assert.equal(page.state.personal.name, 'First Applicant');
  assert.equal(page.email.value, 'keep@example.com');
  assert.equal(page.code.value, 'recovery-code');
  assert.equal(storage.get('mf413.applicantDraft'), draftBefore);
  assert.equal(storage.get('mf413.preparedCheckout.abc'), '{"email":"keep@example.com"}');
  assert.equal(orders.get('mf413.applicantOrders.abc'), '[]');
  assert.equal(page.clearStatus.textContent, '');
});

test('saveDraft never writes personal.ssn for live-checkout or test-checkout', () => {
  for (const mode of ['live-checkout', 'test-checkout']) {
    const storage = new Map();
    const orders = new Map();
    const page = loadPage(storage, orders, async () => ({ json: async () => ({ paid: false }) }), mode);
    page.state.personal.ssn = 'test-ssn';
    page.edit('First Applicant');
    const saved = JSON.parse(storage.get(DRAFT));
    assert.equal(saved.personal.name, 'First Applicant');
    assert.equal(saved.personal.ssn, undefined);
    assert.equal(storage.get(DRAFT).includes('ssn'), false);
    assert.equal(storage.get(DRAFT).includes('test-ssn'), false);
    assert.equal([...orders.values()].some(value => String(value).includes('test-ssn')), false);
  }
});

test('loading a draft strips leftover SSN from sessionStorage and localStorage', () => {
  const storage = new Map([
    [DRAFT, JSON.stringify({ personal: { name: 'Session Applicant', ssn: 'session-ssn', homePhone: '555-0100' } })],
    ['mf413.checkoutDraft', JSON.stringify({ personal: { name: 'Checkout Applicant', ssn: 'checkout-ssn' } })],
  ]);
  const orders = new Map([
    [DRAFT, JSON.stringify({ personal: { name: 'Shared Applicant', ssn: 'shared-ssn' } })],
  ]);
  const page = loadPage(storage, orders, async () => ({ json: async () => ({ paid: false }) }));
  assert.equal(JSON.parse(storage.get(DRAFT)).personal.ssn, undefined);
  assert.equal(storage.get(DRAFT).includes('session-ssn'), false);
  assert.equal(String(storage.get('mf413.checkoutDraft') || '').includes('checkout-ssn'), false);
  assert.equal(JSON.parse(orders.get(DRAFT)).personal.ssn, undefined);
  assert.equal(orders.get(DRAFT).includes('shared-ssn'), false);
  assert.equal(page.state.personal.ssn, undefined);
  assert.equal(page.state.personal.name, 'Session Applicant');
});

test('corrupt JSON drafts with SSN fragments are deleted and do not throw', () => {
  const storage = new Map([
    [DRAFT, '{"personal":{"name":"Session Applicant","ssn":"session-ssn"'],
    ['mf413.checkoutDraft', '{"personal":{"name":"Checkout Applicant","ssn":"checkout-ssn"'],
  ]);
  const orders = new Map([
    [DRAFT, '{"personal":{"name":"Shared Applicant","ssn":"shared-ssn"'],
  ]);
  let page;
  assert.doesNotThrow(() => {
    page = loadPage(storage, orders, () => assert.fail('corrupt drafts make no requests'));
  });
  assert.equal(storage.has(DRAFT), false);
  assert.equal(storage.has('mf413.checkoutDraft'), false);
  assert.equal(orders.has(DRAFT), false);
  for (const value of [...storage.values(), ...orders.values()]) {
    assert.equal(String(value).includes('session-ssn'), false);
    assert.equal(String(value).includes('checkout-ssn'), false);
    assert.equal(String(value).includes('shared-ssn'), false);
  }
  assert.equal(page.state.personal.ssn, undefined);
});

test('a stored SSN is removed when the stripped rewrite throws', () => {
  const storage = new Map([
    [DRAFT, JSON.stringify({ personal: { name: 'Session Applicant', ssn: 'session-ssn' } })],
  ]);
  storage.set = (key, value) => {
    if (key === DRAFT) throw new Error('Storage quota exceeded');
    return Map.prototype.set.call(storage, key, value);
  };
  let page;
  assert.doesNotThrow(() => {
    page = loadPage(storage, new Map(), () => {});
  });
  assert.equal(storage.has(DRAFT), false);
  for (const value of storage.values()) assert.equal(String(value).includes('session-ssn'), false);
  assert.equal(page.state.personal.ssn, undefined);
});
