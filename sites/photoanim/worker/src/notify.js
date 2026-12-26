// Order event notifications (payment succeeded / failed / refunded).
// Reuses the existing Resend email channel (RESEND_API_KEY + sender) with zero new secrets,
// persists every notification attempt to D1 (order_notifications), suppresses outbound sends
// in test mode by default, and exposes a pluggable notifier interface for future Feishu integration.
//
// Idempotency: a stable dedupe key (site, mode, provider, event type, source event id) is claimed
// with a D1 UNIQUE index BEFORE any sender runs. Replays and concurrent duplicates insert nothing
// and never call Resend. Distinct refunds/payments keep distinct keys, and that same key is sent
// as Resend's Idempotency-Key.

const RESEND_ENDPOINT = 'https://api.resend.com/emails';
export const DEFAULT_ALERT_EMAIL = 'xiaojunwang435@gmail.com';
export const RESEND_TIMEOUT_MS = 8000;

const EVENT_LABELS = {
  payment_succeeded: 'Payment succeeded',
  payment_failed: 'Payment failed',
  refund_succeeded: 'Refund succeeded',
};

function newNotificationId() {
  const bytes = new Uint8Array(12);
  crypto.getRandomValues(bytes);
  return 'ntf_' + Array.from(bytes, b => b.toString(16).padStart(2, '0')).join('');
}

export function formatAmount(amountCents, currency = 'USD') {
  const cur = String(currency || 'USD').trim().toUpperCase();
  if (!Number.isFinite(amountCents)) return `N/A ${cur}`;
  const value = (amountCents / 100).toFixed(2);
  const symbol = cur === 'USD' ? '$' : '';
  return `${symbol}${value} ${cur}`;
}

export function formatOrderSubject({ siteLabel, eventType, amountCents, currency = 'USD' }) {
  const label = EVENT_LABELS[eventType] || eventType;
  return `[${siteLabel}] ${label} ${formatAmount(amountCents, currency)}`;
}

export function formatOrderBody({ siteLabel, eventType, mode, orderId, amountCents, currency = 'USD', source = null, details = null, nowIso }) {
  const label = EVENT_LABELS[eventType] || eventType;
  const lines = [
    `Site: ${siteLabel}`,
    `Event: ${label} (${eventType})`,
    `Mode: ${mode}`,
    `Amount: ${formatAmount(amountCents, currency)}`,
    `Order ID: ${orderId || 'N/A'}`,
    `Time: ${nowIso}`,
  ];
  if (source) {
    lines.push(`Source: ${typeof source === 'string' ? source : JSON.stringify(source)}`);
  }
  if (details && typeof details === 'object') {
    for (const [k, v] of Object.entries(details)) {
      if (v !== undefined && v !== null && v !== '') lines.push(`${k}: ${v}`);
    }
  }
  return lines.join('\n');
}

// Stable across replays of one provider event. sourceEventId is preserved as-is (ids are case-sensitive).
// A missing source id is namespaced with the row id so unrelated events are not collapsed together.
export function buildNotificationDedupeKey({ site, mode, provider, eventType, sourceEventId, fallbackId }) {
  const modeNorm = mode === 'live' ? 'live' : 'test';
  const providerNorm = String(provider || '').trim().toLowerCase() || 'unknown';
  const siteNorm = String(site || '').trim();
  const eventNorm = String(eventType || '').trim();
  const source = String(sourceEventId || '').trim();
  const sourcePart = source || `missing:${fallbackId || 'none'}`;
  return `${siteNorm}:${modeNorm}:${providerNorm}:${eventNorm}:${sourcePart}`;
}

export function resendIdempotencyKey(dedupeKey) {
  return `order-alert:${dedupeKey}`;
}

function isUniqueConstraintError(err) {
  const msg = String((err && (err.message || (err.cause && err.cause.message))) || err || '');
  const code = String((err && err.code) || '');
  return /unique constraint failed/i.test(msg) || /SQLITE_CONSTRAINT/.test(code) || /D1_ERROR: UNIQUE/i.test(msg);
}

function resolveTimeoutMs(notification) {
  const raw = notification && notification.timeoutMs;
  return Number.isFinite(raw) && raw > 0 ? raw : RESEND_TIMEOUT_MS;
}

