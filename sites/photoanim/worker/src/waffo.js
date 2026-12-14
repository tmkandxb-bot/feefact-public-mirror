// Waffo (Pancake) helpers for the PhotoAnim Worker: API Key request signing, Prompt Sift
// content-safety scans, checkout sessions and webhook signature verification.
// WebCrypto only, no SDK. Docs (read 2026-12-12):
//   https://docs.waffo.ai/api-reference/authentication
//   https://docs.waffo.ai/api-reference/endpoints/content-safety/scan-prompt
//   https://docs.waffo.ai/api-reference/endpoints/orders/create-checkout-session
//   https://docs.waffo.ai/api-reference/webhooks

const enc = new TextEncoder();
const RSA = { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' };

export const WAFFO_API_BASE = 'https://api.waffo.ai';
export const SCAN_PROMPT_PATH = '/v1/actions/verification/scan-prompt';
export const CHECKOUT_PATH = '/v1/actions/checkout/create-session';
export const CANCEL_SUBSCRIPTION_PATH = '/v1/actions/subscription-order/cancel-order';
export const SCAN_PROMPT_MAX_CHARS = 10000;
export const SCAN_ACTIONS = Object.freeze(['allow', 'review', 'block']);
// Retries replay the original `t`, and the last retry lands 31+ minutes after the first delivery.
export const WEBHOOK_TOLERANCE_MS = 45 * 60 * 1000;

export function resolveWaffoMode(env) {
  const mode = String(env?.WAFFO_MODE ?? '').trim().toLowerCase();
  if (!mode || mode === 'test') return 'test';
  return mode === 'live' ? 'live' : null;
}

export function waffoConfig(env) {
  const mode = resolveWaffoMode(env);
  if (!mode) return null;
  const prefix = mode === 'live' ? 'WAFFO_LIVE_' : 'WAFFO_';
  const value = name => String(env?.[prefix + name] ?? '').trim();
  return {
    mode,
    storeId: value('STORE_ID'),
    creditsProductId: value('PRODUCT_ID_CREDITS_200'),
    proProductId: value('PRODUCT_ID_PRO_MONTHLY'),
    merchantId: value('MERCHANT_ID'),
    privateKey: value('PRIVATE_KEY'),
    webhookPublicKey: value('WEBHOOK_PUBLIC_KEY'),
  };
}

export function isWaffoApiConfigured(env) {
  const config = waffoConfig(env);
  return Boolean(config?.merchantId && config.privateKey &&
    (config.mode === 'test' || (config.storeId && config.creditsProductId && config.proProductId && config.webhookPublicKey)));
}

function bytesToB64(bytes) {
  let bin = '';
  for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
  return btoa(bin);
}

function b64ToBytes(b64) {
  const bin = atob(String(b64).replace(/\s+/g, ''));
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

function normalizePem(pem) {
  return String(pem || '').replace(/\\n/g, '\n').trim();
}

function pemBody(pem) {
  return b64ToBytes(normalizePem(pem).replace(/-----[^-]+-----/g, ''));
}

function derLength(n) {
  if (n < 0x80) return [n];
  const out = [];
  while (n > 0) { out.unshift(n & 0xff); n >>= 8; }
  return [0x80 | out.length, ...out];
}

function der(tag, content) {
  return new Uint8Array([tag, ...derLength(content.length), ...content]);
}

// Waffo hands out PKCS#1 keys ("BEGIN RSA PRIVATE KEY"); WebCrypto imports PKCS#8 only, so a
// PKCS#1 key is wrapped in a PrivateKeyInfo with the rsaEncryption algorithm identifier.
function pkcs1ToPkcs8(pkcs1) {
  const version = new Uint8Array([0x02, 0x01, 0x00]);
  const algorithm = new Uint8Array([
    0x30, 0x0d, 0x06, 0x09, 0x2a, 0x86, 0x48, 0x86, 0xf7, 0x0d, 0x01, 0x01, 0x01, 0x05, 0x00,
  ]);
  const key = der(0x04, pkcs1);
  return der(0x30, new Uint8Array([...version, ...algorithm, ...key]));
}

export async function importPrivateKey(pem) {
  const text = normalizePem(pem);
  const body = pemBody(text);
  const pkcs8 = /BEGIN RSA PRIVATE KEY/.test(text) ? pkcs1ToPkcs8(body) : body;
  return crypto.subtle.importKey('pkcs8', pkcs8, RSA, false, ['sign']);
}

export async function importPublicKey(pem) {
  return crypto.subtle.importKey('spki', pemBody(pem), RSA, false, ['verify']);
}

async function sha256B64(text) {
  return bytesToB64(new Uint8Array(await crypto.subtle.digest('SHA-256', enc.encode(text))));
}

// canonicalRequest = METHOD \n PATH \n TIMESTAMP \n SHA256_BASE64(BODY), signed RSA-SHA256.
export async function signWaffoRequest(env, method, path, body, nowMs = Date.now()) {
  const config = waffoConfig(env);
  const timestamp = String(Math.floor(nowMs / 1000));
  const canonical = `${method}\n${path}\n${timestamp}\n${await sha256B64(body)}`;
  const key = await importPrivateKey(config.privateKey);
  const signature = bytesToB64(new Uint8Array(await crypto.subtle.sign(RSA, key, enc.encode(canonical))));
  return {
    'Content-Type': 'application/json',
    'X-Merchant-Id': config.merchantId,
    'X-Timestamp': timestamp,
    'X-Signature': signature,
  };
}

function waffoError(code, status = null) {
  const err = new Error(code);
  err.code = code;
  err.status = status;
  return err;
}

async function callWaffoApi(env, path, payload, fetchFn = fetch, nowMs = Date.now()) {
  if (!isWaffoApiConfigured(env)) throw waffoError('WAFFO_NOT_CONFIGURED');
  const body = JSON.stringify(payload);
  const headers = await signWaffoRequest(env, 'POST', path, body, nowMs);
  const res = await fetchFn(WAFFO_API_BASE + path, { method: 'POST', headers, body });
  const parsed = await res.json().catch(() => null);
  return { res, data: parsed && parsed.data, errors: parsed && parsed.errors };
}

// Prompt Sift: returns { action, reasonCode, requestId }. Only `allow` may be delivered; any
// HTTP error or malformed answer throws, and the caller treats that as "not allowed".
export async function scanPrompt(env, prompt, fetchFn = fetch, nowMs = Date.now()) {
  const text = String(prompt || '');
  if (!text.trim() || text.length > SCAN_PROMPT_MAX_CHARS) throw waffoError('WAFFO_SCAN_INVALID_PROMPT');
  const { res, data } = await callWaffoApi(env, SCAN_PROMPT_PATH, {
    prompt: text,
    locale: 'en',
    semantic: 'enforce',
  }, fetchFn, nowMs);
  if (!res.ok) throw waffoError('WAFFO_SCAN_HTTP_ERROR', res.status);
  const action = data && typeof data.action === 'string' ? data.action : '';
  if (!SCAN_ACTIONS.includes(action)) throw waffoError('WAFFO_SCAN_BAD_RESPONSE', res.status);
  return {
    action,
    reasonCode: typeof data.reasonCode === 'string' ? data.reasonCode : null,
    requestId: typeof data.requestId === 'string' && data.requestId ? data.requestId : null,
  };
}

// Checkout with the mode-specific API Key, so `metadata` and
// `orderMerchantExternalId` are kept and come back on the webhooks; Store Slug auth drops them.
export async function createWaffoCheckoutSession(env, params, fetchFn = fetch, nowMs = Date.now()) {
  const payload = {
    productId: params.productId,
    currency: params.currency,
    successUrl: params.successUrl,
    orderMerchantExternalId: params.orderMerchantExternalId,
    metadata: params.metadata,
  };
  if (params.buyerEmail && params.buyerEmail.length <= 64) payload.buyerEmail = params.buyerEmail;
  const { res, data } = await callWaffoApi(env, CHECKOUT_PATH, payload, fetchFn, nowMs);
  if (!res.ok || !data || typeof data.checkoutUrl !== 'string' || !data.checkoutUrl ||
      typeof data.sessionId !== 'string' || !data.sessionId) {
    throw waffoError('WAFFO_CHECKOUT_ERROR', res.status);
  }
  // The returned URL carries no environment flag; Waffo requires ?test=true on test-mode sessions.
  const url = new URL(data.checkoutUrl);
  if (resolveWaffoMode(env) === 'test') url.searchParams.set('test', 'true');
  return { sessionId: data.sessionId, checkoutUrl: url.toString() };
}

// Cancel a Waffo subscription so future renewals stop after a refund.
// Docs (read 2026-12-13): https://docs.waffo.ai/api-reference/endpoints/subscriptions/cancel-subscription
export async function cancelWaffoSubscription(env, orderId, fetchFn = fetch, nowMs = Date.now()) {
  if (!orderId || typeof orderId !== 'string') throw waffoError('WAFFO_SUB_CANCEL_INVALID_ID');
  const { res, data, errors } = await callWaffoApi(env, CANCEL_SUBSCRIPTION_PATH, { orderId }, fetchFn, nowMs);
  if (res.ok && data && typeof data.status === 'string') {
    return { orderId: data.orderId || orderId, status: data.status };
  }
  if (res.status === 400) {
    const msg = String((Array.isArray(errors) && errors[0] && errors[0].message) || '');
    const match = msg.match(/current status:\s*(canceling|canceled|closed|expired)\b/i);
    if (match) {
      return { orderId, status: match[1].toLowerCase(), alreadyCancelled: true };
    }
  }
  throw waffoError('WAFFO_SUB_CANCEL_ERROR', res.status);
}

export function parseSignatureHeader(header) {
  const out = {};
  for (const part of String(header || '').split(',')) {
    const i = part.indexOf('=');
    if (i > 0) out[part.slice(0, i).trim()] = part.slice(i + 1).trim();
  }
  return out;
}

// X-Waffo-Signature: t=<ms>,v1=<base64 RSA-SHA256 over `${t}.${rawBody}`>, checked against the
// raw request body exactly as received (never a re-serialized copy).
export async function verifyWaffoWebhook(rawBody, signatureHeader, publicKeyPem, nowMs = Date.now()) {
  const { t, v1 } = parseSignatureHeader(signatureHeader);
  if (!t || !v1 || !/^\d+$/.test(t) || !publicKeyPem) return false;
  if (Math.abs(nowMs - Number(t)) > WEBHOOK_TOLERANCE_MS) return false;
  try {
    const key = await importPublicKey(publicKeyPem);
    return await crypto.subtle.verify(RSA, key, b64ToBytes(v1), enc.encode(`${t}.${rawBody}`));
  } catch {
    return false;
  }
}
