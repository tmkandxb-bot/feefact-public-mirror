import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import { expect, it } from 'vitest';
import worker from '../worker/src/index.js';

const app = readFileSync(new URL('../assets/app.js', import.meta.url), 'utf8');
const tools = readFileSync(new URL('../assets/tools.js', import.meta.url), 'utf8');
const code = 'PA-TEST-TEST-TEST';
const codeKey = 'photoanim.creditCode';
const historyKey = 'photoanim.history.54c50d1716aa7f63';
const history = JSON.stringify([{ prompt: 'A saved prompt' }]);

function element() {
  return {
    style: {},
    appendChild() {},
    addEventListener() {},
  };
}

async function reload(storage, fetch) {
  let init;
  const elements = new Map();
  const pending = [];
  runInNewContext(app, {
    document: {
      addEventListener(type, listener) {
        if (type === 'DOMContentLoaded') init = listener;
      },
      getElementById(id) {
        if (!elements.has(id)) elements.set(id, element());
        return elements.get(id);
      },
      createElement: element,
      querySelectorAll: () => [],
    },
    window: { addEventListener() {} },
    localStorage: {
      getItem: (key) => storage.get(key) ?? null,
      setItem: (key, value) => storage.set(key, value),
      removeItem: (key) => storage.delete(key),
    },
    fetch(path) {
      const request = fetch(path);
      pending.push(request);
      return request;
    },
  });
  init();
  for (const request of pending) {
    await request;
    await new Promise(setImmediate);
  }
  return elements;
}

function creditStatus(balance) {
  return (path) => worker.fetch(new Request(new URL(path, 'https://photoanim.net')), {
    DB: {
      prepare: () => ({
        bind: () => ({ first: async () => ({ credits_balance: balance }) }),
      }),
    },
  });
}

it.each([false, true])('preserves an exhausted code and its history on reload (free pass: %s)', async (freePass) => {
  const storage = new Map([[codeKey, code], [historyKey, history]]);
  if (freePass) storage.set('photoanim.freePassToken', 'test-free-pass');
  const paths = [];
  const exhaustedStatus = creditStatus(0);
  const exhausted = await reload(storage, (path) => {
    paths.push(path);
    if (path === '/api/quota') {
      return Promise.resolve(Response.json({ tier: 'free', limit: 5, remaining: 3 }));
    }
    return exhaustedStatus(path);
  });

  expect([storage.get(codeKey), storage.get(historyKey)]).toEqual([code, history]);
  expect(exhausted.get('clear-code-btn').hidden).toBe(false);
  expect(exhausted.get('plan-badge').textContent).toBe(freePass ? 'Free' : 'Guest');
  expect(paths).toEqual(['/api/credits/status?code=' + code, ...(freePass ? ['/api/quota'] : [])]);
  if (freePass) expect(exhausted.get('quota-text').textContent).toContain('3 of 5');

  const replenished = await reload(storage, creditStatus(1));
  expect(replenished.get('history-list').hidden).toBe(false);
  expect(replenished.get('clear-history-btn').hidden).toBe(false);
});

async function openCheckoutInScript(script, selector, noteId, drawerId, healthResponse) {
  let init;
  const elements = new Map();
  const pending = [];
  const planBtn = {
    getAttribute: () => 'credits_200',
    addEventListener(type, listener) {
      if (type === 'click') planBtn.click = listener;
    },
  };
  const makeEl = () => ({
    style: {},
    hidden: true,
    focus() {},
    scrollIntoView() {},
    appendChild() {},
    addEventListener() {},
  });
  runInNewContext(script, {
    document: {
      addEventListener(type, listener) {
        if (type === 'DOMContentLoaded') init = listener;
      },
      getElementById(id) {
        if (script === tools && !['pricing-checkout-drawer', 'pricing-plan-label', 'pricing-mode-note', 'pricing-email', 'pricing-submit-btn', 'pricing-msg'].includes(id)) {
          return null;
        }
        if (!elements.has(id)) elements.set(id, makeEl());
        return elements.get(id);
      },
      createElement: makeEl,
      querySelectorAll(sel) {
        return sel === selector ? [planBtn] : [];
      },
    },
    window: { addEventListener() {}, location: { search: '' } },
    localStorage: { getItem: () => null, setItem() {}, removeItem() {} },
    fetch(path) {
      const req = path === '/api/health' ? healthResponse() : Promise.resolve(Response.json({}));
      pending.push(req);
      return req;
    },
  });
  init();
  planBtn.click();
  for (const req of pending) {
    await req.catch(() => {});
    await new Promise(setImmediate);
  }
  return { drawer: elements.get(drawerId), note: elements.get(noteId).textContent };
}

it.each([
  ['home (app.js)', app, '[data-checkout-plan]', 'checkout-mode-note', 'checkout-drawer'],
  ['pricing (tools.js)', tools, '[data-pricing-plan]', 'pricing-mode-note', 'pricing-checkout-drawer'],
])('%s aligns checkout copy with /api/health mode (test, live, unavailable)', async (_, script, selector, noteId, drawerId) => {
  const testRes = await openCheckoutInScript(script, selector, noteId, drawerId, () =>
    worker.fetch(new Request('https://photoanim.net/api/health'), { PAYMENT_PROVIDER: 'waffo', WAFFO_MODE: 'test' })
  );
  expect(testRes.drawer.hidden).toBe(false);
  expect(testRes.note).toContain('Test Mode');
  expect(testRes.note).toContain('no real charge');

  const liveRes = await openCheckoutInScript(script, selector, noteId, drawerId, () =>
    worker.fetch(new Request('https://photoanim.net/api/health'), { PAYMENT_PROVIDER: 'waffo', WAFFO_MODE: 'live' })
  );
  expect(liveRes.note).toContain('Payments are processed securely in USD by Waffo.');
  expect(liveRes.note).not.toMatch(/Test Mode|no real charge/i);

  const downRes = await openCheckoutInScript(script, selector, noteId, drawerId, () =>
    worker.fetch(new Request('https://photoanim.net/api/health'), { PAYMENT_PROVIDER: 'waffo', WAFFO_MODE: 'invalid' })
  );
  expect(downRes.note).toContain('Checkout mode could not be confirmed right now.');
  expect(downRes.note).not.toMatch(/Test Mode|no real charge|processed securely/i);
});
