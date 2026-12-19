import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import { expect, it } from 'vitest';
import worker, { handleCheckout } from '../worker/src/index.js';
import { d1 } from '../worker/test/d1-shim.js';
import { waffoEnv } from '../worker/test/waffo-fake.js';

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
  expect(paths).toEqual(['/api/credits/status?code=' + code, '/api/event', ...(freePass ? ['/api/quota'] : [])]);
  if (freePass) expect(exhausted.get('quota-text').textContent).toContain('3 of 5');

  const replenished = await reload(storage, creditStatus(1));
  expect(replenished.get('history-list').hidden).toBe(false);
  expect(replenished.get('clear-history-btn').hidden).toBe(false);
});

async function openCheckoutInScript(script, selector, noteId, drawerId, healthResponse, checkoutResponse, storage = new Map()) {
  let init;
  const elements = new Map();
  const pending = [];
  const checkoutCalls = [];
  const planBtn = {
    getAttribute: () => 'credits_200',
    addEventListener(type, listener) {
      if (type === 'click') planBtn.click = listener;
    },
  };
  const makeEl = () => {
    const listeners = {};
    return {
      style: {},
      hidden: true,
      value: '',
      disabled: false,
      focus() {},
      scrollIntoView() {},
      appendChild() {},
      addEventListener(type, listener) {
        listeners[type] = listener;
      },
      click() {
        if (listeners.click) listeners.click();
      },
    };
  };
  const win = { addEventListener() {}, location: { search: '', href: '' } };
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
    window: win,
    crypto: globalThis.crypto,
    localStorage: {
      getItem: (key) => storage.get(key) ?? null,
      setItem: (key, value) => storage.set(key, value),
      removeItem: (key) => storage.delete(key),
    },
    fetch(path, initOpts) {
      let req;
      if (path === '/api/health') {
        req = healthResponse();
      } else if (path === '/api/checkout') {
        checkoutCalls.push(JSON.parse(initOpts.body));
        req = checkoutResponse ? checkoutResponse(initOpts) : Promise.resolve(Response.json({ checkoutUrl: 'https://checkout.waffo.ai/s', orderId: 'pa_ord_test' }));
      } else {
        req = Promise.resolve(Response.json({}));
      }
      pending.push(req);
      return req;
    },
  });
  const flush = async () => {
    for (let i = 0; i < 6; i++) {
      while (pending.length) {
        const req = pending.shift();
        await req.catch(() => {});
      }
      await new Promise(setImmediate);
    }
  };
  init();
  planBtn.click();
  await flush();
  return {
    drawer: elements.get(drawerId),
    get note() { return elements.get(noteId).textContent; },
    elements,
    planBtn,
    checkoutCalls,
    win,
    flush,
  };
}

const checkoutDrawers = [
  ['home (app.js)', app, '[data-checkout-plan]', 'checkout-mode-note', 'checkout-drawer', 'checkout-email', 'checkout-submit-btn', 'checkout-msg'],
  ['pricing (tools.js)', tools, '[data-pricing-plan]', 'pricing-mode-note', 'pricing-checkout-drawer', 'pricing-email', 'pricing-submit-btn', 'pricing-msg'],
];

it.each(checkoutDrawers)('%s aligns checkout copy with /api/health mode and re-checks when mode switches Test -> Live', async (_, script, selector, noteId, drawerId, emailId, submitId, msgId) => {
  let currentMode = 'test';
  const session = await openCheckoutInScript(
    script, selector, noteId, drawerId,
    () => worker.fetch(new Request('https://photoanim.net/api/health'), { PAYMENT_PROVIDER: 'waffo', WAFFO_MODE: currentMode })
  );
  expect(session.drawer.hidden).toBe(false);
  expect(session.note).toContain('Test Mode');
  expect(session.note).toContain('no real charge');

  // Switch server to Live while the tab stays open: submitting from stale Test drawer blocks checkout & refreshes copy
  currentMode = 'live';
  session.elements.get(emailId).value = 'buyer@example.com';
  session.elements.get(submitId).click();
  await session.flush();
  expect(session.checkoutCalls).toHaveLength(0);
  expect(session.note).toContain('Payments are processed securely in USD by Waffo.');
  expect(session.note).not.toMatch(/Test Mode|no real charge/i);
  expect(session.elements.get(msgId).textContent).toContain('Live Mode');
  expect(session.elements.get(submitId).disabled).toBe(false);

  // Confirming again after seeing Live copy posts expectedMode: 'live'
  session.elements.get(submitId).click();
  await session.flush();
  expect(session.checkoutCalls).toHaveLength(1);
  expect(session.checkoutCalls[0].expectedMode).toBe('live');

  // Reopening drawer when mode switches back to unavailable shows neutral copy
  currentMode = 'invalid';
  session.planBtn.click();
  await session.flush();
  expect(session.note).toContain('Checkout mode could not be confirmed right now.');
  expect(session.note).not.toMatch(/Test Mode|no real charge|processed securely/i);

  // Server-side 409 CHECKOUT_MODE_CHANGED race also updates copy and asks to confirm again
  let raceMode = 'test';
  const raceSession = await openCheckoutInScript(
    script, selector, noteId, drawerId,
    () => worker.fetch(new Request('https://photoanim.net/api/health'), { PAYMENT_PROVIDER: 'waffo', WAFFO_MODE: raceMode }),
    () => Promise.resolve(Response.json({
      error: 'Checkout is now in Live Mode (real USD charge). Please review the updated notice and confirm again.',
      code: 'CHECKOUT_MODE_CHANGED',
      mode: 'live',
    }, { status: 409 }))
  );
  raceSession.elements.get(emailId).value = 'buyer@example.com';
  raceSession.elements.get(submitId).click();
  await raceSession.flush();
  expect(raceSession.checkoutCalls).toHaveLength(1);
  expect(raceSession.checkoutCalls[0].expectedMode).toBe('test');
  expect(raceSession.note).toContain('Payments are processed securely in USD by Waffo.');
  expect(raceSession.elements.get(msgId).textContent).toContain('Live Mode');
  expect(raceSession.elements.get(submitId).disabled).toBe(false);
});

