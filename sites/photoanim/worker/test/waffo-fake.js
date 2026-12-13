import crypto from 'node:crypto';
import assert from 'node:assert/strict';

// Test-only key pairs: the API Key (PKCS#1, as Waffo hands it out) and the webhook signing key.
const makeApiKeys = () => crypto.generateKeyPairSync('rsa', {
  modulusLength: 2048,
  publicKeyEncoding: { type: 'spki', format: 'pem' },
  privateKeyEncoding: { type: 'pkcs1', format: 'pem' },
});
const makeWebhookKeys = () => crypto.generateKeyPairSync('rsa', {
  modulusLength: 2048,
  publicKeyEncoding: { type: 'spki', format: 'pem' },
  privateKeyEncoding: { type: 'pkcs8', format: 'pem' },
});
export const apiKeys = makeApiKeys();
export const webhookKeys = makeWebhookKeys();
const liveApiKeys = makeApiKeys();
const liveWebhookKeys = makeWebhookKeys();
export const MERCHANT_ID = 'MER_test_photoanim';
export const STORE_ID = 'STO_6xYJ8IRsLWPjiqVGFqDqmJ';
export const LIVE_STORE_ID = 'STO_live_photoanim';
const LIVE_MERCHANT_ID = 'MER_live_photoanim';

export function waffoEnv() {
  return {
    WAFFO_MODE: 'test',
    WAFFO_MERCHANT_ID: MERCHANT_ID,
    WAFFO_PRIVATE_KEY: apiKeys.privateKey,
    WAFFO_STORE_ID: STORE_ID,
    WAFFO_WEBHOOK_PUBLIC_KEY: webhookKeys.publicKey,
    WAFFO_PRODUCT_ID_CREDITS_200: 'PROD_5VD5zOHIJafp56MQjjzjD3',
    WAFFO_PRODUCT_ID_PRO_MONTHLY: 'PROD_69F9bpRSDjxjPhIEMZJWwg',
  };
}

export function waffoLiveEnv() {
  return {
    WAFFO_LIVE_MERCHANT_ID: LIVE_MERCHANT_ID,
    WAFFO_LIVE_PRIVATE_KEY: liveApiKeys.privateKey,
    WAFFO_LIVE_STORE_ID: LIVE_STORE_ID,
    WAFFO_LIVE_WEBHOOK_PUBLIC_KEY: liveWebhookKeys.publicKey,
    WAFFO_LIVE_PRODUCT_ID_CREDITS_200: 'PROD_live_credits_200',
    WAFFO_LIVE_PRODUCT_ID_PRO_MONTHLY: 'PROD_live_pro_monthly',
  };
}

// Checks a request the way Waffo does: merchant id, fresh timestamp, RSA-SHA256 over
// METHOD\nPATH\nTIMESTAMP\nSHA256_BASE64(BODY) with the API Key's public key.
export function assertSignedWaffoRequest(url, init, mode = 'test') {
  const u = new URL(String(url));
  assert.equal(u.origin, 'https://api.waffo.ai');
  assert.equal(init.method, 'POST');
  assert.equal(init.headers['X-Merchant-Id'], mode === 'live' ? LIVE_MERCHANT_ID : MERCHANT_ID);
  assert.equal(init.headers['X-Store-Slug'], undefined);
  const ts = init.headers['X-Timestamp'];
  assert.match(ts, /^\d+$/);
  const bodyHash = crypto.createHash('sha256').update(init.body).digest('base64');
  const canonical = `POST\n${u.pathname}\n${ts}\n${bodyHash}`;
  assert.equal(
    crypto.verify('sha256', Buffer.from(canonical), mode === 'live' ? liveApiKeys.publicKey : apiKeys.publicKey, Buffer.from(init.headers['X-Signature'], 'base64')),
    true,
    'X-Signature must verify'
  );
  return { path: u.pathname, body: JSON.parse(init.body) };
}

// Fake Prompt Sift: `decide(prompt)` returns the action; every call is recorded.
export function fakeSift(decide = () => 'allow', mode = 'test') {
  const calls = [];
  const fetchFn = async (url, init) => {
    const { path, body } = assertSignedWaffoRequest(url, init, mode);
    assert.equal(path, '/v1/actions/verification/scan-prompt');
    const action = decide(body.prompt, calls.length);
    if (action instanceof Response) { calls.push({ body, action: null }); return action; }
    const requestId = `REQ_test_${calls.length + 1}`;
    calls.push({ body, action, requestId });
    const reasonCode = { allow: 'allowed', review: 'review_required', block: 'restricted_content' }[action];
    return new Response(JSON.stringify({
      data: { action, reasonCode, matchedCategories: [], requestId, semanticStatus: 'scored' },
    }), { status: 200, headers: { 'Content-Type': 'application/json' } });
  };
  return { calls, fetch: fetchFn };
}

export function signWaffoWebhook(raw, tMs, mode = 'test') {
  const key = mode === 'live' ? liveWebhookKeys.privateKey : webhookKeys.privateKey;
  const sig = crypto.sign('sha256', Buffer.from(`${tMs}.${raw}`), key).toString('base64');
  return `t=${tMs},v1=${sig}`;
}

// Every conversion is scanned through the global fetch in production; tests that do not pass
// their own Prompt Sift fake get one that allows everything.
const defaultSift = fakeSift();
const realFetch = globalThis.fetch;
globalThis.fetch = async (url, init) => {
  if (String(url).startsWith('https://api.waffo.ai/v1/actions/verification/scan-prompt')) {
    return defaultSift.fetch(url, init);
  }
  return realFetch(url, init);
};
