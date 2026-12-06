// Waffo Pancake helpers for Cloudflare Workers (WebCrypto only, no SDK).
// Docs: https://docs.waffo.ai/api-reference/authentication and /api-reference/webhooks

const enc = new TextEncoder();

export const WEBHOOK_TOLERANCE_MS = 45 * 60 * 1000; // retries replay the original t, see Waffo docs

function b64ToBytes(b64) {
  const bin = atob(b64.replace(/\s+/g, ''));
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

function pemBody(pem) {
  return b64ToBytes(String(pem).replace(/\\n/g, '\n').replace(/-----[^-]+-----/g, ''));
}

const RSA = { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' };

export async function importPublicKey(pem) {
  return crypto.subtle.importKey('spki', pemBody(pem), RSA, false, ['verify']);
}

export async function createCheckoutSession(env, payload, fetchImpl = fetch) {
  const path = '/v1/actions/checkout/create-session';
  const body = JSON.stringify(payload);
  const headers = {
    'Content-Type': 'application/json',
    'X-Store-Slug': env.WAFFO_STORE_SLUG,
    'X-Environment': 'test',
  };
  const base = env.WAFFO_API_BASE || 'https://api.waffo.ai';
  const res = await fetchImpl(base + path, { method: 'POST', headers, body });
  const json = await res.json().catch(() => null);
  const data = json && json.data;
  if (!res.ok || !data || !data.checkoutUrl || typeof data.sessionId !== 'string' || !data.sessionId) {
    throw new Error(`Waffo create-session failed (HTTP ${res.status})`);
  }
  return data; // { sessionId, checkoutUrl, expiresAt }
}

export function parseSignatureHeader(header) {
  const out = {};
  for (const part of String(header || '').split(',')) {
    const i = part.indexOf('=');
    if (i > 0) out[part.slice(0, i).trim()] = part.slice(i + 1).trim();
  }
  return out;
}

// X-Waffo-Signature: t=<ms>,v1=<base64 RSA-SHA256 over `${t}.${rawBody}`>
export async function verifyWebhookSignature(rawBody, signatureHeader, publicKeyPem, now = Date.now()) {
  const { t, v1 } = parseSignatureHeader(signatureHeader);
  if (!t || !v1 || !/^\d+$/.test(t) || !publicKeyPem) return false;
  if (Math.abs(now - Number(t)) > WEBHOOK_TOLERANCE_MS) return false;
  try {
    const key = await importPublicKey(publicKeyPem);
    return await crypto.subtle.verify(RSA, key, b64ToBytes(v1), enc.encode(`${t}.${rawBody}`));
  } catch {
    return false;
  }
}
