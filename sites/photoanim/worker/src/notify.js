// Order event notifications (payment succeeded / failed / refunded).
// Reuses the existing Resend email channel (RESEND_API_KEY + sender) with zero new secrets,
// persists every notification attempt to D1 (order_notifications), suppresses outbound sends
// in test mode by default, and exposes a pluggable notifier interface for future Feishu integration.

const RESEND_ENDPOINT = 'https://api.resend.com/emails';
export const DEFAULT_ALERT_EMAIL = 'xiaojunwang435@gmail.com';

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

// Default email sender reusing the existing Resend configuration.
export async function sendOrderEmailViaResend(env, notification, fetchFn = fetch) {
  const from = (env && (env.ORDER_ALERT_EMAIL_FROM || env.FREE_PASS_EMAIL_FROM)) || '';
  const apiKey = (env && env.RESEND_API_KEY) || '';
  if (!apiKey || !from) {
    return { ok: false, status: 'skipped_unconfigured', channel: 'email', errorCode: 'EMAIL_NOT_CONFIGURED' };
  }
  let res;
  try {
    res = await fetchFn(RESEND_ENDPOINT, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
        'Idempotency-Key': `order-alert:${notification.site}:${notification.eventType}:${notification.orderId || notification.id}`,
      },
      body: JSON.stringify({
        from,
        to: [notification.recipient],
        subject: notification.subject,
        text: notification.text,
      }),
    });
  } catch {
    console.error('ORDER_ALERT_EMAIL_NETWORK_ERROR');
    return { ok: false, status: 'failed', channel: 'email', errorCode: 'EMAIL_NETWORK_ERROR' };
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
}, deps = {}) {
  const id = newNotificationId();
  const nowIso = deps.nowIso || new Date(deps.now ? deps.now() : Date.now()).toISOString();
  const normalizedMode = mode === 'live' ? 'live' : 'test';
  const recipient = (env && env.ORDER_ALERT_EMAIL_TO) || DEFAULT_ALERT_EMAIL;
  const subject = formatOrderSubject({ siteLabel, eventType, amountCents, currency });
  const text = formatOrderBody({
    siteLabel, eventType, mode: normalizedMode, orderId, amountCents, currency, source, details, nowIso,
  });
  const sourceJson = source ? (typeof source === 'string' ? source : JSON.stringify(source)) : null;
  const payloadJson = JSON.stringify({ eventType, mode: normalizedMode, orderId, amountCents, currency, details });

  const notification = {
    id, site, siteLabel, eventType, mode: normalizedMode, orderId, amountCents, currency,
    recipient, subject, text, sourceJson, nowIso,
  };

  const allowTestSend = Boolean(env && env.ORDER_ALERT_SEND_IN_TEST === 'true');
  let outcome;
  if (normalizedMode !== 'live' && !allowTestSend) {
    outcome = { ok: true, status: 'skipped_test_mode', channel: 'email', errorCode: null };
  } else {
    const notifier = typeof deps.notifier === 'function' ? deps.notifier : defaultNotifier;
    const fetchFn = deps.fetch || fetch;
    outcome = await notifier(env, notification, fetchFn);
  }

  if (env && env.DB) {
    try {
      await env.DB.prepare(
        `INSERT INTO order_notifications (
           id, site, event_type, mode, order_id, amount_cents, currency, source_json,
           channel, recipient, subject, status, error_code, payload_json, created_at
         ) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10, ?11, ?12, ?13, ?14, ?15)`
      ).bind(
        id, site, eventType, normalizedMode, orderId,
        Number.isFinite(amountCents) ? Math.trunc(amountCents) : null,
        String(currency || 'USD').toUpperCase(),
        sourceJson,
        outcome.channel || 'email',
        recipient,
        subject,
        outcome.status || 'failed',
        outcome.errorCode || null,
        payloadJson,
        nowIso
      ).run();
    } catch {
      console.error('ORDER_ALERT_DB_WRITE_FAILED');
    }
  }

  return { id, subject, ...outcome };
}