it.each(checkoutDrawers)('%s does not redirect to payment when the order token cannot be saved', async (_, script, selector, noteId, drawerId, emailId, submitId, msgId) => {
  for (const set of [() => { throw new Error('Storage blocked'); }, () => {}]) {
    const storage = new Map();
    storage.set = set;
    const checkout = await openCheckoutInScript(
      script, selector, noteId, drawerId,
      () => Promise.resolve(Response.json({ mode: 'test' })),
      undefined,
      storage
    );
    checkout.elements.get(emailId).value = 'buyer@example.com';
    checkout.elements.get(submitId).click();
    await checkout.flush();

    expect(checkout.checkoutCalls).toHaveLength(1);
    expect(checkout.win.location.href).toBe('');
    expect(checkout.elements.get(msgId).textContent).toBe('Enable browser storage to continue to payment and receive your credit code.');
    expect(checkout.elements.get(submitId).disabled).toBe(false);
  }
});

it.each(checkoutDrawers)('%s lets a guest start checkout and check the matching order on return', async (_, script, selector, noteId, drawerId, emailId, submitId) => {
  const origin = 'https://photoanim.net';
  const env = { ...waffoEnv(), SITE_ORIGIN: origin, DB: d1() };
  const storage = new Map();
  const ordersKey = 'photoanim.orders';
  let returnUrl;
  const checkout = await openCheckoutInScript(
    script, selector, noteId, drawerId,
    () => worker.fetch(new Request(origin + '/api/health'), env),
    (init) => handleCheckout(new Request(origin + '/api/checkout', init), env, {
      fetch: async (_, request) => {
        returnUrl = new URL(JSON.parse(request.body).successUrl);
        return Response.json({ data: {
          sessionId: 'cs_guest',
          checkoutUrl: 'https://checkout.waffo.ai/photoanim/checkout/cs_guest',
        } });
      },
    }),
    storage
  );
  checkout.elements.get(emailId).value = 'buyer@example.com';
  checkout.elements.get(submitId).click();
  await checkout.flush();

  expect(checkout.win.location.href).toBe('https://checkout.waffo.ai/photoanim/checkout/cs_guest?test=true');
  const [{ orderId, token, plan }] = JSON.parse(storage.get(ordersKey));
  expect(plan).toBe('credits_200');
  expect(token).toMatch(/^[A-Za-z0-9_-]{32,128}$/);
  expect(checkout.checkoutCalls[0]).toMatchObject({ token, expectedMode: 'test' });
  expect(returnUrl.search).toBe('?order=' + orderId);
  storage.set(ordersKey, JSON.stringify([{ orderId: 'different-order', token: globalThis.crypto.randomUUID() }, { orderId, token }]));

  let status;
  runInNewContext(tools, {
    document: {
      addEventListener(type, listener) { if (type === 'DOMContentLoaded') listener(); },
      getElementById: (id) => id === 'payment-success-app' || id.startsWith('ps-') ? element() : null,
    },
    window: { location: { search: returnUrl.search } },
    URLSearchParams,
    localStorage: { getItem: (key) => storage.get(key) ?? null },
    setTimeout() {},
    fetch(path) {
      const request = worker.fetch(new Request(origin + path), env);
      status = request.then((res) => res.clone());
      return request;
    },
  });
  const res = await status;
  expect(res.status).toBe(200);
  expect(await res.json()).toEqual({ paid: false, status: 'pending', plan: 'credits_200' });
});