// Default email sender reusing the existing Resend configuration.
export async function sendOrderEmailViaResend(env, notification, fetchFn = fetch) {
  const from = (env && (env.ORDER_ALERT_EMAIL_FROM || env.FREE_PASS_EMAIL_FROM)) || '';
  const apiKey = (env && env.RESEND_API_KEY) || '';
  if (!apiKey || !from) {
    return { ok: false, status: 'skipped_unconfigured', channel: 'email', errorCode: 'EMAIL_NOT_CONFIGURED' };
  }
  const timeoutMs = resolveTimeoutMs(notification);
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  let res;
  try {
    res = await fetchFn(RESEND_ENDPOINT, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
        'Idempotency-Key': resendIdempotencyKey(notification.dedupeKey),
      },
      body: JSON.stringify({
        from,
        to: [notification.recipient],
        subject: notification.subject,
        text: notification.text,
      }),
      signal: controller.signal,
    });
  } catch (err) {
    if (controller.signal.aborted || (err && err.name === 'AbortError')) {
      console.error('ORDER_ALERT_EMAIL_TIMEOUT');
      return { ok: false, status: 'failed', channel: 'email', errorCode: 'EMAIL_TIMEOUT' };
    }
    console.error('ORDER_ALERT_EMAIL_NETWORK_ERROR');
    return { ok: false, status: 'failed', channel: 'email', errorCode: 'EMAIL_NETWORK_ERROR' };
  } finally {
    clearTimeout(timer);
  }
  if (!res.ok) {
    console.error('ORDER_ALERT_EMAIL_HTTP_ERROR', res.status);
    return { ok: false, status: 'failed', channel: 'email', errorCode: `EMAIL_HTTP_${res.status}` };
  }
  return { ok: true, status: 'sent', channel: 'email', errorCode: null };
}

// Pluggable notifier factory: pass custom channel senders (e.g. a future Feishu bot sender)
// alongside or instead of email without changing webhook call sites.
export function createOrderNotifier(senders = [sendOrderEmailViaResend]) {
  return async function dispatch(env, notification, fetchFn = fetch) {
    const results = [];
    for (const sender of senders) {
      if (typeof sender !== 'function') continue;
      try {
        results.push(await sender(env, notification, fetchFn));
      } catch {
        console.error('ORDER_ALERT_SENDER_ERROR');
        results.push({ ok: false, status: 'failed', channel: 'custom', errorCode: 'SENDER_THROW' });
      }
    }
    return results[0] || { ok: false, status: 'skipped_unconfigured', channel: 'email', errorCode: 'NO_SENDER' };
  };
}

const defaultNotifier = createOrderNotifier([sendOrderEmailViaResend]);

async function claimNotificationSlot(env, row) {
  if (!env || !env.DB) return { claimed: true, skippedDb: true };
  try {
    const result = await env.DB.prepare(
      `INSERT INTO order_notifications (
         id, site, event_type, mode, provider, source_event_id, dedupe_key, order_id,
         amount_cents, currency, source_json, channel, recipient, subject, status,
         error_code, payload_json, created_at
       ) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10, ?11, ?12, ?13, ?14, ?15, ?16, ?17, ?18)`
    ).bind(
      row.id, row.site, row.eventType, row.mode, row.provider, row.sourceEventId, row.dedupeKey, row.orderId,
      row.amountCents, row.currency, row.sourceJson, row.channel, row.recipient, row.subject, 'pending',
      null, row.payloadJson, row.nowIso
    ).run();
    const changes = result && result.meta ? Number(result.meta.changes) : 0;
    return { claimed: changes > 0 };
  } catch (err) {
    if (isUniqueConstraintError(err)) return { claimed: false };
    throw err;
  }
}

async function finalizeNotification(env, id, outcome) {
  if (!env || !env.DB) return;
  try {
    await env.DB.prepare(
      `UPDATE order_notifications SET status = ?1, error_code = ?2, channel = ?3 WHERE id = ?4`
    ).bind(outcome.status || 'failed', outcome.errorCode || null, outcome.channel || 'email', id).run();
  } catch {
    console.error('ORDER_ALERT_DB_WRITE_FAILED');
  }
}

