// Dodo Payments REST client + Standard Webhooks HMAC-SHA256 verifier (Web Crypto, zero deps).
// Docs: https://docs.dodopayments.com/developer-resources/checkout-session
//       https://docs.dodopayments.com/developer-resources/webhooks

const enc = new TextEncoder();
const MAX_TIMESTAMP_SKEW_SEC = 300; // Standard Webhooks default: 5 minutes
const DODO_TEST_BASE_URL = 'https://test.dodopayments.com';

export function isDodoTestMode(env) {
  const raw = env && env.DODO_ENVIRONMENT;
  if (raw === undefined || raw === null || String(raw).trim() === '') return true;
  return String(raw).trim().toLowerCase() === 'test';
}

export function assertDodoTestMode(env) {
  if (!isDodoTestMode(env)) {
    const err = new Error('Dodo Payments is locked to Test Mode; non-test DODO_ENVIRONMENT is forbidden.');
    err.code = 'DODO_LIVE_MODE_FORBIDDEN';
    err.status = 503;
    throw err;
  }
}

export function dodoMode(env) {
  assertDodoTestMode(env);
  return 'test';
}

export function dodoBaseUrl(env) {
  assertDodoTestMode(env);
  return DODO_TEST_BASE_URL;
}

function base64ToBytes(b64) {
  const clean = b64.trim();
  const bin = atob(clean);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return bytes;
}

function bytesToBase64(bytes) {
  let bin = '';
  for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
  return btoa(bin);
}

function decodeWebhookSecret(secret) {
  if (!secret || typeof secret !== 'string') return null;
  const trimmed = secret.trim();
  const rawB64 = trimmed.startsWith('whsec_') ? trimmed.slice(6) : trimmed;
  if (!rawB64) return null;
  try {
    return base64ToBytes(rawB64);
  } catch {
    return null;
  }
}

function timingSafeEqual(a, b) {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a[i] ^ b[i];
  return diff === 0;
}

async function computeHmacBase64(keyBytes, message) {
  const key = await crypto.subtle.importKey(
    'raw',
    keyBytes,
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign']
  );
  const sig = new Uint8Array(await crypto.subtle.sign('HMAC', key, enc.encode(message)));
  return bytesToBase64(sig);
}

export async function signDodoWebhook(rawBody, webhookId, timestampSec, webhookKey) {
  const keyBytes = decodeWebhookSecret(webhookKey);
  if (!keyBytes) throw new Error('Invalid webhook secret');
  const signedContent = `${webhookId}.${timestampSec}.${rawBody}`;
  const sigB64 = await computeHmacBase64(keyBytes, signedContent);
  return `v1,${sigB64}`;
}

function readHeader(headers, name) {
  if (!headers) return '';
  if (typeof headers.get === 'function') return headers.get(name) || '';
  const lower = name.toLowerCase();
  for (const [k, v] of Object.entries(headers)) {
    if (k.toLowerCase() === lower) return String(v || '');
  }
  return '';
}

export async function verifyDodoWebhook(rawBody, headers, webhookKey, nowMs = Date.now()) {
  const webhookId = readHeader(headers, 'webhook-id').trim();
  const webhookTimestamp = readHeader(headers, 'webhook-timestamp').trim();
  const webhookSignature = readHeader(headers, 'webhook-signature').trim();
  if (!webhookId || !webhookTimestamp || !webhookSignature || !webhookKey) {
    return { ok: false, reason: 'missing_headers' };
  }

  if (!/^\d+$/.test(webhookTimestamp)) {
    return { ok: false, reason: 'invalid_timestamp' };
  }
  const tsSec = Number(webhookTimestamp);
  const nowSec = Math.floor(nowMs / 1000);
  if (Math.abs(nowSec - tsSec) > MAX_TIMESTAMP_SKEW_SEC) {
    return { ok: false, reason: 'stale_timestamp' };
  }

  const keyBytes = decodeWebhookSecret(webhookKey);
  if (!keyBytes) return { ok: false, reason: 'invalid_secret' };

  const expectedB64 = await computeHmacBase64(keyBytes, `${webhookId}.${webhookTimestamp}.${rawBody}`);
  const expectedBytes = enc.encode(expectedB64);

  const candidates = webhookSignature.split(/\s+/).filter(Boolean);
  for (const token of candidates) {
    const commaIdx = token.indexOf(',');
    if (commaIdx <= 0) continue;
    const version = token.slice(0, commaIdx);
    const sig = token.slice(commaIdx + 1);
    if (version !== 'v1' || !sig) continue;
    const actualBytes = enc.encode(sig);
    if (timingSafeEqual(expectedBytes, actualBytes)) {
      return { ok: true, webhookId, timestamp: tsSec };
    }
  }

  return { ok: false, reason: 'signature_mismatch' };
}

export async function createCheckoutSession(env, params, fetchFn = fetch) {
  assertDodoTestMode(env);
  const { productId, email, returnUrl, metadata, billingCurrency } = params;
  const url = `${dodoBaseUrl(env)}/checkouts`;
  const payload = {
    product_cart: [{ product_id: productId, quantity: 1 }],
    customer: { email },
    return_url: returnUrl,
    metadata: metadata || {},
    ...(billingCurrency ? { billing_currency: billingCurrency } : {}),
  };

  const res = await fetchFn(url, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${env.DODO_PAYMENTS_API_KEY}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(payload),
  });

  if (!res.ok) {
    const err = new Error(`Dodo checkout failed (status=${res.status})`);
    err.code = 'DODO_CHECKOUT_HTTP_ERROR';
    err.status = res.status;
    throw err;
  }

  const data = await res.json();
  if (!data || !data.session_id || !data.checkout_url) {
    throw new Error('Dodo checkout returned incomplete session data');
  }

  return {
    sessionId: String(data.session_id),
    checkoutUrl: String(data.checkout_url),
  };
}

export async function cancelSubscription(env, subscriptionId, fetchFn = fetch) {
  assertDodoTestMode(env);
  if (!env || !env.DODO_PAYMENTS_API_KEY) {
    const err = new Error('DODO_PAYMENTS_API_KEY is required to cancel a subscription.');
    err.code = 'DODO_API_KEY_MISSING';
    err.status = 503;
    throw err;
  }
  const url = `${dodoBaseUrl(env)}/subscriptions/${encodeURIComponent(String(subscriptionId))}`;
  const res = await fetchFn(url, {
    method: 'PATCH',
    headers: {
      Authorization: `Bearer ${env.DODO_PAYMENTS_API_KEY}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ status: 'cancelled' }),
  });
  if (res.ok) {
    return { cancelled: true, alreadyCancelled: false };
  }
  // On 409 Conflict, verify remote subscription state via GET instead of assuming already cancelled.
  if (res.status === 409) {
    const checkRes = await fetchFn(url, {
      method: 'GET',
      headers: {
        Authorization: `Bearer ${env.DODO_PAYMENTS_API_KEY}`,
      },
    });
    if (checkRes.ok) {
      let subData = null;
      try {
        subData = await checkRes.json();
      } catch {
        subData = null;
      }
      const remoteStatus = String((subData && subData.status) || '').toLowerCase();
      if (remoteStatus === 'cancelled' || remoteStatus === 'expired') {
        return { cancelled: true, alreadyCancelled: true };
      }
    }
  }
  const err = new Error(`Dodo subscription cancel failed (status=${res.status})`);
  err.code = 'DODO_SUB_CANCEL_HTTP_ERROR';
  err.status = res.status;
  throw err;
}