export async function notifyOrderEvent(env, {
  site = 'photoanim',
  siteLabel = 'PhotoAnim',
  eventType,
  mode = 'test',
  orderId = null,
  amountCents = null,
  currency = 'USD',
  source = null,
  details = null,
  provider = null,
  sourceEventId = null,
}, deps = {}) {
  const id = newNotificationId();
  const nowIso = deps.nowIso || new Date(deps.now ? deps.now() : Date.now()).toISOString();
  const normalizedMode = mode === 'live' ? 'live' : 'test';
  const resolvedProvider = String(provider || (details && details.provider) || '').trim().toLowerCase() || 'unknown';
  const resolvedSourceEventId = String(sourceEventId || '').trim() || null;
  const dedupeKey = buildNotificationDedupeKey({
    site, mode: normalizedMode, provider: resolvedProvider, eventType,
    sourceEventId: resolvedSourceEventId, fallbackId: id,
  });
  const recipient = (env && env.ORDER_ALERT_EMAIL_TO) || DEFAULT_ALERT_EMAIL;
  const subject = formatOrderSubject({ siteLabel, eventType, amountCents, currency });
  const text = formatOrderBody({
    siteLabel, eventType, mode: normalizedMode, orderId, amountCents, currency, source, details, nowIso,
  });
  const sourceJson = source ? (typeof source === 'string' ? source : JSON.stringify(source)) : null;
  const payloadJson = JSON.stringify({
    eventType, mode: normalizedMode, orderId, amountCents, currency,
    provider: resolvedProvider, sourceEventId: resolvedSourceEventId, dedupeKey, details,
  });
  const storedAmount = Number.isFinite(amountCents) ? Math.trunc(amountCents) : null;
  const storedCurrency = String(currency || 'USD').toUpperCase();

  const notification = {
    id, site, siteLabel, eventType, mode: normalizedMode, orderId, amountCents, currency,
    recipient, subject, text, sourceJson, nowIso, dedupeKey,
    provider: resolvedProvider, sourceEventId: resolvedSourceEventId,
    timeoutMs: Number.isFinite(deps.timeoutMs) ? deps.timeoutMs : RESEND_TIMEOUT_MS,
  };

  let claim;
  try {
    claim = await claimNotificationSlot(env, {
      id, site, eventType, mode: normalizedMode, provider: resolvedProvider,
      sourceEventId: resolvedSourceEventId, dedupeKey, orderId,
      amountCents: storedAmount, currency: storedCurrency, sourceJson,
      channel: 'email', recipient, subject, payloadJson, nowIso,
    });
  } catch {
    console.error('ORDER_ALERT_DB_WRITE_FAILED');
    return {
      id, subject, dedupeKey, deduplicated: false, ok: false,
      status: 'failed', channel: 'email', errorCode: 'CLAIM_FAILED',
    };
  }
  if (!claim.claimed) {
    return {
      id: null, subject, dedupeKey, deduplicated: true, ok: true,
      status: 'duplicate_skipped', channel: 'email', errorCode: null,
    };
  }

  const allowTestSend = Boolean(env && env.ORDER_ALERT_SEND_IN_TEST === 'true');
  let outcome;
  if (normalizedMode !== 'live' && !allowTestSend) {
    outcome = { ok: true, status: 'skipped_test_mode', channel: 'email', errorCode: null };
  } else {
    const notifier = typeof deps.notifier === 'function' ? deps.notifier : defaultNotifier;
    const fetchFn = deps.fetch || fetch;
    outcome = await notifier(env, notification, fetchFn);
  }

  if (!claim.skippedDb) await finalizeNotification(env, id, outcome);
  return { id, subject, dedupeKey, deduplicated: false, ...outcome };
}

// Run a notification task off the webhook response when ctx.waitUntil exists.
// Tests and direct callers that omit ctx await the task inline.
export async function runNotificationTask(ctx, taskFactory) {
  const task = Promise.resolve().then(() => taskFactory()).catch(() => {
    console.error('ORDER_ALERT_FAILED');
    return { ok: false, status: 'failed', errorCode: 'NOTIFY_THROW', deduplicated: false };
  });
  if (ctx && typeof ctx.waitUntil === 'function') {
    try {
      ctx.waitUntil(task);
      return { scheduled: true, status: 'scheduled', ok: true, deduplicated: false };
    } catch {
      return task;
    }
  }
  return task;
}

export function scheduleOrderNotification(env, event, deps = {}) {
  return runNotificationTask(deps && deps.ctx, () => notifyOrderEvent(env, event, deps || {}));
}
