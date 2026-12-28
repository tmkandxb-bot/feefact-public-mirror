import { handleEvent } from './funnel.js';
// PhotoAnim API Worker: /api/convert, /api/quota, /api/send-code, /api/verify-code, /api/free-pass,
// /api/checkout, /api/waffo-webhook, /api/dodo-webhook, /api/order-status,
// /api/credits/status, /api/credits/recover, /api/history.
//
// Images are processed strictly in memory via Gemini Vision and NEVER persisted.
import { CURRENCY, PLANS, QUOTAS, DISCLAIMER, getPlan, productIdForPlan, waffoProductIdForPlan, planForProductId } from './pricing.js';
import { isDodoTestMode, dodoMode, createCheckoutSession, cancelSubscription, verifyDodoWebhook } from './dodo.js';
import {
  resolveWaffoMode, waffoConfig, isWaffoApiConfigured, scanPrompt, createWaffoCheckoutSession, verifyWaffoWebhook,
  SCAN_PROMPT_MAX_CHARS,
} from './waffo.js';
import { convertImageToPrompts } from './gemini.js';
import { isEmailConfigured, sendVerificationEmail } from './email.js';
import { canonicalEmail, emailDomainRefusal } from './email-domains.js';
import { notifyOrderEvent, scheduleOrderNotification, runNotificationTask } from './notify.js';

const enc = new TextEncoder();
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
// Free-pass mailboxes: dot-separated atoms on both sides (no leading, trailing or doubled dots),
// local part at most 64 characters, hostname labels without leading or trailing hyphens.
const FREE_PASS_EMAIL_RE = /^(?=[^@]{1,64}@)[a-z0-9!#$%&'*+/=?^_`{|}~-]+(?:\.[a-z0-9!#$%&'*+/=?^_`{|}~-]+)*@(?:[a-z0-9](?:[a-z0-9-]*[a-z0-9])?\.)+[a-z]{2,}$/;
const TOKEN_RE = /^[A-Za-z0-9_-]{32,128}$/;
const ORDER_RE = /^pa_ord_[a-f0-9]{24}$/;
const CREDIT_CODE_RE = /^PA-[A-Z0-9]{4}-[A-Z0-9]{4}-[A-Z0-9]{4}$/;
const VERIFY_CODE_RE = /^\d{6}$/;
const VERIFY = Object.freeze({
  CODE_TTL_MS: 10 * 60 * 1000,
  RESEND_COOLDOWN_MS: 60 * 1000,
  WINDOW_MS: 24 * 60 * 60 * 1000,
  MAX_SENDS_PER_EMAIL: 5,     // per rolling 24 h
  MAX_SENDS_PER_IP: 10,       // per rolling 24 h
  MAX_ATTEMPTS: 5,            // wrong guesses per code
});
const CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const GUEST_GLOBAL_SUBJECT = 'guest_global';

function allowedOrigin(request, env) {
  const origin = request.headers.get('Origin') || '';
  if (!origin) return null;
  const configured = String((env && env.SITE_ORIGIN) || 'https://photoanim.net').replace(/\/$/, '');
  if (origin === configured) return origin;
  if (origin === 'https://photoanim.net' || origin === 'https://www.photoanim.net') return origin;
  if (/^https:\/\/(?:[a-z0-9-]+\.)?photoanim(?:-[a-z0-9-]+)?\.pages\.dev$/i.test(origin)) return origin;
  if (isDodoTestMode(env) && /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/i.test(origin)) {
    return origin;
  }
  return null;
}

function corsHeaders(request, env) {
  const origin = allowedOrigin(request, env);
  const h = {
    'Access-Control-Allow-Methods': 'GET, POST, DELETE, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, X-Credit-Code, X-Client-Token, X-Client-Id',
    'Access-Control-Max-Age': '86400',
    Vary: 'Origin',
  };
  if (origin) h['Access-Control-Allow-Origin'] = origin;
  return h;
}

function json(body, status = 200, request = null, env = null) {
  const headers = {
    'Content-Type': 'application/json',
    'Cache-Control': 'no-store',
    ...(request ? corsHeaders(request, env) : {}),
  };
  return new Response(JSON.stringify(body), { status, headers });
}

async function sha256Hex(str) {
  const digest = new Uint8Array(await crypto.subtle.digest('SHA-256', enc.encode(str)));
  return Array.from(digest, b => b.toString(16).padStart(2, '0')).join('');
}

function randomHex(byteLen) {
  const b = crypto.getRandomValues(new Uint8Array(byteLen));
  return Array.from(b, x => x.toString(16).padStart(2, '0')).join('');
}

function generateCreditCode() {
  const bytes = crypto.getRandomValues(new Uint8Array(12));
  let raw = '';
  for (let i = 0; i < 12; i++) raw += CODE_ALPHABET[bytes[i] % CODE_ALPHABET.length];
  return `PA-${raw.slice(0, 4)}-${raw.slice(4, 8)}-${raw.slice(8, 12)}`;
}

function normalizeCreditCode(val) {
  return String(val || '').trim().toUpperCase();
}

function utcDay(nowMs = Date.now()) {
  return new Date(nowMs).toISOString().slice(0, 10);
}

function canonicalIso(value) {
  const ms = value ? Date.parse(String(value)) : NaN;
  return Number.isFinite(ms) ? new Date(ms).toISOString() : null;
}

// A Pro credit code holds two separate facts about its subscription period:
//   subscription_expires_at  until when access is confirmed (the paid-through time), and
//   usage_period_start       when the usage period the 1,000 conversions are counted in began
//                            (NULL: the first period, which counts everything).
// They move independently, and each only ever moves forward. The access end follows the latest
// end Dodo has confirmed through any signal. The usage period start follows the latest service
// period start of a confirmed renewal. Conversions are stored with their time (pro_usage), and
// the count of a period is the conversions made since its start. So a renewal is attributed by
// the time Dodo says its period began, not by when its webhook arrived: conversions made after
// that time and before the confirmation count against the new 1,000; an extension of the
// current period, of any length, changes nothing about the count.
//
// Renewals are told apart by their period start alone. The two signals of one renewal
// (subscription.renewed and its payment.succeeded) report the same start, so the second one
// changes nothing; a later renewal has a later start, however short the period and whether or
// not Dodo names its payment; an old renewal delivered late has an earlier start and is ignored.
//
// All of it is decided inside the UPDATE, against the row's current values, never against values
// read earlier: signals handled at the same time, late or out of order cannot undo each other.
// `end` and `start` are SQL parameters holding canonical ISO times (or NULL). `start` is given
// only for a confirmed renewal; a statement without it must not bind it.
function proPeriodSetSql({ end, start = null }) {
  const expires = `subscription_expires_at = CASE
      WHEN ${end} IS NULL THEN subscription_expires_at
      WHEN julianday(subscription_expires_at) IS NULL
        OR julianday(${end}) > julianday(subscription_expires_at) THEN ${end}
      ELSE subscription_expires_at
    END`;
  if (!start) return expires;
  return `usage_period_start = CASE
      WHEN ${start} IS NOT NULL
        AND (usage_period_start IS NULL OR julianday(${start}) > julianday(usage_period_start)) THEN ${start}
      ELSE usage_period_start
    END,
    ${expires}`;
}

// Conversions a Pro credit code has used in its current usage period, read against the row's
// current period start.
const PRO_USED_SQL = `SELECT COALESCE(SUM(p.count), 0) AS used
  FROM pro_usage p
  WHERE p.credit_code_id = ?1
    AND julianday(p.used_at) >= COALESCE(
      (SELECT julianday(c.usage_period_start) FROM credit_codes c WHERE c.id = ?1), 0)`;

async function proUsed(env, creditCodeId) {
  const row = await env.DB.prepare(PRO_USED_SQL).bind(creditCodeId).first();
  return row ? Number(row.used) : 0;
}

// Keeps subscriptions.next_billing_date equal to the access end the credit code now holds, so
// the two tables never disagree. Runs in the same batch, right after the credit code update.
function syncNextBillingDateSql() {
  return `UPDATE subscriptions
          SET next_billing_date = (
            SELECT c.subscription_expires_at FROM credit_codes c WHERE c.id = subscriptions.credit_code_id
          )
          WHERE dodo_subscription_id = ?1 AND mode = ?2
            AND credit_code_id IS NOT NULL AND status != 'refunded'`;
}

// Pro Monthly usage is counted per confirmed billing period. There is no calendar-month
// fallback: without an access end that is still in the future, the period is unconfirmed and
// nothing can be converted against it.
function proPeriod(cc, nowMs = Date.now()) {
  const end = canonicalIso(cc.subscription_expires_at);
  if (!end || Date.parse(end) <= nowMs) return null;
  return { end, start: canonicalIso(cc.usage_period_start) };
}

function isSubActive(cc, nowMs = Date.now()) {
  if (!cc || !cc.subscription_status) return false;
  if (cc.subscription_status === 'active') return true;
  if (cc.subscription_status === 'cancelled' && cc.subscription_expires_at) {
    const exp = Date.parse(cc.subscription_expires_at);
    return Number.isFinite(exp) && exp > nowMs;
  }
  return false;
}

function featuresForTier(tier) {
  const paid = tier === 'pro_monthly' || tier === 'credits';
  return {
    batchMax: paid ? QUOTAS.PAID_BATCH_MAX : QUOTAS.FREE_BATCH_MAX,
    allFormats: paid,
    formats: paid ? [...QUOTAS.ALL_FORMATS] : [...QUOTAS.FREE_FORMATS],
    lockedFormats: paid ? [] : QUOTAS.ALL_FORMATS.filter(f => !QUOTAS.FREE_FORMATS.includes(f)),
    history: paid,
  };
}

function bytesToBase64(bytes) {
  let bin = '';
  const chunk = 0x8000;
  for (let i = 0; i < bytes.length; i += chunk) {
    bin += String.fromCharCode(...bytes.subarray(i, i + chunk));
  }
  return btoa(bin);
}

function estimateBase64Bytes(b64) {
  const cleaned = b64.replace(/\s+/g, '');
  if (!cleaned || !/^[A-Za-z0-9+/]+={0,2}$/.test(cleaned) || cleaned.length % 4 !== 0) {
    return -1;
  }
  const padding = cleaned.endsWith('==') ? 2 : cleaned.endsWith('=') ? 1 : 0;
  return (cleaned.length * 3) / 4 - padding;
}

function clientIp(request) {
  return request.headers.get('CF-Connecting-IP') ||
    (request.headers.get('X-Forwarded-For') || '').split(',')[0].trim() || '';
}

async function resolveCaller(request, env, overrides = {}, nowMs = Date.now()) {
  const mode = activePaymentMode(env);
  if (!mode) return { error: 'Payment mode is not configured.', status: 503 };
  const rawCode = overrides.creditCode ||
    request.headers.get('X-Credit-Code') ||
    new URL(request.url).searchParams.get('code') || '';

  if (rawCode) {
    const code = normalizeCreditCode(rawCode);
    if (!CREDIT_CODE_RE.test(code)) {
      return { error: 'Invalid credit code format.', status: 401 };
    }
    const codeHash = await sha256Hex(code);
    const cc = await env.DB.prepare(
      'SELECT * FROM credit_codes WHERE code_hash = ?1 AND mode = ?2'
    ).bind(codeHash, mode).first();
    if (!cc) {
      return { error: 'Credit code not found.', status: 401 };
    }
    if (isSubActive(cc, nowMs)) {
      const subjectKey = 'pro:' + cc.id;
      const period = proPeriod(cc, nowMs);
      if (!period) {
        // Subscription is active but its current billing period is not confirmed (no period end
        // on record, or the recorded one has passed and no renewal has been seen yet).
        return {
          tier: 'pro_monthly',
          isPaid: true,
          creditCodeRow: cc,
          subjectKey,
          periodConfirmed: false,
          limit: QUOTAS.PRO_MONTHLY_LIMIT,
          used: null,
          remaining: null,
          creditsBalance: cc.credits_balance,
          subscriptionStatus: cc.subscription_status,
          subscriptionExpiresAt: cc.subscription_expires_at,
        };
      }
      const used = await proUsed(env, cc.id);
      return {
        tier: 'pro_monthly',
        isPaid: true,
        creditCodeRow: cc,
        subjectKey,
        periodConfirmed: true,
        limit: QUOTAS.PRO_MONTHLY_LIMIT,
        used,
        remaining: Math.max(0, QUOTAS.PRO_MONTHLY_LIMIT - used),
        creditsBalance: cc.credits_balance,
        subscriptionStatus: cc.subscription_status,
        subscriptionExpiresAt: cc.subscription_expires_at,
      };
    }
    if (cc.credits_balance > 0) {
      return {
        tier: 'credits',
        isPaid: true,
        creditCodeRow: cc,
        remaining: cc.credits_balance,
        creditsBalance: cc.credits_balance,
        subscriptionStatus: cc.subscription_status,
        subscriptionExpiresAt: cc.subscription_expires_at,
      };
    }
    return {
      tier: 'credits_exhausted',
      isPaid: false,
      creditCodeRow: cc,
      remaining: 0,
      creditsBalance: 0,
      subscriptionStatus: cc.subscription_status,
      subscriptionExpiresAt: cc.subscription_expires_at,
    };
  }

  const clientToken = String(
    overrides.clientToken || request.headers.get('X-Client-Token') || ''
  ).trim();
  if (clientToken && TOKEN_RE.test(clientToken)) {
    const fp = await env.DB.prepare(
      'SELECT email FROM free_passes WHERE token_hash = ?1 AND verified_at IS NOT NULL'
    ).bind(await sha256Hex(clientToken)).first();
    if (fp) {
      const subjectKey = 'free:' + await sha256Hex(fp.email);
      const ip = clientIp(request);
      const ipSubjectKey = ip ? 'free_ip:' + await sha256Hex(ip) : null;
      const bucket = utcDay(nowMs);
      const usage = await env.DB.prepare(
        'SELECT used_count FROM quota_usage WHERE subject_key = ?1 AND bucket = ?2'
      ).bind(subjectKey, bucket).first();
      const ipUsage = ipSubjectKey
        ? await env.DB.prepare(
          'SELECT used_count FROM quota_usage WHERE subject_key = ?1 AND bucket = ?2'
        ).bind(ipSubjectKey, bucket).first()
        : null;
      const used = Math.max(usage ? usage.used_count : 0, ipUsage ? ipUsage.used_count : 0);
      return {
        tier: 'free',
        isPaid: false,
        email: fp.email,
        subjectKey,
        ipSubjectKey,
        bucket,
        limit: QUOTAS.FREE_DAILY_LIMIT,
        used,
        remaining: Math.max(0, QUOTAS.FREE_DAILY_LIMIT - used),
      };
    }
  }

  const ip = clientIp(request);
  const clientId = (request.headers.get('X-Client-Id') || '').trim();
  const guestSeed = ip || clientId || 'anonymous';
  const subjectKey = 'guest:' + await sha256Hex(guestSeed);
  const bucket = 'lifetime';
  const dailyBucket = utcDay(nowMs);
  const usage = await env.DB.prepare(
    'SELECT used_count FROM quota_usage WHERE subject_key = ?1 AND bucket = ?2'
  ).bind(subjectKey, bucket).first();
  const globalUsage = await env.DB.prepare(
    'SELECT used_count FROM quota_usage WHERE subject_key = ?1 AND bucket = ?2'
  ).bind(GUEST_GLOBAL_SUBJECT, dailyBucket).first();
  const used = usage ? usage.used_count : 0;
  const globalUsed = globalUsage ? globalUsage.used_count : 0;
  const personalRemaining = Math.max(0, QUOTAS.GUEST_LIFETIME_LIMIT - used);
  const globalRemaining = Math.max(0, QUOTAS.GUEST_GLOBAL_DAILY_LIMIT - globalUsed);
  return {
    tier: 'guest',
    isPaid: false,
    subjectKey,
    bucket,
    dailyBucket,
    limit: QUOTAS.GUEST_LIFETIME_LIMIT,
    used,
    remaining: Math.min(personalRemaining, globalRemaining),
  };
}

const ROLLBACK_MAX_ATTEMPTS = 3;

async function reserveQuota(env, caller, count, nowIso, conversionId = null) {
  if (caller.tier === 'credits') {
    const ledgerId = `pa_led_${randomHex(12)}`;
    const stmts = [
      env.DB.prepare(
        `UPDATE credit_codes
         SET credits_balance = credits_balance - ?1, updated_at = ?2
         WHERE id = ?3 AND credits_balance >= ?1`
      ).bind(count, nowIso, caller.creditCodeRow.id),
      env.DB.prepare(
        `INSERT INTO credit_ledger (id, credit_code_id, mode, delta, balance_after, reason, ref_id, created_at)
         SELECT ?1, c.id, c.mode, -?2, c.credits_balance, 'convert_deduct', ?3, ?4
         FROM credit_codes c
         WHERE c.id = ?5 AND changes() > 0`
      ).bind(ledgerId, count, conversionId, nowIso, caller.creditCodeRow.id),
    ];
    if (conversionId) {
      stmts.push(
        env.DB.prepare(
          `INSERT OR IGNORE INTO credit_conversions (conversion_id, credit_code_id, count, status, created_at, updated_at)
           SELECT ?1, ?2, ?3, 'in_flight', ?4, ?4
           WHERE EXISTS (
             SELECT 1 FROM credit_ledger
             WHERE id = ?5 AND credit_code_id = ?2 AND reason = 'convert_deduct'
           )`
        ).bind(conversionId, caller.creditCodeRow.id, count, nowIso, ledgerId)
      );
    }
    const res = await env.DB.batch(stmts);
    if (!res || !res[0] || !res[0].meta || res[0].meta.changes === 0) {
      return { ok: false, code: 'INSUFFICIENT_CREDITS' };
    }
    return { ok: true };
  }
  if (caller.tier === 'credits_exhausted') {
    return { ok: false, code: 'INSUFFICIENT_CREDITS' };
  }

  if (caller.tier === 'pro_monthly') {
    if (!caller.periodConfirmed) return { ok: false, code: 'PRO_PERIOD_UNCONFIRMED' };
    // Pro Monthly (1,000 per billing period): one statement records the conversions with their
    // time only if the credit code is still subscribed with access that has not ended and the
    // current usage period has room for them, all read from the row as it is now. A refund
    // landing in between cannot be spent against; a renewal landing in between is simply the
    // period the conversions count in. They are recorded no earlier than the start of that
    // period, so a request that began just before a renewal was confirmed is counted in the
    // period whose allowance it was checked against.
    const cc = caller.creditCodeRow;
    const reservationId = crypto.randomUUID();
    caller.proReservationId = reservationId;
    const ins = await env.DB.prepare(
      `INSERT INTO pro_usage (id, credit_code_id, used_at, count)
       SELECT ?1, ?2,
         COALESCE((
           SELECT c.usage_period_start FROM credit_codes c
           WHERE c.id = ?2 AND julianday(c.usage_period_start) > julianday(?3)
         ), ?3),
         ?4
       WHERE EXISTS (
           SELECT 1 FROM credit_codes c
           WHERE c.id = ?2 AND c.subscription_status IN ('active', 'cancelled')
             AND julianday(c.subscription_expires_at) > julianday(?3)
         )
         AND (
           SELECT COALESCE(SUM(p.count), 0) FROM pro_usage p
           WHERE p.credit_code_id = ?2
             AND julianday(p.used_at) >= COALESCE(
               (SELECT julianday(c.usage_period_start) FROM credit_codes c WHERE c.id = ?2), 0)
         ) + ?4 <= ?5`
    ).bind(reservationId, cc.id, nowIso, count, caller.limit).run();
    if (ins.meta && ins.meta.changes > 0) {
      return { ok: true };
    }
    caller.proReservationId = null;
    const current = await env.DB.prepare(
      'SELECT subscription_status, subscription_expires_at FROM credit_codes WHERE id = ?1'
    ).bind(cc.id).first();
    const currentEnd = current ? canonicalIso(current.subscription_expires_at) : null;
    const stillEntitled = current &&
      (current.subscription_status === 'active' || current.subscription_status === 'cancelled') &&
      currentEnd !== null && Date.parse(currentEnd) > Date.parse(nowIso);
    return { ok: false, code: stillEntitled ? 'PRO_MONTHLY_LIMIT_REACHED' : 'PRO_SUBSCRIPTION_CHANGED' };
  }

  // Guest (lifetime limit 1, plus the shared UTC-day cap of 200) or Free (daily limit 5).
  // The marker, every key increment, and any partial undo commit in one batch: a lost
  // acknowledgement cannot leave the first key incremented while cron decrements it again,
  // and the guest trial marker cannot commit apart from its counter.
  const convId = conversionId || `pa_conv_${randomHex(12)}`;
  const opToken = `op:${randomHex(16)}`;
  const ipKey = caller.ipSubjectKey || null;
  const dailyKey = caller.tier === 'guest' ? GUEST_GLOBAL_SUBJECT : null;
  const dailyBucket = caller.tier === 'guest' ? caller.dailyBucket : null;
  const reserveStmts = [
    env.DB.prepare(
      `INSERT OR IGNORE INTO quota_usage (subject_key, bucket, used_count, updated_at)
       VALUES (?1, ?2, 0, ?3)`
    ).bind(caller.subjectKey, caller.bucket, nowIso),
  ];
  if (ipKey) {
    reserveStmts.push(env.DB.prepare(
      `INSERT OR IGNORE INTO quota_usage (subject_key, bucket, used_count, updated_at)
       VALUES (?1, ?2, 0, ?3)`
    ).bind(ipKey, caller.bucket, nowIso));
  }
  if (dailyKey) {
    reserveStmts.push(env.DB.prepare(
      `INSERT OR IGNORE INTO quota_usage (subject_key, bucket, used_count, updated_at)
       VALUES (?1, ?2, 0, ?3)`
    ).bind(dailyKey, dailyBucket, nowIso));
  }
  reserveStmts.push(
    env.DB.prepare(
      `INSERT INTO quota_reservations (
         conversion_id, subject_key, ip_subject_key, bucket, daily_bucket, count, status, created_at, updated_at
       )
       SELECT ?1, ?2, ?3, ?4, ?5, ?6, 'reserving', ?7, ?7
       WHERE NOT EXISTS (SELECT 1 FROM quota_reservations WHERE conversion_id = ?1)`
    ).bind(convId, caller.subjectKey, ipKey, caller.bucket, dailyBucket, count, nowIso),
    env.DB.prepare(
      `UPDATE quota_usage
       SET used_count = used_count + ?1, updated_at = ?2
       WHERE subject_key = ?3 AND bucket = ?4
         AND used_count + ?1 <= ?5
         AND changes() > 0
         AND EXISTS (
           SELECT 1 FROM quota_reservations
           WHERE conversion_id = ?6 AND status = 'reserving'
         )`
    ).bind(count, opToken, caller.subjectKey, caller.bucket, caller.limit, convId)
  );
  if (ipKey) {
    reserveStmts.push(env.DB.prepare(
      `UPDATE quota_usage
       SET used_count = used_count + ?1, updated_at = ?2
       WHERE subject_key = ?3 AND bucket = ?4
         AND used_count + ?1 <= ?5
         AND changes() > 0`
    ).bind(count, opToken, ipKey, caller.bucket, caller.limit));
  }
  if (dailyKey) {
    reserveStmts.push(env.DB.prepare(
      `UPDATE quota_usage
       SET used_count = used_count + ?1, updated_at = ?2
       WHERE subject_key = ?3 AND bucket = ?4
         AND used_count + ?1 <= ?5
         AND changes() > 0`
    ).bind(count, opToken, dailyKey, dailyBucket, QUOTAS.GUEST_GLOBAL_DAILY_LIMIT));
  }
  const undoTouched = (key, bucket) => env.DB.prepare(
    `UPDATE quota_usage
     SET used_count = CASE WHEN used_count >= ?1 THEN used_count - ?1 ELSE 0 END,
         updated_at = ?2
     WHERE subject_key = ?3 AND bucket = ?4 AND updated_at = ?5
       AND EXISTS (
         SELECT 1 FROM quota_reservations
         WHERE conversion_id = ?6 AND status = 'reserving'
       )`
  ).bind(count, nowIso, key, bucket, opToken, convId);
  reserveStmts.push(
    env.DB.prepare(
      `UPDATE quota_reservations
       SET status = 'reserved', updated_at = ?1
       WHERE conversion_id = ?2 AND status = 'reserving' AND changes() > 0`
    ).bind(nowIso, convId),
    undoTouched(caller.subjectKey, caller.bucket)
  );
  if (ipKey) reserveStmts.push(undoTouched(ipKey, caller.bucket));
  if (dailyKey) reserveStmts.push(undoTouched(dailyKey, dailyBucket));
  reserveStmts.push(
    env.DB.prepare(
      `UPDATE quota_usage
       SET updated_at = ?1
       WHERE bucket = ?2 AND updated_at = ?3
         AND EXISTS (
           SELECT 1 FROM quota_reservations
           WHERE conversion_id = ?4 AND status = 'reserved'
         )`
    ).bind(nowIso, caller.bucket, opToken, convId)
  );
  if (dailyKey) {
    reserveStmts.push(env.DB.prepare(
      `UPDATE quota_usage
       SET updated_at = ?1
       WHERE bucket = ?2 AND updated_at = ?3
         AND EXISTS (
           SELECT 1 FROM quota_reservations
           WHERE conversion_id = ?4 AND status = 'reserved'
         )`
    ).bind(nowIso, dailyBucket, opToken, convId));
  }
  reserveStmts.push(
    env.DB.prepare(
      `DELETE FROM quota_reservations
       WHERE conversion_id = ?1 AND status = 'reserving'`
    ).bind(convId)
  );
  await env.DB.batch(reserveStmts);
  const marker = await env.DB.prepare(
    'SELECT status FROM quota_reservations WHERE conversion_id = ?1'
  ).bind(convId).first();
  if (marker && marker.status === 'reserved') return { ok: true };
  if (caller.tier === 'guest') {
    const personal = await env.DB.prepare(
      'SELECT used_count FROM quota_usage WHERE subject_key = ?1 AND bucket = ?2'
    ).bind(caller.subjectKey, caller.bucket).first();
    if (personal && personal.used_count >= caller.limit) {
      return { ok: false, code: 'GUEST_QUOTA_EXCEEDED' };
    }
    const globalUsage = await env.DB.prepare(
      'SELECT used_count FROM quota_usage WHERE subject_key = ?1 AND bucket = ?2'
    ).bind(GUEST_GLOBAL_SUBJECT, caller.dailyBucket).first();
    if (globalUsage && globalUsage.used_count >= QUOTAS.GUEST_GLOBAL_DAILY_LIMIT) {
      return { ok: false, code: 'GUEST_GLOBAL_DAILY_LIMIT' };
    }
    return { ok: false, code: 'GUEST_QUOTA_EXCEEDED' };
  }
  return {
    ok: false,
    code: 'FREE_QUOTA_EXCEEDED',
  };
}

async function rollbackQuota(env, caller, count, nowIso, { reason = 'convert_refund', conversionId = null } = {}) {
  if (caller.tier === 'credits') {
    // Pay down any unapplied refund revocation debt before restoring credits_balance,
    // so in-flight failures during a partial refund never exceed granted - used - revoked.
    // Guarded per conversionId via credit_ledger so retrying after a lost D1 ack cannot
    // refund the same conversion twice.
    const ledgerId = `pa_led_${randomHex(12)}`;
    const stmts = [
      env.DB.prepare(
        `INSERT INTO credit_ledger (id, credit_code_id, mode, delta, balance_after, reason, ref_id, created_at)
         SELECT ?1, c.id, c.mode,
                CASE WHEN ?2 > c.credits_debt THEN ?2 - c.credits_debt ELSE 0 END,
                c.credits_balance + CASE WHEN ?2 > c.credits_debt THEN ?2 - c.credits_debt ELSE 0 END,
                ?3, ?4, ?5
         FROM credit_codes c
         WHERE c.id = ?6
           AND NOT EXISTS (SELECT 1 FROM orders WHERE credit_code_id = ?6 AND status = 'refunded')
           AND (?4 IS NULL OR EXISTS (
             SELECT 1 FROM credit_ledger
             WHERE ref_id = ?4 AND credit_code_id = ?6 AND reason = 'convert_deduct'
           ))
           AND (?4 IS NULL OR NOT EXISTS (
             SELECT 1 FROM credit_ledger
             WHERE ref_id = ?4 AND credit_code_id = ?6 AND reason LIKE 'convert_refund%'
           ))`
      ).bind(ledgerId, count, reason, conversionId, nowIso, caller.creditCodeRow.id),
      env.DB.prepare(
        `UPDATE credit_codes
         SET credits_balance = credits_balance + CASE WHEN ?1 > credits_debt THEN ?1 - credits_debt ELSE 0 END,
             credits_debt = CASE WHEN credits_debt > ?1 THEN credits_debt - ?1 ELSE 0 END,
             updated_at = ?2
         WHERE id = ?3 AND changes() > 0`
      ).bind(count, nowIso, caller.creditCodeRow.id),
    ];
    if (conversionId) {
      stmts.push(
        env.DB.prepare(
          `UPDATE credit_conversions
           SET status = 'refunded', updated_at = ?1
           WHERE conversion_id = ?2
             AND EXISTS (
               SELECT 1 FROM credit_ledger
               WHERE ref_id = ?2 AND credit_code_id = ?3 AND reason LIKE 'convert_refund%'
             )`
        ).bind(nowIso, conversionId, caller.creditCodeRow.id)
      );
    }
    const res = await env.DB.batch(stmts);
    if (res && res[0] && res[0].meta && res[0].meta.changes > 0) {
      return { ok: true, returned: true, verified: true };
    }
    if (conversionId) {
      const alreadyRefunded = await env.DB.prepare(
        `SELECT 1 FROM credit_ledger
         WHERE ref_id = ?1 AND credit_code_id = ?2 AND reason LIKE 'convert_refund%'
         LIMIT 1`
      ).bind(conversionId, caller.creditCodeRow.id).first();
      if (alreadyRefunded) {
        return { ok: true, returned: true, verified: true, alreadyReturned: true };
      }
      const deducted = await env.DB.prepare(
        `SELECT 1 FROM credit_ledger
         WHERE ref_id = ?1 AND credit_code_id = ?2 AND reason = 'convert_deduct'
         LIMIT 1`
      ).bind(conversionId, caller.creditCodeRow.id).first();
      if (!deducted) {
        return { ok: true, returned: true, verified: true, skippedReason: 'not_deducted' };
      }
    }
    const refundedOrder = await env.DB.prepare(
      "SELECT 1 FROM orders WHERE credit_code_id = ?1 AND status = 'refunded' LIMIT 1"
    ).bind(caller.creditCodeRow.id).first();
    if (refundedOrder) {
      return { ok: true, returned: false, skippedReason: 'order_refunded' };
    }
    return { ok: false, returned: false, verifyFailed: true };
  }
  if (caller.tier === 'pro_monthly') {
    // Removing the reservation's own row gives exactly its conversions back, once.
    if (caller.proReservationId) {
      const r = await env.DB.prepare('DELETE FROM pro_usage WHERE id = ?1').bind(caller.proReservationId).run();
      if (!r || !r.meta || r.meta.changes === 0) {
        return { ok: false, returned: false, verifyFailed: true };
      }
    }
    return { ok: true, returned: true, verified: true };
  }
  const keys = caller.ipSubjectKey ? [caller.subjectKey, caller.ipSubjectKey] : [caller.subjectKey];
  const guestDailyBucket = caller.tier === 'guest' ? caller.dailyBucket : null;
  const guestDailyDecrement = (requireChanges) => env.DB.prepare(
    `UPDATE quota_usage
     SET used_count = CASE WHEN used_count >= ?1 THEN used_count - ?1 ELSE 0 END,
         updated_at = ?2
     WHERE subject_key = ?3 AND bucket = ?4
       ${requireChanges ? 'AND changes() > 0' : ''}`
  ).bind(count, nowIso, GUEST_GLOBAL_SUBJECT, guestDailyBucket);
  if (conversionId) {
    // changes() ties each decrement to the reserved→rolled_back transition in this batch.
    // A retry whose wall-clock timestamp matches the committed attempt no longer matches.
    const stmts = [
      env.DB.prepare(
        `UPDATE quota_reservations
         SET status = 'rolled_back', updated_at = ?1
         WHERE conversion_id = ?2 AND status = 'reserved'`
      ).bind(nowIso, conversionId),
      ...keys.map(key => env.DB.prepare(
        `UPDATE quota_usage
         SET used_count = CASE WHEN used_count >= ?1 THEN used_count - ?1 ELSE 0 END,
             updated_at = ?2
         WHERE subject_key = ?3 AND bucket = ?4
           AND changes() > 0`
      ).bind(count, nowIso, key, caller.bucket)),
    ];
    if (guestDailyBucket) stmts.push(guestDailyDecrement(true));
    const res = await env.DB.batch(stmts);
    if (res && res[0] && res[0].meta && res[0].meta.changes > 0) {
      return { ok: true, returned: true, verified: true };
    }
    const existing = await env.DB.prepare(
      'SELECT status FROM quota_reservations WHERE conversion_id = ?1'
    ).bind(conversionId).first();
    if (existing && existing.status === 'rolled_back') {
      return { ok: true, returned: true, verified: true, alreadyReturned: true };
    }
    return { ok: false, returned: false, verifyFailed: true };
  }
  const rollbackStmts = keys.map(key => env.DB.prepare(
    `UPDATE quota_usage
     SET used_count = CASE WHEN used_count >= ?1 THEN used_count - ?1 ELSE 0 END,
         updated_at = ?2
     WHERE subject_key = ?3 AND bucket = ?4`
  ).bind(count, nowIso, key, caller.bucket));
  if (guestDailyBucket) rollbackStmts.push(guestDailyDecrement(false));
  const res = await env.DB.batch(rollbackStmts);
  const expected = rollbackStmts.length;
  const allUpdated = Array.isArray(res) && res.length === expected &&
    res.every(r => r && r.meta && r.meta.changes > 0);
  if (!allUpdated) {
    return { ok: false, returned: false, verifyFailed: true };
  }
  return { ok: true, returned: true, verified: true };
}

async function enqueuePendingQuotaRollback(env, caller, count, reason, conversionId, attempts, nowIso) {
  const id = `pa_rbk_${randomHex(12)}`;
  try {
    await env.DB.prepare(
      `INSERT INTO pending_quota_rollbacks (
         id, conversion_id, tier, credit_code_id, pro_reservation_id,
         subject_key, ip_subject_key, bucket, daily_bucket, count, reason,
         attempts, status, created_at, updated_at
       ) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10, ?11, ?12, 'pending', ?13, ?13)`
    ).bind(
      id,
      conversionId,
      caller.tier,
      caller.creditCodeRow ? caller.creditCodeRow.id : null,
      caller.proReservationId || null,
      caller.subjectKey || null,
      caller.ipSubjectKey || null,
      caller.bucket || null,
      caller.tier === 'guest' ? (caller.dailyBucket || null) : null,
      count,
      reason,
      attempts,
      nowIso
    ).run();
    return id;
  } catch {
    return null;
  }
}

export async function processPendingQuotaRollbacks(env, nowMs = Date.now(), { staleInFlightMs = 5 * 60 * 1000 } = {}) {
  if (!env.DB) return { processed: 0, resolved: 0, skipped: 0, failed: 0 };
  const nowIso = new Date(nowMs).toISOString();
  const pending = await env.DB.prepare(
    `SELECT * FROM pending_quota_rollbacks
     WHERE status = 'pending'
     ORDER BY created_at ASC
     LIMIT 50`
  ).all();
  const rows = (pending && pending.results) || [];
  let resolved = 0;
  let skipped = 0;
  let failed = 0;

  for (const row of rows) {
    try {
      if (row.tier === 'credits' && row.credit_code_id) {
        const ledgerId = `pa_led_${randomHex(12)}`;
        const refId = row.conversion_id || row.id;
        const stmts = [
          env.DB.prepare(
            `UPDATE pending_quota_rollbacks
             SET status = 'resolved', attempts = attempts + 1, updated_at = ?1, resolved_at = ?1
             WHERE id = ?2 AND status = 'pending'
               AND EXISTS (SELECT 1 FROM credit_codes WHERE id = ?3)
               AND NOT EXISTS (SELECT 1 FROM orders WHERE credit_code_id = ?3 AND status = 'refunded')
               AND (?5 IS NULL OR EXISTS (
                 SELECT 1 FROM credit_ledger
                 WHERE ref_id = ?5 AND credit_code_id = ?3 AND reason = 'convert_deduct'
               ))
               AND NOT EXISTS (
                 SELECT 1 FROM credit_ledger
                 WHERE ref_id = ?4 AND credit_code_id = ?3 AND reason LIKE 'convert_refund%'
               )`
          ).bind(nowIso, row.id, row.credit_code_id, refId, row.conversion_id || null),
          env.DB.prepare(
            `INSERT INTO credit_ledger (id, credit_code_id, mode, delta, balance_after, reason, ref_id, created_at)
             SELECT ?1, c.id, c.mode,
                    CASE WHEN ?2 > c.credits_debt THEN ?2 - c.credits_debt ELSE 0 END,
                    c.credits_balance + CASE WHEN ?2 > c.credits_debt THEN ?2 - c.credits_debt ELSE 0 END,
                    'convert_refund_compensation', ?3, ?4
             FROM credit_codes c
             WHERE c.id = ?5 AND changes() > 0`
          ).bind(ledgerId, row.count, refId, nowIso, row.credit_code_id),
          env.DB.prepare(
            `UPDATE credit_codes
             SET credits_balance = credits_balance + CASE WHEN ?1 > credits_debt THEN ?1 - credits_debt ELSE 0 END,
                 credits_debt = CASE WHEN credits_debt > ?1 THEN credits_debt - ?1 ELSE 0 END,
                 updated_at = ?2
             WHERE id = ?3 AND changes() > 0`
          ).bind(row.count, nowIso, row.credit_code_id),
        ];
        if (row.conversion_id) {
          stmts.push(
            env.DB.prepare(
              `UPDATE credit_conversions
               SET status = 'refunded', updated_at = ?1
               WHERE conversion_id = ?2
                 AND EXISTS (
                   SELECT 1 FROM credit_ledger
                   WHERE ref_id = ?2 AND credit_code_id = ?3 AND reason LIKE 'convert_refund%'
                 )`
            ).bind(nowIso, row.conversion_id, row.credit_code_id)
          );
        }
        const res = await env.DB.batch(stmts);
        if (res && res[0] && res[0].meta && res[0].meta.changes > 0) {
          resolved++;
          continue;
        }
        const alreadyRefunded = await env.DB.prepare(
          `SELECT 1 FROM credit_ledger
           WHERE ref_id = ?1 AND credit_code_id = ?2 AND reason LIKE 'convert_refund%'
           LIMIT 1`
        ).bind(refId, row.credit_code_id).first();
        if (alreadyRefunded) {
          await env.DB.prepare(
            `UPDATE pending_quota_rollbacks
             SET status = 'resolved', attempts = attempts + 1, updated_at = ?1, resolved_at = ?1
             WHERE id = ?2 AND status = 'pending'`
          ).bind(nowIso, row.id).run();
          resolved++;
          continue;
        }
        if (row.conversion_id) {
          const deducted = await env.DB.prepare(
            `SELECT 1 FROM credit_ledger
             WHERE ref_id = ?1 AND credit_code_id = ?2 AND reason = 'convert_deduct'
             LIMIT 1`
          ).bind(row.conversion_id, row.credit_code_id).first();
          if (!deducted) {
            await env.DB.prepare(
              `UPDATE pending_quota_rollbacks
               SET status = 'skipped', attempts = attempts + 1, updated_at = ?1, resolved_at = ?1
               WHERE id = ?2 AND status = 'pending'`
            ).bind(nowIso, row.id).run();
            skipped++;
            continue;
          }
        }
        const refundedOrder = await env.DB.prepare(
          "SELECT 1 FROM orders WHERE credit_code_id = ?1 AND status = 'refunded' LIMIT 1"
        ).bind(row.credit_code_id).first();
        if (refundedOrder) {
          await env.DB.prepare(
            `UPDATE pending_quota_rollbacks
             SET status = 'skipped', attempts = attempts + 1, updated_at = ?1, resolved_at = ?1
             WHERE id = ?2 AND status = 'pending'`
          ).bind(nowIso, row.id).run();
          skipped++;
        } else {
          await env.DB.prepare(
            `UPDATE pending_quota_rollbacks
             SET attempts = attempts + 1, updated_at = ?1
             WHERE id = ?2 AND status = 'pending'`
          ).bind(nowIso, row.id).run();
          failed++;
        }
      } else if (row.tier === 'pro_monthly' && row.pro_reservation_id) {
        const res = await env.DB.batch([
          env.DB.prepare(
            `UPDATE pending_quota_rollbacks
             SET status = 'resolved', attempts = attempts + 1, updated_at = ?1, resolved_at = ?1
             WHERE id = ?2 AND status = 'pending'`
          ).bind(nowIso, row.id),
          env.DB.prepare(
            'DELETE FROM pro_usage WHERE id = ?1 AND changes() > 0'
          ).bind(row.pro_reservation_id),
        ]);
        if (res && res[0] && res[0].meta && res[0].meta.changes > 0) {
          resolved++;
        }
      } else if (row.subject_key && row.bucket) {
        const keys = row.ip_subject_key ? [row.subject_key, row.ip_subject_key] : [row.subject_key];
        if (row.conversion_id) {
          const cronStmts = [
            env.DB.prepare(
              `UPDATE quota_reservations
               SET status = 'rolled_back', updated_at = ?1
               WHERE conversion_id = ?2 AND status = 'reserved'`
            ).bind(nowIso, row.conversion_id),
            ...keys.map(key => env.DB.prepare(
              `UPDATE quota_usage
               SET used_count = CASE WHEN used_count >= ?1 THEN used_count - ?1 ELSE 0 END,
                   updated_at = ?2
               WHERE subject_key = ?3 AND bucket = ?4
                 AND changes() > 0`
            ).bind(row.count, nowIso, key, row.bucket)),
          ];
          if (row.tier === 'guest' && row.daily_bucket) {
            cronStmts.push(env.DB.prepare(
              `UPDATE quota_usage
               SET used_count = CASE WHEN used_count >= ?1 THEN used_count - ?1 ELSE 0 END,
                   updated_at = ?2
               WHERE subject_key = ?3 AND bucket = ?4
                 AND changes() > 0`
            ).bind(row.count, nowIso, GUEST_GLOBAL_SUBJECT, row.daily_bucket));
          }
          cronStmts.push(env.DB.prepare(
            `UPDATE pending_quota_rollbacks
             SET status = 'resolved', attempts = attempts + 1, updated_at = ?1, resolved_at = ?1
             WHERE id = ?2 AND status = 'pending'
               AND EXISTS (
                 SELECT 1 FROM quota_reservations
                 WHERE conversion_id = ?3 AND status = 'rolled_back'
               )`
          ).bind(nowIso, row.id, row.conversion_id));
          const res = await env.DB.batch(cronStmts);
          if (res && res[res.length - 1] && res[res.length - 1].meta && res[res.length - 1].meta.changes > 0) {
            resolved++;
          } else {
            const marker = await env.DB.prepare(
              'SELECT status FROM quota_reservations WHERE conversion_id = ?1'
            ).bind(row.conversion_id).first();
            if (!marker) {
              // Increment and marker commit together. No marker means nothing was reserved.
              await env.DB.prepare(
                `UPDATE pending_quota_rollbacks
                 SET status = 'skipped', attempts = attempts + 1, updated_at = ?1, resolved_at = ?1
                 WHERE id = ?2 AND status = 'pending'`
              ).bind(nowIso, row.id).run();
              skipped++;
            }
          }
        } else {
          const stmts = [
            env.DB.prepare(
              `UPDATE pending_quota_rollbacks
               SET status = 'resolved', attempts = attempts + 1, updated_at = ?1, resolved_at = ?1
               WHERE id = ?2 AND status = 'pending'`
            ).bind(nowIso, row.id),
            ...keys.map(key => env.DB.prepare(
              `UPDATE quota_usage
               SET used_count = CASE WHEN used_count >= ?1 THEN used_count - ?1 ELSE 0 END,
                   updated_at = ?2
               WHERE subject_key = ?3 AND bucket = ?4
                 AND changes() > 0`
            ).bind(row.count, nowIso, key, row.bucket)),
          ];
          if (row.tier === 'guest' && row.daily_bucket) {
            stmts.push(env.DB.prepare(
              `UPDATE quota_usage
               SET used_count = CASE WHEN used_count >= ?1 THEN used_count - ?1 ELSE 0 END,
                   updated_at = ?2
               WHERE subject_key = ?3 AND bucket = ?4
                 AND changes() > 0`
            ).bind(row.count, nowIso, GUEST_GLOBAL_SUBJECT, row.daily_bucket));
          }
          const res = await env.DB.batch(stmts);
          if (res && res[0] && res[0].meta && res[0].meta.changes > 0) {
            resolved++;
          }
        }
      } else {
        await env.DB.prepare(
          `UPDATE pending_quota_rollbacks
           SET status = 'skipped', attempts = attempts + 1, updated_at = ?1, resolved_at = ?1
           WHERE id = ?2 AND status = 'pending'`
        ).bind(nowIso, row.id).run();
        skipped++;
      }
    } catch {
      failed++;
    }
  }

  // Reconcile stale in-flight credit_conversions (covers the case where both inline rollback
  // AND pending_quota_rollbacks enqueue failed while D1 was temporarily unreachable).
  let staleCount = 0;
  try {
    const staleCutoff = new Date(nowMs - staleInFlightMs).toISOString();
    const stale = await env.DB.prepare(
      `SELECT conversion_id, credit_code_id, count
       FROM credit_conversions
       WHERE status = 'in_flight' AND updated_at <= ?1
       ORDER BY updated_at ASC
       LIMIT 50`
    ).bind(staleCutoff).all();
    const staleRows = (stale && stale.results) || [];
    staleCount = staleRows.length;
    for (const srow of staleRows) {
      try {
        const saved = await env.DB.prepare(
          'SELECT 1 FROM prompt_history WHERE conversion_id = ?1 LIMIT 1'
        ).bind(srow.conversion_id).first();
        if (saved) {
          // Completion write was lost after the prompts were stored. Do not refund a delivered conversion.
          const marked = await env.DB.prepare(
            `UPDATE credit_conversions
             SET status = 'completed', updated_at = ?1
             WHERE conversion_id = ?2 AND status = 'in_flight'`
          ).bind(nowIso, srow.conversion_id).run();
          if (marked && marked.meta && marked.meta.changes > 0) resolved++;
          continue;
        }
        const ledgerId = `pa_led_${randomHex(12)}`;
        const res = await env.DB.batch([
          env.DB.prepare(
            `UPDATE credit_conversions
             SET status = 'refunded', updated_at = ?1
             WHERE conversion_id = ?2 AND status = 'in_flight'
               AND EXISTS (SELECT 1 FROM credit_codes WHERE id = ?3)
               AND NOT EXISTS (SELECT 1 FROM orders WHERE credit_code_id = ?3 AND status = 'refunded')
               AND EXISTS (
                 SELECT 1 FROM credit_ledger
                 WHERE ref_id = ?2 AND credit_code_id = ?3 AND reason = 'convert_deduct'
               )
               AND NOT EXISTS (
                 SELECT 1 FROM credit_ledger
                 WHERE ref_id = ?2 AND credit_code_id = ?3 AND reason LIKE 'convert_refund%'
               )`
          ).bind(nowIso, srow.conversion_id, srow.credit_code_id),
          env.DB.prepare(
            `INSERT INTO credit_ledger (id, credit_code_id, mode, delta, balance_after, reason, ref_id, created_at)
             SELECT ?1, c.id, c.mode,
                    CASE WHEN ?2 > c.credits_debt THEN ?2 - c.credits_debt ELSE 0 END,
                    c.credits_balance + CASE WHEN ?2 > c.credits_debt THEN ?2 - c.credits_debt ELSE 0 END,
                    'convert_refund_compensation', ?3, ?4
             FROM credit_codes c
             WHERE c.id = ?5 AND changes() > 0`
          ).bind(ledgerId, srow.count, srow.conversion_id, nowIso, srow.credit_code_id),
          env.DB.prepare(
            `UPDATE credit_codes
             SET credits_balance = credits_balance + CASE WHEN ?1 > credits_debt THEN ?1 - credits_debt ELSE 0 END,
                 credits_debt = CASE WHEN credits_debt > ?1 THEN credits_debt - ?1 ELSE 0 END,
                 updated_at = ?2
             WHERE id = ?3 AND changes() > 0`
          ).bind(srow.count, nowIso, srow.credit_code_id),
        ]);
        if (res && res[0] && res[0].meta && res[0].meta.changes > 0) {
          resolved++;
          continue;
        }
        const alreadyRefunded = await env.DB.prepare(
          `SELECT 1 FROM credit_ledger
           WHERE ref_id = ?1 AND credit_code_id = ?2 AND reason LIKE 'convert_refund%'
           LIMIT 1`
        ).bind(srow.conversion_id, srow.credit_code_id).first();
        if (alreadyRefunded) {
          await env.DB.prepare(
            "UPDATE credit_conversions SET status = 'refunded', updated_at = ?1 WHERE conversion_id = ?2 AND status = 'in_flight'"
          ).bind(nowIso, srow.conversion_id).run();
          resolved++;
          continue;
        }
        const refundedOrder = await env.DB.prepare(
          "SELECT 1 FROM orders WHERE credit_code_id = ?1 AND status = 'refunded' LIMIT 1"
        ).bind(srow.credit_code_id).first();
        if (refundedOrder) {
          await env.DB.prepare(
            "UPDATE credit_conversions SET status = 'skipped', updated_at = ?1 WHERE conversion_id = ?2 AND status = 'in_flight'"
          ).bind(nowIso, srow.conversion_id).run();
          skipped++;
        }
      } catch {
        failed++;
      }
    }
  } catch {
    // Table may not exist on un-migrated test DBs; skip quietly.
  }

  return { processed: rows.length + staleCount, resolved, skipped, failed };
}

async function touchInFlightConversion(env, conversionId) {
  if (!conversionId || !env.DB) return;
  try {
    await env.DB.prepare(
      `UPDATE credit_conversions
       SET updated_at = ?1
       WHERE conversion_id = ?2 AND status = 'in_flight'`
    ).bind(new Date().toISOString(), conversionId).run();
  } catch {
    // Lease refresh is best-effort. The completion transition still decides delivery.
  }
}

// Returns 'completed', 'refunded', or 'unconfirmed'.
async function claimCreditConversionCompleted(env, conversionId) {
  const now = new Date().toISOString();
  try {
    const done = await env.DB.prepare(
      `UPDATE credit_conversions
       SET status = 'completed', updated_at = ?1
       WHERE conversion_id = ?2 AND status = 'in_flight'`
    ).bind(now, conversionId).run();
    if (done && done.meta && done.meta.changes > 0) return 'completed';
  } catch {
    // Lost acknowledgement: fall through and read the row.
  }
  try {
    const row = await env.DB.prepare(
      'SELECT status FROM credit_conversions WHERE conversion_id = ?1'
    ).bind(conversionId).first();
    if (!row) return 'unconfirmed';
    if (row.status === 'completed') return 'completed';
    if (row.status === 'refunded' || row.status === 'skipped') return 'refunded';
  } catch {
    return 'unconfirmed';
  }
  return 'unconfirmed';
}

async function readBodyWithLimit(request, maxBytes) {
  const maxMb = Math.round(maxBytes / (1024 * 1024));
  const contentLength = Number(request.headers.get('Content-Length') || '0');
  if (Number.isFinite(contentLength) && contentLength > maxBytes) {
    const err = new Error(`Request payload exceeds maximum allowed size (${maxMb} MB).`);
    err.status = 413;
    throw err;
  }
  if (!request.body) return new Uint8Array(0);
  const reader = request.body.getReader();
  const chunks = [];
  let total = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      if (!value || value.byteLength === 0) continue;
      total += value.byteLength;
      if (total > maxBytes) {
        await reader.cancel().catch(() => {});
        const err = new Error(`Request payload exceeds maximum allowed size (${maxMb} MB).`);
        err.status = 413;
        throw err;
      }
      chunks.push(value);
    }
  } finally {
    reader.releaseLock();
  }
  const out = new Uint8Array(total);
  let offset = 0;
  for (let i = 0; i < chunks.length; i++) {
    out.set(chunks[i], offset);
    offset += chunks[i].byteLength;
    chunks[i] = null;
  }
  return out;
}

async function parseConvertRequest(request) {
  const rawBytes = await readBodyWithLimit(request, QUOTAS.MAX_REQUEST_BYTES);
  const ct = (request.headers.get('Content-Type') || '').toLowerCase();
  if (ct.includes('multipart/form-data')) {
    const form = await new Response(rawBytes, {
      headers: { 'Content-Type': request.headers.get('Content-Type') || '' },
    }).formData();
    const files = [];
    for (const key of ['images', 'image', 'file', 'files']) {
      for (const entry of form.getAll(key)) {
        if (entry && typeof entry === 'object' && typeof entry.arrayBuffer === 'function') {
          files.push(entry);
        }
      }
    }
    if (files.length > QUOTAS.PAID_BATCH_MAX) {
      const err = new Error(`Maximum ${QUOTAS.PAID_BATCH_MAX} images per batch.`);
      err.status = 400;
      throw err;
    }
    const images = [];
    for (let i = 0; i < files.length; i++) {
      const file = files[i];
      if (typeof file.size === 'number' && file.size > QUOTAS.MAX_IMAGE_BYTES) {
        const err = new Error(`Image #${i + 1} exceeds 2 MB limit.`);
        err.status = 413;
        throw err;
      }
      const mimeType = String(file.type || '').toLowerCase();
      if (!QUOTAS.ALLOWED_MIME_TYPES.includes(mimeType)) {
        const err = new Error(`Image #${i + 1} has unsupported MIME type. Allowed: JPEG, PNG, WebP, GIF.`);
        err.status = 400;
        throw err;
      }
      const buf = new Uint8Array(await file.arrayBuffer());
      if (buf.byteLength > QUOTAS.MAX_IMAGE_BYTES) {
        const err = new Error(`Image #${i + 1} exceeds 2 MB limit.`);
        err.status = 413;
        throw err;
      }
      images.push({
        mimeType,
        byteLength: buf.byteLength,
        base64Data: bytesToBase64(buf),
      });
    }
    let formats = null;
    const rawFormats = form.get('formats');
    if (typeof rawFormats === 'string' && rawFormats.trim()) {
      const trimmed = rawFormats.trim();
      formats = trimmed.startsWith('[')
        ? JSON.parse(trimmed)
        : trimmed.split(',').map(s => s.trim()).filter(Boolean);
    }
    return {
      images,
      formats,
      creditCode: String(form.get('creditCode') || '').trim(),
      clientToken: String(form.get('clientToken') || '').trim(),
    };
  }

  const rawText = new TextDecoder().decode(rawBytes);
  const body = JSON.parse(rawText);
  const rawImages = Array.isArray(body && body.images)
    ? body.images
    : body && body.image
      ? [body.image]
      : [];
  const images = rawImages.map(img => {
    const mimeType = String((img && img.mimeType) || '').toLowerCase().trim();
    let data = String((img && img.data) || '').trim();
    const dataUrlMatch = data.match(/^data:([^;]+);base64,(.+)$/i);
    const resolvedMime = dataUrlMatch ? dataUrlMatch[1].toLowerCase() : mimeType;
    if (dataUrlMatch) data = dataUrlMatch[2];
    const cleanB64 = data.replace(/\s+/g, '');
    return {
      mimeType: resolvedMime,
      byteLength: estimateBase64Bytes(cleanB64),
      base64Data: cleanB64,
    };
  });

  return {
    images,
    formats: Array.isArray(body && body.formats) ? body.formats : null,
    creditCode: String((body && body.creditCode) || '').trim(),
    clientToken: String((body && body.clientToken) || '').trim(),
  };
}

export async function handleHealth(request, env) {
  const provider = paymentProvider(env);
  const mode = activePaymentMode(env);
  return json({
    ok: Boolean(mode),
    service: 'photoanim-api',
    provider,
    mode: mode || 'misconfigured',
    disclaimer: DISCLAIMER,
  }, mode ? 200 : 503, request, env);
}

export async function handleQuota(request, env, deps = {}) {
  if (!env.DB) return json({ error: 'Service not configured.' }, 503, request, env);
  const nowMs = deps.now ? deps.now() : Date.now();
  const caller = await resolveCaller(request, env, {}, nowMs);
  if (caller.error) return json({ error: caller.error }, caller.status, request, env);
  return json({
    tier: caller.tier,
    isPaid: caller.isPaid,
    remaining: caller.remaining,
    limit: caller.limit ?? null,
    creditsBalance: caller.creditsBalance ?? 0,
    subscriptionStatus: caller.subscriptionStatus ?? null,
    subscriptionExpiresAt: caller.subscriptionExpiresAt ?? null,
    features: featuresForTier(caller.tier),
    disclaimer: DISCLAIMER,
  }, 200, request, env);
}

function verificationCode() {
  // Uniform 6 digits: reject the top of the uint32 range that would bias the modulo.
  const buf = new Uint32Array(1);
  const limit = 4294000000;
  do { crypto.getRandomValues(buf); } while (buf[0] >= limit);
  return String(buf[0] % 1000000).padStart(6, '0');
}

function verificationCodeHash(id, email, code) {
  return sha256Hex(`${id}:${email}:${code}`);
}

function fail(request, env, status, code, error, extra = {}) {
  return json({ error, code, ...extra }, status, request, env);
}

// Cloudflare Turnstile gate (restored Wave 0, 2026-12-26): protects /api/send-code
// and guest /api/convert when TURNSTILE_ENABLED=true. Frontend sends the widget
// token in the CF-Turnstile-Response header. Checkout is never gated.
async function verifyTurnstile(request, env) {
  if (String(env.TURNSTILE_ENABLED || '').toLowerCase() !== 'true') return null;
  const token = request.headers.get('CF-Turnstile-Response') || '';
  if (!token || !env.TURNSTILE_SECRET_KEY) {
    return fail(request, env, 403, 'TURNSTILE_REQUIRED', 'Please complete the human verification and try again.');
  }
  try {
    const body = new URLSearchParams({ secret: env.TURNSTILE_SECRET_KEY, response: token });
    const ip = clientIp(request);
    if (ip) body.set('remoteip', ip);
    const res = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', { method: 'POST', body });
    const data = await res.json().catch(() => null);
    if (!data || data.success !== true) {
      return fail(request, env, 403, 'TURNSTILE_REQUIRED', 'Human verification failed. Please try again.');
    }
  } catch {
    return fail(request, env, 403, 'TURNSTILE_REQUIRED', 'Human verification failed. Please try again.');
  }
  return null;
}

// Validates the address against the format, the disposable blacklist and the provider allowlist.
// `email` is the canonical mailbox (the identity of the free pass); `address` is where mail is sent.
function parseFreePassEmail(request, env, input) {
  const address = String((input && input.email) || '').trim().toLowerCase();
  if (!EMAIL_RE.test(address) || address.length > 254 || !FREE_PASS_EMAIL_RE.test(address)) {
    return { response: fail(request, env, 400, 'INVALID_EMAIL', 'Enter a valid email address.') };
  }
  const refusal = emailDomainRefusal(address);
  if (refusal === 'DISPOSABLE_EMAIL') {
    return { response: fail(request, env, 403, refusal, 'Temporary or disposable email addresses cannot claim the free pass.') };
  }
  if (refusal) {
    return { response: fail(request, env, 403, refusal, 'Use an address from a major email provider (Gmail, Outlook, Yahoo, iCloud, QQ, 163 and similar).') };
  }
  return { address, email: canonicalEmail(address) };
}

// Verification records (email, code hash, IP hash) live 24 h: long enough for the send caps, no longer.
export async function purgeOldVerifications(env, nowMs = Date.now()) {
  await env.DB.prepare('DELETE FROM email_verifications WHERE created_at <= ?1')
    .bind(new Date(nowMs - VERIFY.WINDOW_MS).toISOString()).run();
}

export async function handleFreePassSendCode(request, env, deps = {}) {
  if (!env.DB) return fail(request, env, 503, 'SERVICE_NOT_CONFIGURED', 'Service not configured.');
  let input;
  try { input = await request.json(); } catch { return fail(request, env, 400, 'INVALID_JSON', 'Invalid JSON.'); }
  const { response, address, email } = parseFreePassEmail(request, env, input);
  if (response) return response;
  const turnstileRefusal = await verifyTurnstile(request, env);
  if (turnstileRefusal) return turnstileRefusal;
  if (!isEmailConfigured(env)) {
    return fail(request, env, 503, 'EMAIL_NOT_CONFIGURED', 'Email verification is not available yet.');
  }

  const nowMs = deps.now ? deps.now() : Date.now();
  const nowIso = new Date(nowMs).toISOString();
  const cooldownStart = new Date(nowMs - VERIFY.RESEND_COOLDOWN_MS).toISOString();
  const windowStart = new Date(nowMs - VERIFY.WINDOW_MS).toISOString();
  const expiresAt = new Date(nowMs + VERIFY.CODE_TTL_MS).toISOString();
  const ipHash = await sha256Hex('verify_ip:' + (clientIp(request) || 'unknown'));

  await purgeOldVerifications(env, nowMs);

  const id = `pa_ver_${randomHex(12)}`;
  const code = verificationCode();
  // One statement checks the cooldown and both 24 h caps and records the send, so parallel requests cannot exceed them.
  const ins = await env.DB.prepare(
    `INSERT INTO email_verifications (id, email, code_hash, ip_hash, attempts, created_at, expires_at)
     SELECT ?1, ?2, ?3, ?4, 0, ?5, ?6
     WHERE NOT EXISTS (SELECT 1 FROM email_verifications WHERE email = ?2 AND created_at > ?7)
       AND (SELECT COUNT(*) FROM email_verifications WHERE email = ?2 AND created_at > ?8) < ?9
       AND (SELECT COUNT(*) FROM email_verifications WHERE ip_hash = ?4 AND created_at > ?8) < ?10`
  ).bind(
    id, email, await verificationCodeHash(id, email, code), ipHash, nowIso, expiresAt,
    cooldownStart, windowStart, VERIFY.MAX_SENDS_PER_EMAIL, VERIFY.MAX_SENDS_PER_IP
  ).run();

  if (!ins.meta || ins.meta.changes === 0) {
    // Several limits can block at once: report the longest wait, so a client that waits it out is not refused again.
    const [recent, emailCount, ipCount] = await Promise.all([
      env.DB.prepare(
        'SELECT created_at FROM email_verifications WHERE email = ?1 AND created_at > ?2 ORDER BY created_at DESC LIMIT 1'
      ).bind(email, cooldownStart).first(),
      env.DB.prepare(
        'SELECT COUNT(*) AS n, MIN(created_at) AS oldest FROM email_verifications WHERE email = ?1 AND created_at > ?2'
      ).bind(email, windowStart).first(),
      env.DB.prepare(
        'SELECT COUNT(*) AS n, MIN(created_at) AS oldest FROM email_verifications WHERE ip_hash = ?1 AND created_at > ?2'
      ).bind(ipHash, windowStart).first(),
    ]);
    const waits = [];
    if (recent) waits.push(Date.parse(recent.created_at) + VERIFY.RESEND_COOLDOWN_MS - nowMs);
    // A 24 h cap: the next send opens when the oldest counted send leaves the window.
    if (emailCount && emailCount.n >= VERIFY.MAX_SENDS_PER_EMAIL) waits.push(Date.parse(emailCount.oldest) + VERIFY.WINDOW_MS - nowMs);
    if (ipCount && ipCount.n >= VERIFY.MAX_SENDS_PER_IP) waits.push(Date.parse(ipCount.oldest) + VERIFY.WINDOW_MS - nowMs);
    let retryAfterSeconds = Math.ceil((waits.length ? Math.max(...waits) : VERIFY.RESEND_COOLDOWN_MS) / 1000);
    retryAfterSeconds = Math.max(1, retryAfterSeconds);
    return fail(request, env, 429, 'SEND_RATE_LIMITED', 'Too many verification emails. Try again later.', { retryAfterSeconds });
  }

  const sent = await sendVerificationEmail(
    env,
    { to: address, code, ttlMinutes: VERIFY.CODE_TTL_MS / 60000, idempotencyKey: id },
    deps.fetch || fetch
  );
  if (!sent.ok) {
    // Nothing was delivered: drop the record so the user can retry at once and the code can never be used.
    await env.DB.prepare('DELETE FROM email_verifications WHERE id = ?1').bind(id).run();
    return fail(request, env, 502, 'EMAIL_SEND_FAILED', 'Could not send the verification email. Try again.');
  }

  return json({
    sent: true,
    expiresInSeconds: VERIFY.CODE_TTL_MS / 1000,
    resendAfterSeconds: VERIFY.RESEND_COOLDOWN_MS / 1000,
  }, 200, request, env);
}

// POST /api/verify-code: checks the emailed code and issues the verified free-pass token.
export function handleVerifyCode(request, env, deps = {}) {
  return freePassFlow(request, env, deps, true);
}

// POST /api/free-pass: re-reads the quota of a token whose mailbox is already verified. It never
// accepts a code and never issues or verifies anything.
export function handleFreePass(request, env, deps = {}) {
  return freePassFlow(request, env, deps, false);
}

async function freePassFlow(request, env, deps, verifying) {
  if (!env.DB) return fail(request, env, 503, 'SERVICE_NOT_CONFIGURED', 'Service not configured.');
  let input;
  try { input = await request.json(); } catch { return fail(request, env, 400, 'INVALID_JSON', 'Invalid JSON.'); }
  const { response, email } = parseFreePassEmail(request, env, input);
  if (response) return response;
  const suppliedToken = String((input && input.token) || '').trim();
  if (suppliedToken && !TOKEN_RE.test(suppliedToken)) {
    return fail(request, env, 400, 'INVALID_TOKEN', 'Invalid client token.');
  }
  const code = String((input && input.code) || '').trim();
  const nowMs = deps.now ? deps.now() : Date.now();
  const nowIso = new Date(nowMs).toISOString();

  const existing = suppliedToken
    ? await env.DB.prepare(
      'SELECT email FROM free_passes WHERE token_hash = ?1 AND verified_at IS NOT NULL'
    ).bind(await sha256Hex(suppliedToken)).first()
    : null;
  if (existing && existing.email !== email) {
    return fail(request, env, 409, 'TOKEN_EMAIL_MISMATCH', 'Token is already bound to another email.');
  }

  let clientToken = suppliedToken;
  let alreadyVerified = Boolean(existing);
  if (!verifying) {
    if (!existing) {
      return fail(request, env, 403, 'VERIFICATION_REQUIRED', 'Verify your email with the code we sent before claiming the free pass.');
    }
  } else {
    if (!code) {
      return fail(request, env, 403, 'VERIFICATION_REQUIRED', 'Verify your email with the code we sent before claiming the free pass.');
    }
    if (!VERIFY_CODE_RE.test(code)) {
      return fail(request, env, 400, 'INVALID_CODE', 'The verification code is 6 digits.');
    }
    // Only the newest code for an email counts; sending a new one retires the older ones.
    const ver = await env.DB.prepare(
      `SELECT id, code_hash, attempts, expires_at, consumed_at FROM email_verifications
       WHERE email = ?1 ORDER BY created_at DESC, rowid DESC LIMIT 1`
    ).bind(email).first();
    if (!ver) {
      return fail(request, env, 403, 'VERIFICATION_REQUIRED', 'Request a verification code first.');
    }
    if (ver.consumed_at || ver.expires_at <= nowIso) {
      return fail(request, env, 410, 'CODE_EXPIRED', 'This code has expired or was already used. Request a new one.');
    }
    const tooMany = () => fail(request, env, 429, 'TOO_MANY_ATTEMPTS', 'Too many wrong codes. Request a new one.');
    if (ver.attempts >= VERIFY.MAX_ATTEMPTS) return tooMany();
    if ((await verificationCodeHash(ver.id, email, code)) !== ver.code_hash) {
      // Only wrong guesses are counted, each in one conditional write, so parallel guesses cannot exceed
      // the limit. A correct code is not counted: if its pass write fails it can be retried.
      const attempt = await env.DB.prepare(
        `UPDATE email_verifications SET attempts = attempts + 1
         WHERE id = ?1 AND consumed_at IS NULL AND attempts < ?2 AND expires_at > ?3`
      ).bind(ver.id, VERIFY.MAX_ATTEMPTS, nowIso).run();
      if (!attempt.meta || attempt.meta.changes === 0) return tooMany();
      return fail(request, env, 400, 'INVALID_CODE', 'That code is not correct.', {
        attemptsRemaining: Math.max(0, VERIFY.MAX_ATTEMPTS - (ver.attempts + 1)),
      });
    }
    // One mailbox holds one free pass: verifying again moves that same pass (and its usage so far today)
    // to this browser and retires every token issued for the mailbox before. Nothing is refreshed or added.
    clientToken = suppliedToken || `pa_free_${randomHex(20)}`;
    const tokenHash = await sha256Hex(clientToken);
    // The pass writes and the consumption of the code are one transaction: a failed pass write leaves
    // the code usable instead of burning it. Every statement re-checks that the code is still unused,
    // unexpired, under the wrong-guess limit and the newest for the mailbox: a code sent while this
    // request was running retires this one, and of two claims racing on one code only the first writes anything.
    const usable = `EXISTS (SELECT 1 FROM email_verifications WHERE id = ?1 AND consumed_at IS NULL AND expires_at > ?2
           AND attempts < ${VERIFY.MAX_ATTEMPTS}
           AND id = (SELECT id FROM email_verifications WHERE email = ?3 ORDER BY created_at DESC, rowid DESC LIMIT 1))`;
    const results = await env.DB.batch([
      env.DB.prepare(
        `DELETE FROM free_passes WHERE email = ?3 AND token_hash != ?4 AND verified_at IS NOT NULL AND ${usable}`
      ).bind(ver.id, nowIso, email, tokenHash),
      env.DB.prepare(
        `INSERT INTO free_passes (token_hash, email, created_at, verified_at)
         SELECT ?4, ?3, ?2, ?2 WHERE ${usable}
         ON CONFLICT(token_hash) DO UPDATE SET email = excluded.email, verified_at = excluded.verified_at`
      ).bind(ver.id, nowIso, email, tokenHash),
      env.DB.prepare(
        `UPDATE email_verifications SET consumed_at = ?2 WHERE id = ?1 AND ${usable}`
      ).bind(ver.id, nowIso, email),
    ]);
    if (!results[2] || !results[2].meta || results[2].meta.changes === 0) {
      return fail(request, env, 410, 'CODE_EXPIRED', 'This code has expired or was already used. Request a new one.');
    }
    alreadyVerified = alreadyVerified || Boolean(results[0] && results[0].meta && results[0].meta.changes > 0);
  }

  const subjectKey = 'free:' + await sha256Hex(email);
  const ip = clientIp(request);
  const ipSubjectKey = ip ? ('free_ip:' + await sha256Hex(ip)) : null;
  const bucket = utcDay(nowMs);
  const emailUsage = await env.DB.prepare(
    'SELECT used_count FROM quota_usage WHERE subject_key = ?1 AND bucket = ?2'
  ).bind(subjectKey, bucket).first();
  const ipUsage = ipSubjectKey
    ? await env.DB.prepare(
      'SELECT used_count FROM quota_usage WHERE subject_key = ?1 AND bucket = ?2'
    ).bind(ipSubjectKey, bucket).first()
    : null;
  const used = Math.max(emailUsage ? emailUsage.used_count : 0, ipUsage ? ipUsage.used_count : 0);

  return json({
    tier: 'free',
    token: clientToken,
    alreadyClaimed: alreadyVerified,
    dailyLimit: QUOTAS.FREE_DAILY_LIMIT,
    remaining: Math.max(0, QUOTAS.FREE_DAILY_LIMIT - used),
    features: featuresForTier('free'),
  }, 200, request, env);
}

// Waffo Prompt Sift on the generated prompts of each image, before any of them reaches the user.
// The prompts of one image are scanned together (joined, in format order) and split only when
// they would exceed the 10,000-character limit of one scan. Returns one verdict per scan.
async function scanGeneratedPrompts(env, results, formats, fetchFn) {
  const jobs = [];
  for (const r of results) {
    let chunk = '';
    for (const f of formats) {
      const text = String((r.prompts && r.prompts[f]) || '');
      if (!text) continue;
      if (text.length > SCAN_PROMPT_MAX_CHARS) {
        const err = new Error('Generated prompt exceeds the moderation limit');
        err.code = 'WAFFO_SCAN_PROMPT_TOO_LONG';
        throw err;
      }
      const joined = chunk ? `${chunk}\n\n${text}` : text;
      if (joined.length > SCAN_PROMPT_MAX_CHARS) {
        jobs.push({ imageIndex: r.index, prompt: chunk });
        chunk = text;
      } else {
        chunk = joined;
      }
    }
    if (chunk) jobs.push({ imageIndex: r.index, prompt: chunk });
  }
  const verdicts = new Array(jobs.length);
  let next = 0;
  const worker = async () => {
    while (next < jobs.length) {
      const i = next++;
      const v = await scanPrompt(env, jobs[i].prompt, fetchFn);
      verdicts[i] = { imageIndex: jobs[i].imageIndex, ...v };
    }
  };
  await Promise.all(Array.from({ length: Math.min(3, jobs.length) }, () => worker()));
  return verdicts;
}

function clientAbortError() {
  const err = new Error('Client disconnected');
  err.code = 'CLIENT_DISCONNECTED';
  return err;
}

export async function handleConvert(request, env, deps = {}) {
  if (!env.DB || !env.GEMINI_API_KEY || !isWaffoApiConfigured(env)) {
    return json({ error: 'Conversion service is not configured.' }, 503, request, env);
  }

  const nowMs = deps.now ? deps.now() : Date.now();
  const nowIso = new Date(nowMs).toISOString();

  // Pre-validate header credit code before buffering large uploads.
  if (request.headers.get('X-Credit-Code')) {
    const preAuth = await resolveCaller(request, env, {}, nowMs);
    if (preAuth.error) return json({ error: preAuth.error }, preAuth.status, request, env);
  }

  let parsed;
  try {
    parsed = await parseConvertRequest(request);
  } catch (err) {
    const status = err && err.status ? err.status : 400;
    return json({ error: (err && err.status ? err.message : 'Invalid request payload.') }, status, request, env);
  }

  const caller = await resolveCaller(request, env, {
    creditCode: parsed.creditCode,
    clientToken: parsed.clientToken,
  }, nowMs);
  if (caller.error) return json({ error: caller.error }, caller.status, request, env);
  if (caller.tier === 'guest') {
    const turnstileRefusal = await verifyTurnstile(request, env);
    if (turnstileRefusal) return turnstileRefusal;
  }

  const { images } = parsed;
  if (!images || images.length === 0) {
    return json({ error: 'Upload at least one image.' }, 400, request, env);
  }
  if (images.length > QUOTAS.PAID_BATCH_MAX) {
    return json({ error: `Maximum ${QUOTAS.PAID_BATCH_MAX} images per batch.` }, 400, request, env);
  }

  for (let i = 0; i < images.length; i++) {
    const img = images[i];
    if (!QUOTAS.ALLOWED_MIME_TYPES.includes(img.mimeType)) {
      return json({
        error: `Image #${i + 1} has unsupported MIME type. Allowed: JPEG, PNG, WebP, GIF.`,
      }, 400, request, env);
    }
    if (img.byteLength <= 0 || img.byteLength > QUOTAS.MAX_IMAGE_BYTES) {
      return json({
        error: `Image #${i + 1} must be valid base64/binary data under 2 MB.`,
      }, 400, request, env);
    }
  }

  // Validate requested formats & enforce paywall boundaries.
  let requestedFormats;
  if (parsed.formats !== null) {
    const unique = [...new Set(parsed.formats.map(f => String(f || '').trim().toLowerCase()))];
    if (unique.length === 0 || unique.some(f => !QUOTAS.ALL_FORMATS.includes(f))) {
      return json({
        error: `Invalid formats. Allowed: ${QUOTAS.ALL_FORMATS.join(', ')}.`,
      }, 400, request, env);
    }
    requestedFormats = unique;
  } else {
    requestedFormats = caller.isPaid ? [...QUOTAS.ALL_FORMATS] : [...QUOTAS.FREE_FORMATS];
  }

  if (!caller.isPaid) {
    if (caller.tier === 'credits_exhausted') {
      return json({
        error: 'Your credit code has 0 credits remaining. Top up or subscribe to continue.',
        code: 'INSUFFICIENT_CREDITS',
        upgradeRequired: true,
      }, 402, request, env);
    }
    if (images.length > QUOTAS.FREE_BATCH_MAX) {
      return json({
        error: 'Batch conversion (up to 10 images) requires a credit pack ($4.99 / 200 credits) or Pro ($9.99/mo).',
        code: 'PAYWALL_BATCH',
        upgradeRequired: true,
      }, 402, request, env);
    }
    const paidOnly = requestedFormats.filter(f => !QUOTAS.FREE_FORMATS.includes(f));
    if (paidOnly.length > 0) {
      return json({
        error: 'Midjourney, Flux, and Nano Banana formats require a credit pack ($4.99 / 200 credits) or Pro ($9.99/mo).',
        code: 'PAYWALL_FORMATS',
        lockedFormats: paidOnly,
        upgradeRequired: true,
      }, 402, request, env);
    }
  }

  // Reserve quota/credits atomically BEFORE calling Gemini.
  // The reservation and everything that settles it (the usage re-read, the Gemini calls, the
  // rollback on failure, the history write) run as one promise that is handed to ctx.waitUntil
  // before the reservation is taken. The runtime therefore keeps running it if the client
  // disconnects at any point, instead of dropping the request with the count still charged.
  // A disconnect aborts the Gemini calls and the reservation is given back.
  const isPro = caller.tier === 'pro_monthly';
  const signal = request.signal || null;
  const conversionId = 'pa_conv_' + randomHex(12);
  const maxRollbackAttempts = Math.max(1, Number(deps.rollbackMaxAttempts) || ROLLBACK_MAX_ATTEMPTS);
  let proRemainingAfter = null;
  // Gives the reservation back with inline retries and affected-row verification. If every
  // attempt still fails, persists a compensation row in pending_quota_rollbacks for cron replay,
  // logs a fixed code (tier, count, creditCodeId, compensationId; no email, no exception text),
  // and returns false so the caller never falsely claims quotaReturned: true.
  const giveBack = async (reason = 'convert_refund') => {
    for (let attempt = 1; attempt <= maxRollbackAttempts; attempt++) {
      try {
        const res = await rollbackQuota(env, caller, images.length, new Date().toISOString(), {
          reason,
          conversionId,
        });
        if (res && res.ok) {
          return Boolean(res.returned);
        }
      } catch {
        // Retry transient D1 failures up to maxRollbackAttempts.
      }
    }
    const compensationId = await enqueuePendingQuotaRollback(
      env,
      caller,
      images.length,
      reason,
      conversionId,
      maxRollbackAttempts,
      new Date().toISOString()
    );
    console.error('Quota rollback failed:', {
      code: 'QUOTA_ROLLBACK_FAILED',
      tier: caller.tier,
      count: images.length,
      creditCodeId: caller.creditCodeRow ? caller.creditCodeRow.id : null,
      compensationId,
    });
    return false;
  };
  // Deferred by one microtask so that waitUntil below is registered before any of it runs.
  const settle = Promise.resolve().then(async () => {
    if (signal && signal.aborted) return { ok: false, aborted: true, returned: true };
    let reservation;
    try {
      reservation = await reserveQuota(env, caller, images.length, nowIso, conversionId);
    } catch (reserveErr) {
      // Lost D1 ack after commit: verify whether deduction actually landed (or enqueue idempotent
      // compensation if D1 is degraded). rollbackQuota/cron only refunds when convert_deduct exists.
      let returned = false;
      if (caller.tier === 'credits' && caller.creditCodeRow) {
        let shouldGiveBack = true;
        try {
          const deducted = await env.DB.prepare(
            `SELECT 1 FROM credit_ledger
             WHERE ref_id = ?1 AND credit_code_id = ?2 AND reason = 'convert_deduct'
             LIMIT 1`
          ).bind(conversionId, caller.creditCodeRow.id).first();
          if (!deducted) {
            shouldGiveBack = false;
            returned = true;
          }
        } catch {
          shouldGiveBack = true;
        }
        if (shouldGiveBack) {
          returned = await giveBack('convert_refund_unexpected_error');
        }
      } else if (caller.tier === 'pro_monthly' && caller.proReservationId) {
        returned = await giveBack('convert_refund_unexpected_error');
      } else if ((caller.tier === 'guest' || caller.tier === 'free') && conversionId) {
        let shouldGiveBack = true;
        try {
          const marker = await env.DB.prepare(
            'SELECT status FROM quota_reservations WHERE conversion_id = ?1'
          ).bind(conversionId).first();
          if (!marker || marker.status === 'rolled_back') {
            shouldGiveBack = false;
            returned = true;
          }
        } catch {
          shouldGiveBack = true;
        }
        if (shouldGiveBack) {
          returned = await giveBack('convert_refund_unexpected_error');
        }
      }
      console.error('Quota reservation failed:', {
        code: (reserveErr && reserveErr.code) || 'QUOTA_RESERVE_FAILED',
        tier: caller.tier,
      });
      return { ok: false, aborted: false, returned };
    }
    // Pro: report the count as it stands after the reservation attempt, never the value read
    // before it. If that read fails the count is unknown: `remaining` is null and no number
    // is quoted, while the reservation, the conversion and its rollback carry on unchanged.
    if (isPro && (reservation.ok || reservation.code === 'PRO_MONTHLY_LIMIT_REACHED')) {
      try {
        proRemainingAfter = Math.max(0, caller.limit - await proUsed(env, caller.creditCodeRow.id));
      } catch {
        console.error('Pro usage re-read failed:', { code: 'PRO_USAGE_REREAD_FAILED' });
      }
    }
    if (!reservation.ok) return { ok: false, rejected: reservation.code };

    if (caller.tier === 'credits' && conversionId) {
      await touchInFlightConversion(env, conversionId);
    }

    // Overall safeguard: once quota/credits are reserved, any unexpected exception still triggers giveBack.
    try {
      // Process images strictly in memory via Gemini Vision with bounded concurrency
      // to limit peak Worker memory usage, releasing each base64 buffer once converted.
      let results;
      let modelUsed = '';
      try {
        const out = new Array(images.length);
        const maxConcurrency = Math.min(2, images.length);
        let nextIdx = 0;
        const worker = async () => {
          while (nextIdx < images.length) {
            if (signal && signal.aborted) throw clientAbortError();
            const index = nextIdx++;
            const img = images[index];
            const res = await convertImageToPrompts(
              env,
              { mimeType: img.mimeType, base64Data: img.base64Data, formats: requestedFormats, signal },
              deps.fetch
            );
            img.base64Data = '';
            modelUsed = res.model;
            out[index] = { index, prompts: res.prompts };
          }
        };
        await Promise.all(Array.from({ length: maxConcurrency }, () => worker()));
        if (signal && signal.aborted) throw clientAbortError();
        results = out;
      } catch (err) {
        const aborted = !!(signal && signal.aborted);
        const returned = await giveBack(aborted ? 'convert_refund_client_disconnected' : 'convert_refund_gemini_error');
        console.error(aborted ? 'Convert abandoned by client:' : 'Gemini convert error:', {
          code: aborted ? 'CLIENT_DISCONNECTED' : ((err && err.code) || 'GEMINI_UNKNOWN_ERROR'),
          status: (err && err.status) || null,
        });
        return { ok: false, aborted, returned };
      }

      // Content safety (Waffo Prompt Sift): every generated prompt is scanned before delivery and
      // only an `allow` verdict lets it through. PhotoAnim takes no text input from the user (an
      // image only), so the output scan is the scan. Each verdict's requestId is recorded against
      // this conversion for audit sampling; without that record nothing is delivered. Anything
      // other than allow on any image (review, block, a failed or unreadable scan) withholds the
      // whole request and gives the reservation back.
      let verdicts;
      try {
        verdicts = await scanGeneratedPrompts(env, results, requestedFormats, deps.waffoFetch);
      } catch (err) {
        const returned = await giveBack('convert_refund_moderation_unavailable');
        console.error('Prompt Sift scan failed:', {
          code: (err && err.code) || 'WAFFO_SCAN_ERROR',
          status: (err && err.status) || null,
        });
        return { ok: false, moderationUnavailable: true, returned };
      }
      try {
        await env.DB.batch(verdicts.map(v => env.DB.prepare(
          `INSERT INTO moderation_checks (
             id, conversion_id, stage, image_index, action, reason_code, request_id,
             tier, credit_code_id, created_at
           ) VALUES (?1, ?2, 'output', ?3, ?4, ?5, ?6, ?7, ?8, ?9)`
        ).bind(
          'pa_mod_' + randomHex(12), conversionId, v.imageIndex, v.action, v.reasonCode, v.requestId,
          caller.tier, caller.creditCodeRow ? caller.creditCodeRow.id : null, nowIso
        )));
      } catch (logErr) {
        const returned = await giveBack('convert_refund_moderation_unavailable');
        console.error('Moderation record save failed:', { code: 'MODERATION_LOG_FAILED' });
        return { ok: false, moderationUnavailable: true, returned };
      }
      const requestIds = verdicts.map(v => v.requestId).filter(Boolean);
      const withheld = verdicts.filter(v => v.action !== 'allow');
      if (withheld.length > 0) {
        const returned = await giveBack('convert_refund_moderation');
        return {
          ok: false,
          moderated: withheld.some(v => v.action === 'block') ? 'block' : 'review',
          images: [...new Set(withheld.map(v => v.imageIndex + 1))].sort((a, b) => a - b),
          conversionId,
          requestIds,
          returned,
        };
      }

      // Paid credit packs: win the in_flight → completed transition before anything is delivered.
      // If stale reconciliation already refunded the row, do not return the prompts.
      if (caller.tier === 'credits' && conversionId) {
        await touchInFlightConversion(env, conversionId);
        const completed = await claimCreditConversionCompleted(env, conversionId);
        if (completed === 'refunded') {
          return { ok: false, refundedBeforeDelivery: true, returned: true };
        }
        if (completed !== 'completed') {
          const returned = await giveBack('convert_refund_unexpected_error');
          return { ok: false, aborted: false, returned };
        }
      }

      // Persist text-only prompt history for paid users (NEVER image data).
      // Best-effort: a D1 history write error must never discard prompts the user already paid for.
      let historyId = null;
      let historySaved = false;
      if (caller.isPaid && caller.creditCodeRow) {
        const candidateId = 'pa_hist_' + randomHex(12);
        try {
          await env.DB.prepare(
            `INSERT INTO prompt_history (id, credit_code_id, formats_json, prompts_json, image_count, created_at, conversion_id)
             VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7)`
          ).bind(
            candidateId,
            caller.creditCodeRow.id,
            JSON.stringify(requestedFormats),
            JSON.stringify(results),
            images.length,
            nowIso,
            conversionId
          ).run();
          historyId = candidateId;
          historySaved = true;
        } catch (histErr) {
          console.error('Prompt history save failed:', histErr && histErr.message);
        }
      }
      // Recheck after the completion write. A disconnect during that write used to keep the
      // charge when history was not saved, because the previous check had already passed.
      if (signal && signal.aborted && !historySaved) {
        const returned = await giveBack('convert_refund_client_disconnected');
        console.error('Convert abandoned by client:', { code: 'CLIENT_DISCONNECTED', status: null });
        return { ok: false, aborted: true, returned };
      }
      return { ok: true, results, modelUsed, historyId, historySaved, conversionId, requestIds };
    } catch (unexpectedErr) {
      const returned = await giveBack('convert_refund_unexpected_error');
      console.error('Unexpected convert error:', {
        code: (unexpectedErr && unexpectedErr.code) || 'CONVERT_UNEXPECTED_ERROR',
      });
      return { ok: false, aborted: false, returned };
    }
  });
  if (deps.ctx && typeof deps.ctx.waitUntil === 'function') deps.ctx.waitUntil(settle);

  const outcome = await settle;
  if (outcome.rejected) {
    const messages = {
      GUEST_QUOTA_EXCEEDED: 'Guest trial used (1/1). Register your email for 5 free conversions/day or upgrade.',
      GUEST_GLOBAL_DAILY_LIMIT: 'Guest conversions are capped for today. Register your email for 5 free conversions/day or upgrade.',
      FREE_QUOTA_EXCEEDED: 'Daily free limit reached (5/5). Upgrade for 200 credits ($4.99) or Pro ($9.99/mo).',
      INSUFFICIENT_CREDITS: `Insufficient credits: need ${images.length}, remaining ${caller.creditsBalance ?? 0}.`,
      PRO_MONTHLY_LIMIT_REACHED: `Pro monthly limit reached: ${QUOTAS.PRO_MONTHLY_LIMIT} conversions per billing period, need ${images.length}${proRemainingAfter === null ? '' : `, remaining ${proRemainingAfter}`}. Your allowance starts again at your next renewal.`,
      PRO_PERIOD_UNCONFIRMED: 'Your current billing period is not confirmed yet (waiting for the renewal confirmation from the payment provider). Nothing was counted; please try again in a few minutes.',
      PRO_SUBSCRIPTION_CHANGED: 'Your subscription changed while this request was being processed. Nothing was counted; please try again.',
    };
    return json({
      error: messages[outcome.rejected] || 'Quota exceeded.',
      code: outcome.rejected,
      upgradeRequired: !isPro,
      limit: caller.limit ?? null,
      required: images.length,
      remaining: isPro ? proRemainingAfter : (caller.remaining ?? 0),
    }, outcome.rejected === 'PRO_SUBSCRIPTION_CHANGED' ? 409
      : outcome.rejected === 'GUEST_GLOBAL_DAILY_LIMIT' ? 429
      : 402, request, env);
  }
  if (outcome.refundedBeforeDelivery) {
    return json({
      error: 'This conversion was refunded before the result could be delivered. Your quota/credits were not charged.',
      code: 'CONVERSION_REFUNDED',
      quotaReturned: true,
    }, 409, request, env);
  }
  if (outcome.moderated) {
    const charge = outcome.returned
      ? 'Your quota/credits were not charged.'
      : 'Your quota/credits could not be returned automatically; please contact support.';
    const which = images.length > 1 ? ` (image${outcome.images.length > 1 ? 's' : ''} #${outcome.images.join(', #')})` : '';
    const blocked = outcome.moderated === 'block';
    return json({
      error: blocked
        ? `Sorry, the description of this image${which} doesn't meet our usage guidelines, so no prompts were returned. ${charge}`
        : `The prompts for this image${which} are held for a closer safety review and were not returned. Please try again later. ${charge}`,
      code: blocked ? 'CONTENT_BLOCKED' : 'CONTENT_REVIEW',
      images: outcome.images,
      conversionId: outcome.conversionId,
      moderationRequestIds: outcome.requestIds,
      quotaReturned: outcome.returned,
    }, 422, request, env);
  }
  if (outcome.moderationUnavailable) {
    const charge = outcome.returned
      ? 'Your quota/credits were not charged.'
      : 'Your quota/credits could not be returned automatically; please contact support.';
    return json({
      error: 'Our content safety check is unavailable right now, so no prompts were returned. Please try again in a few minutes. ' + charge,
      code: 'MODERATION_UNAVAILABLE',
      quotaReturned: outcome.returned,
    }, 503, request, env);
  }
  if (!outcome.ok) {
    // `quotaReturned: false` means the write that gives the reservation back failed (logged as
    // QUOTA_ROLLBACK_FAILED); the text then makes no claim that nothing was charged.
    const charge = outcome.returned
      ? 'Your quota/credits were not charged.'
      : 'Your quota/credits could not be returned automatically; please contact support.';
    if (outcome.aborted) {
      // Nobody is listening any more; 499 is the conventional "client closed request" status.
      return json({
        error: 'Request cancelled. ' + charge,
        code: 'CLIENT_DISCONNECTED',
        quotaReturned: outcome.returned,
      }, 499, request, env);
    }
    return json({
      error: 'Could not analyze image right now. ' + charge,
      code: 'UPSTREAM_ERROR',
      quotaReturned: outcome.returned,
    }, 502, request, env);
  }
  const { results, modelUsed, historyId, historySaved, requestIds } = outcome;

  const remaining = isPro
    ? proRemainingAfter
    : Math.max(0, (caller.remaining ?? 0) - images.length);
  const lockedFormats = caller.isPaid
    ? []
    : QUOTAS.ALL_FORMATS.filter(f => !requestedFormats.includes(f));

  return json({
    results,
    formats: requestedFormats,
    lockedFormats,
    tier: caller.tier,
    remaining,
    historyId,
    historySaved,
    conversionId,
    moderationRequestIds: requestIds,
    model: modelUsed,
    disclaimer: DISCLAIMER,
  }, 200, request, env);
}

// Checkout runs on Waffo. PAYMENT_PROVIDER = "dodo" keeps the previous Dodo Test Mode checkout
// available as an explicit fallback; any other value (or none) means Waffo.
function paymentProvider(env) {
  return String((env && env.PAYMENT_PROVIDER) || '').trim().toLowerCase() === 'dodo' ? 'dodo' : 'waffo';
}

function activePaymentMode(env) {
  if (paymentProvider(env) === 'waffo') return resolveWaffoMode(env);
  return isDodoTestMode(env) ? dodoMode(env) : null;
}

export async function handleCheckout(request, env, deps = {}) {
  const provider = paymentProvider(env);
  const mode = activePaymentMode(env);
  if (!mode) {
    return json({ error: provider === 'dodo' ? 'Payments are locked to Test Mode only.' : 'Payment mode is not configured.' }, 503, request, env);
  }
  const providerConfigured = provider === 'waffo' ? isWaffoApiConfigured(env) : Boolean(env.DODO_PAYMENTS_API_KEY);
  if (!env.DB || !providerConfigured || !env.SITE_ORIGIN) {
    return json({ error: 'Checkout is not configured.' }, 503, request, env);
  }
  let input;
  try { input = await request.json(); } catch { return json({ error: 'Invalid JSON.' }, 400, request, env); }

  const plan = getPlan(String((input && input.plan) || '').trim());
  if (!plan) {
    return json({ error: 'Invalid plan. Choose credits_200 or pro_monthly.' }, 400, request, env);
  }
  const email = String((input && input.email) || '').trim().toLowerCase();
  const token = String((input && input.token) || '').trim();
  if (!EMAIL_RE.test(email) || email.length > 254) {
    return json({ error: 'Enter a valid email address.' }, 400, request, env);
  }
  if (!TOKEN_RE.test(token)) {
    return json({ error: 'Invalid checkout token.' }, 400, request, env);
  }
  if (input && input.expectedMode !== undefined && input.expectedMode !== null && input.expectedMode !== '') {
    const expectedMode = String(input.expectedMode).trim().toLowerCase();
    if (expectedMode !== mode) {
      return json({
        error: mode === 'live'
          ? 'Checkout is now in Live Mode (real USD charge). Please review the updated notice and confirm again.'
          : 'Checkout is currently in Test Mode (no real charge). Please review the updated notice and confirm again.',
        code: 'CHECKOUT_MODE_CHANGED',
        mode,
      }, 409, request, env);
    }
  }

  const productId = provider === 'waffo' ? waffoProductIdForPlan(env, plan.id) : productIdForPlan(env, plan.id);
  if (!productId) {
    return json({ error: 'Selected plan is not configured yet.' }, 503, request, env);
  }

  const orderId = 'pa_ord_' + randomHex(12);
  const nowMs = deps.now ? deps.now() : Date.now();
  const nowIso = new Date(nowMs).toISOString();
  const returnUrl = `${env.SITE_ORIGIN.replace(/\/$/, '')}/payment-success/?order=${orderId}`;

  if (provider === 'waffo') {
    let session;
    try {
      session = await createWaffoCheckoutSession(env, {
        productId,
        currency: CURRENCY,
        buyerEmail: email,
        successUrl: returnUrl,
        orderMerchantExternalId: orderId,
        metadata: { site: 'photoanim', order_id: orderId, plan: plan.id },
      }, deps.fetch, nowMs);
    } catch (err) {
      console.error('Waffo checkout error:', {
        code: (err && err.code) || 'WAFFO_CHECKOUT_ERROR',
        status: (err && err.status) || null,
      });
      return json({ error: 'Could not start checkout. Please try again.' }, 502, request, env);
    }
    await env.DB.prepare(
      `INSERT INTO orders (
         id, email, token_hash, plan, product_id, amount_cents, currency,
         mode, status, provider, waffo_session_id, created_at
       ) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, 'pending', 'waffo', ?9, ?10)`
    ).bind(
      orderId, email, await sha256Hex(token), plan.id, productId,
      plan.amountCents, CURRENCY, mode, session.sessionId, nowIso
    ).run();
    return json({
      orderId,
      plan: plan.id,
      amount: plan.amount,
      currency: plan.currency,
      credits: plan.credits,
      checkoutUrl: session.checkoutUrl,
    }, 200, request, env);
  }

  let session;
  try {
    session = await createCheckoutSession(env, {
      productId,
      email,
      returnUrl,
      billingCurrency: CURRENCY,
      metadata: {
        site: 'photoanim',
        order_id: orderId,
        plan: plan.id,
      },
    }, deps.fetch);
  } catch (err) {
    console.error('Dodo checkout error:', {
      code: (err && err.code) || 'DODO_CHECKOUT_ERROR',
      status: (err && err.status) || null,
    });
    return json({ error: 'Could not start checkout. Please try again.' }, 502, request, env);
  }

  await env.DB.prepare(
    `INSERT INTO orders (
       id, email, token_hash, plan, product_id, amount_cents, currency,
       mode, status, dodo_session_id, created_at
     ) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, 'pending', ?9, ?10)`
  ).bind(
    orderId, email, await sha256Hex(token), plan.id, productId,
    plan.amountCents, CURRENCY, mode, session.sessionId, nowIso
  ).run();

  return json({
    orderId,
    plan: plan.id,
    amount: plan.amount,
    currency: plan.currency,
    credits: plan.credits,
    checkoutUrl: session.checkoutUrl,
  }, 200, request, env);
}

async function createCreditCode(env, email, mode, nowIso) {
  const id = 'pa_cc_' + randomHex(12);
  const code = generateCreditCode();
  const codeHash = await sha256Hex(code);
  await env.DB.prepare(
    `INSERT INTO credit_codes (
       id, code, code_hash, email, mode, credits_balance, credits_total_granted,
       created_at, updated_at
     ) VALUES (?1, ?2, ?3, ?4, ?5, 0, 0, ?6, ?6)`
  ).bind(id, code, codeHash, email, mode, nowIso).run();

  return {
    id,
    code,
    code_hash: codeHash,
    email,
    mode,
    credits_balance: 0,
    credits_total_granted: 0,
    subscription_id: null,
    subscription_status: null,
    subscription_expires_at: null,
  };
}

// "29.00" (Waffo display format) -> 2900. Anything else -> null.
function displayAmountToCents(value) {
  const m = String(value ?? '').trim().match(/^(\d+)(?:\.(\d{1,2}))?$/);
  if (!m) return null;
  return Number(m[1]) * 100 + Number((m[2] || '').padEnd(2, '0'));
}

// Waffo reports subscription periods as calendar dates ("2026-04-10"). A period start is the
// start of that day (UTC); a period end keeps access through the end of that day (UTC), since
// the date does not say at which hour of it the next charge lands. Full ISO times pass through.
function waffoPeriodStart(value) {
  const v = String(value || '').trim();
  return /^\d{4}-\d{2}-\d{2}$/.test(v) ? canonicalIso(v + 'T00:00:00Z') : canonicalIso(v);
}
function waffoPeriodEnd(value) {
  const v = String(value || '').trim();
  if (!/^\d{4}-\d{2}-\d{2}$/.test(v)) return canonicalIso(v);
  const start = Date.parse(v + 'T00:00:00Z');
  return Number.isFinite(start) ? new Date(start + 24 * 60 * 60 * 1000).toISOString() : null;
}

function waffoScopedId(mode, id) {
  return mode === 'live' ? `live:${id}` : id;
}

// Stable refund identity. A provider refund id dedupes deliveries that mint a new event id
// for the same refund. Without one, the event id remains the identity (split partials keep
// distinct event ids and still apply once each).
function waffoRefundKey(mode, eventId, data) {
  const providerId = String((data && (data.refundId || data.refund_id)) || '').trim();
  return `waffo:${waffoScopedId(mode, providerId || eventId)}`;
}

function waffoRefundKeyCandidates(mode, event) {
  const data = (event && event.data) || {};
  const ids = [event && event.eventId, data.refundId, data.refund_id];
  const keys = [];
  for (const id of ids) {
    if (typeof id === 'string' && id) keys.push(`waffo:${waffoScopedId(mode, id)}`);
  }
  return keys;
}

// Waffo webhooks: verified over the raw body before anything is parsed, scoped to
// this store and environment, deduplicated on (eventType, eventId). Orders are matched by the
// orderMerchantExternalId set at checkout (our pa_ord_ id), then by the Waffo order id once
// known. An event that matches no local order grants nothing; its payload stays in
// webhook_events for manual reconciliation.
export async function handleWaffoWebhook(request, env, deps = {}) {
  const mode = activePaymentMode(env);
  const config = waffoConfig(env);
  if (!env.DB || !mode || mode !== config?.mode || !config.webhookPublicKey || !config.storeId ||
      (mode === 'live' && !isWaffoApiConfigured(env))) {
    return json({ error: 'Webhook is not configured.' }, 503);
  }
  const raw = await request.text();
  const nowMs = deps.now ? deps.now() : Date.now();
  const nowIso = new Date(nowMs).toISOString();
  const verified = await verifyWaffoWebhook(
    raw, request.headers.get('X-Waffo-Signature'), config.webhookPublicKey, nowMs
  );
  if (!verified) return json({ error: 'Invalid webhook signature.' }, 401);

  let event;
  try { event = JSON.parse(raw); } catch { return json({ error: 'Invalid JSON.' }, 400); }
  const eventMode = mode === 'live' ? 'prod' : 'test';
  if (!event || event.storeId !== config.storeId || event.mode !== eventMode) {
    return json({ error: 'Event is not for this store and environment.' }, 403);
  }
  const eventType = String(event.eventType || '');
  const eventId = String(event.eventId || '');
  if (!eventType || !eventId) return json({ error: 'Missing eventType or eventId.' }, 400);

  const data = event.data || {};
  const waffoOrderId = typeof data.orderId === 'string' && data.orderId ? data.orderId : null;
  const subscriptionId = waffoOrderId && waffoScopedId(mode, waffoOrderId);
  const externalId = typeof data.orderMerchantExternalId === 'string' ? data.orderMerchantExternalId : '';
  const orderRef = ORDER_RE.test(externalId) ? externalId : null;

  const webhookKey = `waffo:${waffoScopedId(mode, eventType)}:${eventId}`;
  let duplicate = false;
  if (eventType !== 'refund.succeeded') {
    const ins = await env.DB.prepare(
      `INSERT OR IGNORE INTO webhook_events (webhook_id, event_type, mode, order_ref, payload, received_at)
       VALUES (?1, ?2, ?3, ?4, ?5, ?6)`
    ).bind(webhookKey, eventType, mode, orderRef || waffoOrderId, raw, nowIso).run();
    duplicate = !ins.meta || ins.meta.changes === 0;
  }

  const findOrder = async () => {
    let order = null;
    if (orderRef) {
      order = await env.DB.prepare(
        "SELECT * FROM orders WHERE id = ?1 AND mode = ?2 AND provider = 'waffo'"
      ).bind(orderRef, mode).first();
    }
    if (!order && waffoOrderId) {
      order = await env.DB.prepare(
        "SELECT * FROM orders WHERE waffo_order_id = ?1 AND mode = ?2 AND provider = 'waffo'"
      ).bind(waffoOrderId, mode).first();
    }
    return order;
  };
  const buyerEmailFor = order => String(data.buyerEmail || order.email).trim().toLowerCase();
  const currency = String(data.currency || '').toUpperCase();
  const alertDeps = { fetch: deps.fetch, notifier: deps.notifier, nowIso, ctx: deps.ctx, timeoutMs: deps.timeoutMs };
  const alert = (fields) => scheduleOrderNotification(env, {
    site: 'photoanim',
    siteLabel: 'PhotoAnim',
    mode,
    provider: 'waffo',
    ...fields,
    details: { provider: (fields && fields.provider) || 'waffo', ...(fields && fields.details || {}) },
  }, alertDeps);

  if (eventType === 'order.completed') {
    const order = await findOrder();
    if (!order) return json({ received: true, duplicate, ignored: 'unknown_order' });
    if (order.status !== 'pending') return json({ received: true, duplicate });
    const plan = getPlan(order.plan);
    if (!plan || plan.type !== 'one_time') {
      return json({ received: true, duplicate, ignored: 'non_one_time_order' });
    }
    const paymentId = String(data.paymentId || eventId);
    const paidCents = displayAmountToCents(data.amount ?? data.chargedAmount);
    const amountOk = currency === order.currency && paidCents !== null && paidCents >= order.amount_cents;
    const buyerEmail = buyerEmailFor(order);
    if (!amountOk) {
      await env.DB.prepare(
        `UPDATE orders
         SET waffo_order_id = ?2, waffo_payment_id = ?3, buyer_email = ?4, paid_amount_cents = ?5,
             paid_currency = ?6, amount_check = ?7
         WHERE id = ?1`
      ).bind(order.id, waffoOrderId, paymentId, buyerEmail, paidCents, currency || null,
        paidCents === null ? 'unknown' : 'mismatch').run();
      console.error(`order ${order.id}: Waffo amount/currency check failed, not fulfilled`);
      return json({ received: true, duplicate, fulfilled: false });
    }
    const cc = await createCreditCode(env, buyerEmail, mode, nowIso);
    const res = await env.DB.batch([
      env.DB.prepare(
        `UPDATE orders
         SET status = 'paid', waffo_order_id = ?2, waffo_payment_id = ?3, buyer_email = ?4,
             paid_amount_cents = ?5, paid_currency = ?6, amount_check = 'ok', credit_code_id = ?7,
             credits_granted = ?8, paid_at = ?9
         WHERE id = ?1 AND status = 'pending'`
      ).bind(order.id, waffoOrderId, paymentId, buyerEmail, paidCents, currency, cc.id, plan.credits, nowIso),
      env.DB.prepare(
        `UPDATE credit_codes
         SET credits_balance = credits_balance + ?1,
             credits_total_granted = credits_total_granted + ?1,
             updated_at = ?2
         WHERE id = ?3 AND EXISTS (
           SELECT 1 FROM orders WHERE id = ?4 AND status = 'paid' AND credit_code_id = ?3
         )`
      ).bind(plan.credits, nowIso, cc.id, order.id),
      env.DB.prepare(
        `INSERT INTO credit_ledger (id, credit_code_id, mode, delta, balance_after, reason, ref_id, created_at)
         SELECT ?1, c.id, c.mode, ?2, c.credits_balance, 'purchase', ?3, ?4
         FROM credit_codes c
         WHERE c.id = ?5 AND EXISTS (
           SELECT 1 FROM orders WHERE id = ?3 AND status = 'paid' AND credit_code_id = ?5
         )`
      ).bind(`pa_led_${randomHex(12)}`, plan.credits, order.id, nowIso, cc.id),
      env.DB.prepare(
        `INSERT INTO waffo_payments (payment_id, event_type, waffo_order_id, order_id, period_number, amount_cents, currency, created_at)
         VALUES (?1, ?2, ?3, ?4, NULL, ?5, ?6, ?7)
         ON CONFLICT(payment_id) DO NOTHING`
      ).bind(waffoScopedId(mode, paymentId), eventType, waffoOrderId, order.id, paidCents, currency, nowIso),
    ]);
    const fulfilled = Boolean(res && res[0] && res[0].meta && res[0].meta.changes > 0);
    if (!fulfilled) {
      await env.DB.prepare(
        'DELETE FROM credit_codes WHERE id = ?1 AND credits_total_granted = 0 AND subscription_id IS NULL'
      ).bind(cc.id).run();
    } else {
      await alert({
        eventType: 'payment_succeeded',
        sourceEventId: paymentId,
        orderId: order.id,
        amountCents: paidCents,
        currency,
        source: order.source || null,
        details: { plan: order.plan, event: 'order.completed' },
      });
    }
    return json({ received: true, duplicate, fulfilled });
  }

  if (eventType === 'subscription.activated') {
    if (!waffoOrderId) return json({ received: true, duplicate, ignored: 'missing_order_id' });
    const order = await findOrder();
    if (!order) return json({ received: true, duplicate, ignored: 'unknown_order' });
    const plan = getPlan(order.plan);
    if (!plan || plan.id !== 'pro_monthly') {
      return json({ received: true, duplicate, ignored: 'non_subscription_order' });
    }
    if (order.status !== 'pending') return json({ received: true, duplicate });
    const priceCents = displayAmountToCents(data.amount);
    const buyerEmail = buyerEmailFor(order);
    if (currency !== order.currency || priceCents === null || priceCents < order.amount_cents) {
      await env.DB.prepare(
        `UPDATE orders SET waffo_order_id = ?2, buyer_email = ?3, paid_amount_cents = ?4, paid_currency = ?5, amount_check = ?6
         WHERE id = ?1`
      ).bind(order.id, waffoOrderId, buyerEmail, priceCents, currency || null,
        priceCents === null ? 'unknown' : 'mismatch').run();
      console.error(`order ${order.id}: Waffo subscription price/currency check failed, not activated`);
      return json({ received: true, duplicate, fulfilled: false });
    }
    const periodEnd = waffoPeriodEnd(data.currentPeriodEnd);
    if (!periodEnd) return json({ error: 'Missing currentPeriodEnd.' }, 422);

    let cc = await env.DB.prepare('SELECT * FROM credit_codes WHERE subscription_id = ?1 AND mode = ?2')
      .bind(subscriptionId, mode).first();
    const createdFresh = !cc;
    if (!cc) cc = await createCreditCode(env, buyerEmail, mode, nowIso);
    try {
      await env.DB.batch([
        env.DB.prepare(
          `UPDATE credit_codes
           SET subscription_id = ?1, subscription_status = 'active',
               ${proPeriodSetSql({ end: '?2' })},
               subscription_period_number = CASE
                 WHEN subscription_period_number IS NULL OR subscription_period_number < 1 THEN 1
                 ELSE subscription_period_number
               END,
               updated_at = ?3
           WHERE id = ?4`
        ).bind(subscriptionId, periodEnd, nowIso, cc.id),
        env.DB.prepare(
          `UPDATE orders
           SET status = 'paid', waffo_order_id = ?2, buyer_email = ?3, paid_amount_cents = ?4,
               paid_currency = ?5, amount_check = 'ok', credit_code_id = ?6, paid_at = ?7
           WHERE id = ?1 AND status = 'pending'`
        ).bind(order.id, waffoOrderId, buyerEmail, priceCents, currency, cc.id, nowIso),
      ]);
    } catch (err) {
      // Lost a race with a concurrent delivery of the same activation (unique subscription_id):
      // drop the unused code and let Waffo retry, which then finds the winner's code.
      if (createdFresh) {
        await env.DB.prepare(
          'DELETE FROM credit_codes WHERE id = ?1 AND subscription_id IS NULL AND credits_total_granted = 0'
        ).bind(cc.id).run();
      }
      console.error('Waffo subscription activation failed:', { code: 'WAFFO_ACTIVATION_FAILED' });
      return json({ error: 'Could not record activation; retry.' }, 503);
    }
    await alert({
      eventType: 'payment_succeeded',
      sourceEventId: eventId,
      orderId: order.id,
      amountCents: priceCents,
      currency,
      source: order.source || null,
      details: { plan: order.plan, event: 'subscription.activated' },
    });
    return json({ received: true, duplicate, fulfilled: true });
  }

  if (eventType === 'subscription.payment_succeeded') {
    // A receipt only: access comes from subscription.activated / subscription.renewed.
    const order = await findOrder();
    const paymentId = String(data.paymentId || eventId);
    const periodNumber = Number.isInteger(data.periodNumber) ? data.periodNumber : null;
    const paidCents = displayAmountToCents(data.amount ?? data.chargedAmount);
    const stmts = [
      env.DB.prepare(
        `INSERT INTO waffo_payments (payment_id, event_type, waffo_order_id, order_id, period_number, amount_cents, currency, created_at)
         VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8)
         ON CONFLICT(payment_id) DO UPDATE SET
           event_type = excluded.event_type,
           amount_cents = COALESCE(excluded.amount_cents, waffo_payments.amount_cents),
           currency = COALESCE(excluded.currency, waffo_payments.currency),
           order_id = COALESCE(waffo_payments.order_id, excluded.order_id)`
      ).bind(waffoScopedId(mode, paymentId), eventType, waffoOrderId, order ? order.id : null, periodNumber,
        paidCents, currency || null, nowIso),
    ];
    if (subscriptionId) {
      // An authoritative payment receipt overrides any amount/currency previously inferred by an out-of-order refund seed.
      stmts.push(env.DB.prepare(
        `INSERT INTO subscription_payments (dodo_payment_id, dodo_subscription_id, order_id, amount_cents, currency, status, refunded_amount_cents, created_at)
         VALUES (?1, ?2, ?3, ?4, ?5, 'paid', 0, ?6)
         ON CONFLICT(dodo_payment_id) DO UPDATE SET
           amount_cents = COALESCE(excluded.amount_cents, subscription_payments.amount_cents),
           currency = COALESCE(excluded.currency, subscription_payments.currency),
           order_id = COALESCE(subscription_payments.order_id, excluded.order_id)`
      ).bind(`waffo:${waffoScopedId(mode, paymentId)}`, subscriptionId, order ? order.id : null,
        paidCents, currency || null, nowIso));
    }
    if (order) {
      if (periodNumber === null || periodNumber === 1) {
        stmts.push(env.DB.prepare(
          `UPDATE orders SET waffo_payment_id = COALESCE(waffo_payment_id, ?2), waffo_order_id = COALESCE(waffo_order_id, ?3)
           WHERE id = ?1`
        ).bind(order.id, paymentId, waffoOrderId));
      } else {
        stmts.push(env.DB.prepare(
          `UPDATE orders SET waffo_order_id = COALESCE(waffo_order_id, ?2)
           WHERE id = ?1`
        ).bind(order.id, waffoOrderId));
      }
    }
    await env.DB.batch(stmts);
    // Period 1 is already covered by subscription.activated. Later periods are separate charges
    // and use the payment id so a replay of the same charge does not send a second email.
    if (!duplicate && Number.isInteger(periodNumber) && periodNumber > 1) {
      await alert({
        eventType: 'payment_succeeded',
        sourceEventId: paymentId,
        orderId: order ? order.id : (orderRef || null),
        amountCents: paidCents,
        currency: currency || (order && order.currency) || CURRENCY,
        source: order ? order.source || null : null,
        details: { plan: order ? order.plan : 'pro_monthly', event: 'subscription.payment_succeeded', periodNumber },
      });
    }
    return json({ received: true, duplicate, recorded: true, matchedOrder: Boolean(order) });
  }

  if (eventType === 'subscription.renewed' || eventType === 'subscription.recovered') {
    // The billing period rolled forward (a renewal, or an overdue renewal collected on retry):
    // access runs to the new period end and the 1,000 conversions start counting again from
    // the new period start.
    if (!waffoOrderId) return json({ received: true, duplicate, ignored: 'missing_order_id' });
    const periodEnd = waffoPeriodEnd(data.currentPeriodEnd);
    const periodStart = waffoPeriodStart(data.currentPeriodStart);
    if (!periodEnd || !periodStart) return json({ error: 'Missing current period.' }, 422);
    const renewalPeriod = Number.isInteger(data.periodNumber) ? data.periodNumber : null;
    const existingSub = await env.DB.prepare(
      'SELECT subscription_status, usage_period_start, subscription_period_number FROM credit_codes WHERE subscription_id = ?1 AND mode = ?2'
    ).bind(subscriptionId, mode).first();
    if (!existingSub) {
      // Not activated here yet: ask Waffo to retry rather than drop the new period.
      return json({ error: 'Subscription not known yet; retry.' }, 409);
    }
    if (existingSub.subscription_status === 'refunded') {
      let alreadyRefundedPeriod = Boolean(
        (existingSub.usage_period_start && periodStart <= existingSub.usage_period_start) ||
        (Number.isInteger(existingSub.subscription_period_number) && renewalPeriod !== null && renewalPeriod <= existingSub.subscription_period_number)
      );
      if (!alreadyRefundedPeriod && renewalPeriod !== null) {
        const refundedPay = await env.DB.prepare(
          `SELECT 1 FROM waffo_payments wp
           JOIN subscription_payments sp ON sp.dodo_payment_id = 'waffo:' || wp.payment_id
           WHERE wp.waffo_order_id = ?1 AND wp.period_number = ?2 AND sp.status = 'refunded'
             AND ((?3 = 'live' AND wp.payment_id LIKE 'live:%') OR (?3 = 'test' AND wp.payment_id NOT LIKE 'live:%'))
           LIMIT 1`
        ).bind(waffoOrderId, renewalPeriod, mode).first();
        if (refundedPay) alreadyRefundedPeriod = true;
      }
      if (!alreadyRefundedPeriod && renewalPeriod !== null) {
        const orderForRenew = await findOrder();
        const refEvents = await env.DB.prepare(
          `SELECT payload FROM webhook_events
           WHERE mode = ?1 AND event_type = 'refund.succeeded'
             AND (order_ref = ?2 OR (?3 IS NOT NULL AND order_ref = ?3))`
        ).bind(mode, waffoOrderId, orderForRenew ? orderForRenew.id : null).all();
        for (const row of (refEvents && refEvents.results) || []) {
          try {
            const ev = JSON.parse(row.payload);
            if (ev && ev.data && ev.data.periodNumber === renewalPeriod) {
              const pid = typeof ev.data.paymentId === 'string' && ev.data.paymentId ? ev.data.paymentId : null;
              if (!pid) {
                for (const rid of waffoRefundKeyCandidates(mode, ev)) {
                  const pr = await env.DB.prepare(
                    'SELECT is_partial FROM processed_refunds WHERE refund_id = ?1'
                  ).bind(rid).first();
                  if (pr && pr.is_partial === 0) { alreadyRefundedPeriod = true; break; }
                }
                if (alreadyRefundedPeriod) break;
                continue;
              }
              const sp = await env.DB.prepare(
                'SELECT status FROM subscription_payments WHERE dodo_payment_id = ?1'
              ).bind(`waffo:${waffoScopedId(mode, pid)}`).first();
              if (!sp || sp.status === 'refunded') { alreadyRefundedPeriod = true; break; }
            }
          } catch {}
        }
      }
      if (alreadyRefundedPeriod) {
        return json({ received: true, duplicate, ignored: 'period_already_refunded' });
      }
    }
    const orderForRenewAtomic = await findOrder();
    const r = await env.DB.prepare(
      `UPDATE credit_codes
       SET subscription_status = 'active',
           ${proPeriodSetSql({ end: '?2', start: '?5' })},
           subscription_period_number = CASE
             WHEN ?6 IS NOT NULL AND (usage_period_start IS NULL OR ?5 > usage_period_start) AND (subscription_period_number IS NULL OR ?6 > subscription_period_number) THEN ?6
             WHEN ?6 IS NULL AND (usage_period_start IS NULL OR ?5 > usage_period_start) THEN NULL
             ELSE subscription_period_number
           END,
           updated_at = ?3
       WHERE subscription_id = ?1 AND mode = ?4
         AND NOT (
           subscription_status = 'refunded'
           AND (
             (usage_period_start IS NOT NULL AND ?5 <= usage_period_start)
             OR (subscription_period_number IS NOT NULL AND ?6 IS NOT NULL AND ?6 <= subscription_period_number)
           )
         )
         AND (
           ?6 IS NULL
           OR (
             NOT EXISTS (
               SELECT 1 FROM waffo_payments wp
               JOIN subscription_payments sp ON sp.dodo_payment_id = 'waffo:' || wp.payment_id
               WHERE wp.waffo_order_id = ?7 AND wp.period_number = ?6 AND sp.status = 'refunded'
                 AND ((?4 = 'live' AND wp.payment_id LIKE 'live:%') OR (?4 = 'test' AND wp.payment_id NOT LIKE 'live:%'))
             )
             AND NOT EXISTS (
               SELECT 1 FROM webhook_events we
               JOIN processed_refunds pr
                 ON (
                   pr.refund_id = 'waffo:' || CASE WHEN ?4 = 'live' THEN 'live:' ELSE '' END || json_extract(we.payload, '$.eventId')
                   OR pr.refund_id = 'waffo:' || CASE WHEN ?4 = 'live' THEN 'live:' ELSE '' END || json_extract(we.payload, '$.data.refundId')
                   OR pr.refund_id = 'waffo:' || CASE WHEN ?4 = 'live' THEN 'live:' ELSE '' END || json_extract(we.payload, '$.data.refund_id')
                 )
               WHERE we.mode = ?4
                 AND we.event_type = 'refund.succeeded'
                 AND (we.order_ref = ?7 OR (?8 IS NOT NULL AND we.order_ref = ?8))
                 AND CAST(json_extract(we.payload, '$.data.periodNumber') AS INTEGER) = ?6
                 AND pr.is_partial = 0
             )
           )
         )`
    ).bind(subscriptionId, periodEnd, nowIso, mode, periodStart, renewalPeriod, waffoOrderId, orderForRenewAtomic ? orderForRenewAtomic.id : null).run();
    if (!r.meta || r.meta.changes === 0) {
      const checkSub = await env.DB.prepare(
        'SELECT subscription_status FROM credit_codes WHERE subscription_id = ?1 AND mode = ?2'
      ).bind(subscriptionId, mode).first();
      if (checkSub) {
        return json({ received: true, duplicate, ignored: 'period_already_refunded' });
      }
      return json({ error: 'Subscription not known yet; retry.' }, 409);
    }
    return json({ received: true, duplicate, renewed: true });
  }

  if (eventType === 'subscription.canceled') {
    // Terminated around the period end: no further renewals; access already ends at the
    // recorded period end, after which the code falls back to any credits it holds.
    if (waffoOrderId) {
      await env.DB.prepare(
        `UPDATE credit_codes SET subscription_status = 'cancelled', updated_at = ?2
         WHERE subscription_id = ?1 AND mode = ?3 AND subscription_status = 'active'`
      ).bind(subscriptionId, nowIso, mode).run();
    }
    return json({ received: true, duplicate, cancelled: Boolean(waffoOrderId) });
  }

  if (eventType === 'refund.succeeded') {
    const refundKey = waffoRefundKey(mode, eventId, data);
    const existingReceipt = await env.DB.prepare(
      'SELECT 1 FROM webhook_events WHERE webhook_id = ?1'
    ).bind(webhookKey).first();
    const existingRefund = await env.DB.prepare(
      'SELECT 1 FROM processed_refunds WHERE refund_id = ?1'
    ).bind(refundKey).first();
    if (existingReceipt || existingRefund) {
      return json({ received: true, duplicate: true, refunded: true });
    }

    const paymentId = typeof data.paymentId === 'string' && data.paymentId ? data.paymentId : null;
    const rawRefund = displayAmountToCents(data.refundedAmount ?? data.amount);
    const originalCharged = displayAmountToCents(data.originalChargedAmount);

    const findRefundOrder = async () => {
      let order = await findOrder();
      if (!order && paymentId) {
        order = await env.DB.prepare(
          "SELECT * FROM orders WHERE waffo_payment_id = ?1 AND mode = ?2 AND provider = 'waffo'"
        ).bind(paymentId, mode).first();
      }
      if (!order && paymentId) {
        const payRow = await env.DB.prepare(
          'SELECT order_id FROM waffo_payments WHERE payment_id = ?1'
        ).bind(waffoScopedId(mode, paymentId)).first();
        if (payRow && payRow.order_id) {
          order = await env.DB.prepare(
            "SELECT * FROM orders WHERE id = ?1 AND mode = ?2 AND provider = 'waffo'"
          ).bind(payRow.order_id, mode).first();
        }
      }
      return order;
    };

    for (let attempt = 0; attempt < 5; attempt++) {
      const order = await findRefundOrder();
      const subCreditCode = subscriptionId
        ? await env.DB.prepare(
            'SELECT * FROM credit_codes WHERE subscription_id = ?1 AND mode = ?2'
          ).bind(subscriptionId, mode).first()
        : (order && order.plan === 'pro_monthly' && order.credit_code_id
          ? await env.DB.prepare(
              'SELECT * FROM credit_codes WHERE id = ?1 AND mode = ?2'
            ).bind(order.credit_code_id, mode).first()
          : null);

      if (!order && !subCreditCode) {
        // Out-of-order refund.succeeded (e.g. without orderMerchantExternalId) may arrive
        // before order.completed or subscription.activated. Return 409 without recording a
        // webhook receipt so Waffo retries once the order is recorded.
        return json({
          error: 'Order not yet recorded; retry refund webhook.',
          code: 'ORDER_NOT_FOUND_RETRY',
        }, 409);
      }

      const isSubscriptionRefund = Boolean(subCreditCode || (order && order.plan === 'pro_monthly'));
      if (isSubscriptionRefund) {
        if (order && order.status === 'pending' && !subCreditCode) {
          return json({
            error: 'Subscription payment not yet finalized; retry refund webhook.',
            code: 'ORDER_PENDING_PAYMENT',
          }, 409);
        }

        const rawWaffoOrderId = waffoOrderId ||
          (order && order.waffo_order_id) ||
          (subCreditCode && subCreditCode.subscription_id
            ? subCreditCode.subscription_id.replace(/^live:/, '')
            : '');
        const paymentRow = paymentId
          ? await env.DB.prepare('SELECT amount_cents, currency, period_number, created_at FROM waffo_payments WHERE payment_id = ?1')
              .bind(waffoScopedId(mode, paymentId)).first()
          : null;
        const refundPeriod = Number.isInteger(data.periodNumber)
          ? data.periodNumber
          : (paymentRow && Number.isInteger(paymentRow.period_number)
            ? paymentRow.period_number
            : (order && order.waffo_payment_id && paymentId === order.waffo_payment_id ? 1 : null));
        // Only the active entitlement period recorded on credit_codes by activated/renewed/recovered
        // determines whether a refund is for a historical, current, or not-yet-activated period.
        // A payment receipt (waffo_payments) alone never activates a period.
        let activePeriod = subCreditCode && Number.isInteger(subCreditCode.subscription_period_number)
          ? subCreditCode.subscription_period_number
          : null;
        // For pre-migration rows with NULL subscription_period_number, resolve from usage_period_start
        // (NULL => initial period 1) or recorded renewal/recovery webhooks. If still indeterminate,
        // never guess: return retryable 409 without recording a dedup receipt.
        if (subCreditCode && activePeriod === null) {
          if (!subCreditCode.usage_period_start) {
            activePeriod = 1;
          } else if (rawWaffoOrderId) {
            const renRow = await env.DB.prepare(
              `SELECT CASE
                 WHEN COUNT(*) > 0
                   AND SUM(CASE WHEN json_extract(payload, '$.data.periodNumber') IS NULL THEN 1 ELSE 0 END) = 0
                   AND COUNT(DISTINCT CAST(json_extract(payload, '$.data.periodNumber') AS INTEGER)) = 1
                   THEN MAX(CAST(json_extract(payload, '$.data.periodNumber') AS INTEGER))
                 ELSE NULL
               END AS max_period
               FROM webhook_events
               WHERE mode = ?1 AND event_type IN ('subscription.renewed', 'subscription.recovered')
                 AND (order_ref = ?2 OR (?3 IS NOT NULL AND order_ref = ?3))
                 AND strftime('%Y-%m-%dT%H:%M:%fZ', json_extract(payload, '$.data.currentPeriodStart')) =
                     strftime('%Y-%m-%dT%H:%M:%fZ', ?4)`
            ).bind(mode, rawWaffoOrderId, order ? order.id : null, subCreditCode.usage_period_start).first();
            if (renRow && Number.isInteger(renRow.max_period)) {
              activePeriod = renRow.max_period;
            }
          }
        }
        const isHistoricalPeriod = Boolean(
          (Number.isInteger(refundPeriod) && Number.isInteger(activePeriod) && refundPeriod < activePeriod) ||
          (refundPeriod === 1 && subCreditCode && subCreditCode.usage_period_start)
        );

        // Validate refund amount and currency before changing any entitlement:
        // invalid or partial refunds must never revoke the whole Pro period, and Waffo refunds
        // do not cancel recurring billing (only the refunded period's entitlement is revoked on full refund).
        if (rawRefund === null || rawRefund <= 0 || !currency) {
          return json({
            error: 'Subscription refund amount/currency is incomplete; entitlement unchanged.',
            code: 'REFUND_INCOMPLETE_DATA',
            localTerminated: false,
            historicalPeriod: isHistoricalPeriod,
            accountingPending: true,
          }, 422);
        }
        const orderBillingCurrency = String((order && (order.paid_currency || order.currency)) || CURRENCY).toUpperCase();
        const subPayKey = paymentId ? `waffo:${waffoScopedId(mode, paymentId)}` : null;
        const curSubPay = subPayKey
          ? await env.DB.prepare('SELECT * FROM subscription_payments WHERE dodo_payment_id = ?1')
              .bind(subPayKey).first()
          : null;
        // Validate refund currency BEFORE writing any ledger row so a rejected 422 never mutates D1.
        const seedCurrency = String((paymentRow && paymentRow.currency) || orderBillingCurrency).toUpperCase();
        const payBillingCurrency = String((curSubPay && curSubPay.currency) || seedCurrency).toUpperCase();
        const priorRefundCurrency = String(
          (curSubPay && curSubPay.refunded_currency) ||
          (!curSubPay && order && order.refunded_currency) || ''
        ).toUpperCase();
        if (currency !== payBillingCurrency || (priorRefundCurrency && currency !== priorRefundCurrency)) {
          return json({
            error: 'Subscription refund currency does not match payment currency; entitlement unchanged.',
            code: 'REFUND_CURRENCY_MISMATCH',
            localTerminated: false,
            historicalPeriod: isHistoricalPeriod,
            accountingPending: true,
          }, 422);
        }

        const seedAmount = (originalCharged !== null && originalCharged > 0)
          ? originalCharged
          : ((paymentRow && paymentRow.amount_cents) || (order && (order.paid_amount_cents || order.amount_cents)) || PLANS.pro_monthly.amountCents);
        const baseAmount = (originalCharged !== null && originalCharged > 0)
          ? originalCharged
          : ((curSubPay && curSubPay.amount_cents) || seedAmount);
        const receiptIsPartial = baseAmount > 0 && rawRefund < baseAmount;
        const targetCodeId = (subCreditCode && subCreditCode.id) || (order && order.credit_code_id) || null;
        // If the billing period cannot be determined deterministically (missing periodNumber with no
        // confirmed paymentId mapping, or an unnumbered active period other than known-historical Period 1),
        // never guess or auto-revoke: persist an atomic manual-review record and return 200.
        if (refundPeriod === null || (!isHistoricalPeriod && subCreditCode && activePeriod === null)) {
          const reviewReason = refundPeriod === null ? 'refund_period_unknown' : 'subscription_period_unknown';
          const eventTimestampIso = (typeof event.timestamp === 'string' && !Number.isNaN(Date.parse(event.timestamp)))
            ? new Date(event.timestamp).toISOString()
            : nowIso;
          const reviewResults = await env.DB.batch([
            env.DB.prepare(
              `INSERT INTO pending_refund_reviews (
                 refund_id, mode, order_id, waffo_order_id, payment_id, credit_code_id,
                 amount_cents, currency, event_timestamp, reason, payload, status, created_at
               )
               SELECT ?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10, ?11, 'pending', ?12
               WHERE NOT EXISTS (SELECT 1 FROM webhook_events WHERE webhook_id = ?13)
                 AND NOT EXISTS (SELECT 1 FROM processed_refunds WHERE refund_id = ?1)`
            ).bind(
              refundKey, mode, order ? order.id : null, rawWaffoOrderId || null,
              paymentId, targetCodeId, rawRefund, currency, eventTimestampIso,
              reviewReason, raw, nowIso, webhookKey
            ),
            env.DB.prepare(
              `INSERT INTO webhook_events (webhook_id, event_type, mode, order_ref, payload, received_at)
               SELECT ?1, ?2, ?3, ?4, ?5, ?6 WHERE changes() > 0`
            ).bind(webhookKey, eventType, mode, orderRef || waffoOrderId, raw, nowIso),
            env.DB.prepare(
              `INSERT INTO processed_refunds (refund_id, order_id, payment_id, amount_cents, currency, is_partial, created_at)
               SELECT ?1, ?2, ?3, ?4, ?5, ?6, ?7 WHERE changes() > 0`
            ).bind(refundKey, order ? order.id : null, paymentId, rawRefund, currency, receiptIsPartial ? 1 : 0, nowIso),
          ]);
          const recorded = Boolean(reviewResults[0]?.meta?.changes > 0);
          return json({
            received: true,
            duplicate: !recorded,
            refunded: false,
            manualReviewRequired: true,
            reason: reviewReason,
            subscriptionTerminated: false,
          });
        }
        let isPartial;
        let stmts;
        if (subPayKey) {
          const prevRefunded = curSubPay ? (curSubPay.refunded_amount_cents || 0) : 0;
          if ((curSubPay && curSubPay.status === 'refunded') || (baseAmount > 0 && (prevRefunded >= baseAmount || prevRefunded + rawRefund > baseAmount))) {
            return json({
              error: 'Subscription payment is already fully refunded or refund exceeds payment total; manual reconciliation required.',
              code: 'REFUND_RECONCILIATION_REQUIRED',
              localTerminated: false,
              historicalPeriod: isHistoricalPeriod,
              reconciliationRequired: true,
              partial: receiptIsPartial,
              alreadyRefundedCents: prevRefunded,
            }, 409);
          }
          const nextRefundedAmount = prevRefunded + rawRefund;
          isPartial = baseAmount > 0 && nextRefundedAmount < baseAmount;
          const nextStatus = isPartial ? 'partially_refunded' : 'refunded';
          const isInitialOrderCharge = Boolean(
            order && (order.status === 'paid' || order.status === 'partially_refunded') &&
            (!Number.isInteger(refundPeriod) || refundPeriod === 1) &&
            (!order.waffo_payment_id || order.waffo_payment_id === paymentId)
          );
          const firstStmt = curSubPay
            ? env.DB.prepare(
                `UPDATE subscription_payments
                 SET status = ?2,
                     refunded_amount_cents = ?3,
                     refunded_currency = COALESCE(refunded_currency, ?7),
                     refunded_at = COALESCE(refunded_at, ?4)
                 WHERE dodo_payment_id = ?1
                   AND refunded_amount_cents = ?5
                   AND NOT EXISTS (SELECT 1 FROM webhook_events WHERE webhook_id = ?6)
                   AND NOT EXISTS (SELECT 1 FROM processed_refunds WHERE refund_id = ?8)`
              ).bind(subPayKey, nextStatus, nextRefundedAmount, nowIso, prevRefunded, webhookKey, currency, refundKey)
            : env.DB.prepare(
                `INSERT INTO subscription_payments (
                   dodo_payment_id, dodo_subscription_id, order_id, amount_cents, currency,
                   status, refunded_amount_cents, refunded_currency, created_at, refunded_at
                 )
                 SELECT ?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?9
                 WHERE NOT EXISTS (SELECT 1 FROM subscription_payments WHERE dodo_payment_id = ?1)
                   AND NOT EXISTS (SELECT 1 FROM webhook_events WHERE webhook_id = ?10)
                   AND NOT EXISTS (SELECT 1 FROM processed_refunds WHERE refund_id = ?11)`
              ).bind(
                subPayKey, subscriptionId || (order ? order.id : subPayKey), order ? order.id : null,
                seedAmount, seedCurrency, nextStatus, nextRefundedAmount, currency, nowIso,
                webhookKey, refundKey
              );
          stmts = [
            firstStmt,
            env.DB.prepare(
              `INSERT INTO webhook_events (webhook_id, event_type, mode, order_ref, payload, received_at)
               SELECT ?1, ?2, ?3, ?4, ?5, ?6 WHERE changes() > 0`
            ).bind(webhookKey, eventType, mode, orderRef || waffoOrderId, raw, nowIso),
            env.DB.prepare(
              `INSERT INTO processed_refunds (refund_id, order_id, payment_id, amount_cents, currency, is_partial, created_at)
               SELECT ?1, ?2, ?3, ?4, ?5, ?6, ?7 WHERE changes() > 0`
            ).bind(refundKey, order ? order.id : null, paymentId, rawRefund, currency, receiptIsPartial ? 1 : 0, nowIso),
          ];
          if (isInitialOrderCharge) {
            const orderMirrorStatus = isHistoricalPeriod ? 'partially_refunded' : nextStatus;
            stmts.push(
              env.DB.prepare(
                `UPDATE orders
                 SET status = ?2,
                     refunded_amount_cents = ?3,
                     refunded_currency = COALESCE(refunded_currency, ?5),
                     refunded_at = COALESCE(refunded_at, ?4),
                     waffo_payment_id = COALESCE(waffo_payment_id, ?7)
                 WHERE id = ?1
                   AND mode = ?6
                   AND provider = 'waffo'
                   AND status IN ('paid', 'partially_refunded')
                   AND changes() > 0`
              ).bind(order.id, orderMirrorStatus, nextRefundedAmount, nowIso, currency, mode, paymentId)
            );
          }
        } else if (order && (order.status === 'paid' || order.status === 'partially_refunded')) {
          const prevRefunded = order.refunded_amount_cents || 0;
          if (baseAmount > 0 && (prevRefunded >= baseAmount || prevRefunded + rawRefund > baseAmount)) {
            return json({
              error: 'Subscription order is already fully refunded or refund exceeds payment total; manual reconciliation required.',
              code: 'REFUND_RECONCILIATION_REQUIRED',
              localTerminated: false,
              historicalPeriod: isHistoricalPeriod,
              reconciliationRequired: true,
              partial: receiptIsPartial,
              alreadyRefundedCents: prevRefunded,
            }, 409);
          }
          const nextRefundedAmount = prevRefunded + rawRefund;
          isPartial = baseAmount > 0 && nextRefundedAmount < baseAmount;
          const nextStatus = isPartial ? 'partially_refunded' : 'refunded';
          const orderMirrorStatus = isHistoricalPeriod ? 'partially_refunded' : nextStatus;
          stmts = [
            env.DB.prepare(
              `UPDATE orders
               SET status = ?2, refunded_amount_cents = ?3, refunded_currency = COALESCE(refunded_currency, ?7),
                   refunded_at = ?4
               WHERE id = ?1
                 AND mode = ?9
                 AND provider = 'waffo'
                 AND status IN ('paid', 'partially_refunded')
                 AND refunded_amount_cents = ?5
                 AND NOT EXISTS (SELECT 1 FROM webhook_events WHERE webhook_id = ?6)
                 AND NOT EXISTS (SELECT 1 FROM processed_refunds WHERE refund_id = ?8)`
            ).bind(order.id, orderMirrorStatus, nextRefundedAmount, nowIso, prevRefunded, webhookKey, currency, refundKey, mode),
            env.DB.prepare(
              `INSERT INTO webhook_events (webhook_id, event_type, mode, order_ref, payload, received_at)
               SELECT ?1, ?2, ?3, ?4, ?5, ?6 WHERE changes() > 0`
            ).bind(webhookKey, eventType, mode, orderRef || waffoOrderId, raw, nowIso),
            env.DB.prepare(
              `INSERT INTO processed_refunds (refund_id, order_id, payment_id, amount_cents, currency, is_partial, created_at)
               SELECT ?1, ?2, ?3, ?4, ?5, ?6, ?7 WHERE changes() > 0`
            ).bind(refundKey, order.id, paymentId, rawRefund, currency, receiptIsPartial ? 1 : 0, nowIso),
          ];
        } else {
          isPartial = receiptIsPartial;
          stmts = [
            env.DB.prepare(
              `INSERT INTO processed_refunds (refund_id, order_id, payment_id, amount_cents, currency, is_partial, created_at)
               SELECT ?1, ?2, ?3, ?4, ?5, ?6, ?7
               WHERE NOT EXISTS (SELECT 1 FROM webhook_events WHERE webhook_id = ?8)
                 AND NOT EXISTS (SELECT 1 FROM processed_refunds WHERE refund_id = ?1)`
            ).bind(refundKey, order ? order.id : null, paymentId, rawRefund, currency, receiptIsPartial ? 1 : 0, nowIso, webhookKey),
            env.DB.prepare(
              `INSERT INTO webhook_events (webhook_id, event_type, mode, order_ref, payload, received_at)
               SELECT ?1, ?2, ?3, ?4, ?5, ?6 WHERE changes() > 0`
            ).bind(webhookKey, eventType, mode, orderRef || waffoOrderId, raw, nowIso),
          ];
        }
        let shouldRevokePeriod = Boolean(!isHistoricalPeriod && !isPartial && (subscriptionId || targetCodeId));
        const samePeriodAlreadyRefunded = Boolean(
          subCreditCode && subCreditCode.subscription_status === 'refunded' &&
          Number.isInteger(refundPeriod) && Number.isInteger(activePeriod) && refundPeriod === activePeriod
        );
        if (shouldRevokePeriod && samePeriodAlreadyRefunded) shouldRevokePeriod = false;
        let revokeStmtIdx = -1;
        if (shouldRevokePeriod) {
          const observedUsageStart = (subCreditCode && subCreditCode.usage_period_start) || '';
          const observedExpiresAt = (subCreditCode && subCreditCode.subscription_expires_at) || '';
          const periodInt = Number.isInteger(refundPeriod) ? refundPeriod : null;
          revokeStmtIdx = stmts.length;
          // Revoke Pro atomically inside the SAME DB.batch transaction as financial accounting by
          // matching credit_codes.subscription_period_number (set only when activated/renewed/recovered
          // actually grants that period). Payment receipts alone never advance subscription_period_number,
          // so: (a) a Period 4 receipt does not block Period 3 revocation, (b) a Period 4 refund before
          // Period 4 renewal does not revoke active Period 3, and (c) a concurrent same-period renewal
          // is revoked atomically while a concurrent newer-period renewal is preserved.
          stmts.push(
            env.DB.prepare(
              `UPDATE credit_codes
               SET subscription_status = 'refunded',
                   subscription_expires_at = ?1,
                   updated_at = ?1
               WHERE mode = ?2
                 AND COALESCE(subscription_status, '') != 'refunded'
                 AND (
                 (?3 IS NOT NULL AND subscription_id = ?3)
                 OR (?4 IS NOT NULL AND id = ?4)
               )
                 AND (
                   subscription_period_number = ?5
                   OR (
                     subscription_period_number IS NULL
                     AND ?5 = ?10
                     AND COALESCE(usage_period_start, '') = ?6
                     AND COALESCE(subscription_expires_at, '') = ?7
                     AND (?5 != 1 OR usage_period_start IS NULL)
                     AND (
                       ?8 = ''
                       OR NOT EXISTS (
                         SELECT 1 FROM webhook_events we
                         WHERE we.mode = ?2
                           AND we.event_type IN ('subscription.renewed', 'subscription.recovered')
                           AND (we.order_ref = ?8 OR (?9 IS NOT NULL AND we.order_ref = ?9))
                           AND CAST(json_extract(we.payload, '$.data.periodNumber') AS INTEGER) > ?5
                       )
                     )
                   )
                 )
                 AND changes() > 0`
            ).bind(
              nowIso, mode, subscriptionId || null, targetCodeId,
              periodInt, observedUsageStart, observedExpiresAt,
              rawWaffoOrderId || '', order ? order.id : null, activePeriod
            )
          );
        }
        if (paymentId && Number.isInteger(refundPeriod) && rawWaffoOrderId) {
          // Record the payment-to-period mapping atomically in the same batch so even if refund.succeeded
          // arrives before both subscription.payment_succeeded and subscription.renewed, the late renewal
          // sees this period as already refunded and refuses to open it.
          stmts.push(
            env.DB.prepare(
              `INSERT OR IGNORE INTO waffo_payments (payment_id, event_type, waffo_order_id, order_id, period_number, amount_cents, currency, created_at)
               SELECT ?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8
               WHERE EXISTS (SELECT 1 FROM webhook_events WHERE webhook_id = ?9)`
            ).bind(
              waffoScopedId(mode, paymentId), eventType, rawWaffoOrderId, order ? order.id : null,
              refundPeriod, baseAmount, payBillingCurrency, nowIso, webhookKey
            )
          );
        }
        const batchRes = await env.DB.batch(stmts);
        const updated = batchRes && batchRes[0] && batchRes[0].meta && batchRes[0].meta.changes > 0;
        if (updated) {
          const actuallyTerminated = revokeStmtIdx >= 0 && Boolean(
            batchRes[revokeStmtIdx] && batchRes[revokeStmtIdx].meta && batchRes[revokeStmtIdx].meta.changes > 0
          );
          const effectiveHistorical = isHistoricalPeriod || Boolean(
            shouldRevokePeriod && !actuallyTerminated &&
            (!Number.isInteger(refundPeriod) || !Number.isInteger(activePeriod) || refundPeriod <= activePeriod)
          );
          await alert({
            eventType: 'refund_succeeded',
            sourceEventId: eventId,
            orderId: order ? order.id : null,
            amountCents: rawRefund,
            currency,
            source: order ? order.source || null : null,
            details: { partial: isPartial, subscription: true, periodNumber: refundPeriod },
          });
          return json({
            received: true,
            duplicate: false,
            refunded: true,
            partial: isPartial,
            subscriptionTerminated: actuallyTerminated,
            historicalPeriod: effectiveHistorical,
          });
        }
        const racedReceipt = await env.DB.prepare(
          'SELECT 1 FROM webhook_events WHERE webhook_id = ?1'
        ).bind(webhookKey).first();
        const racedRefund = await env.DB.prepare(
          'SELECT 1 FROM processed_refunds WHERE refund_id = ?1'
        ).bind(refundKey).first();
        if (racedReceipt || racedRefund) {
          return json({ received: true, duplicate: true, refunded: true });
        }
        continue;
      }

      // One-time Credits Pack refund
      if (!order || order.status === 'pending') {
        return json({
          error: 'Order payment not yet finalized; retry refund webhook.',
          code: 'ORDER_PENDING_PAYMENT',
        }, 409);
      }
      if (order.status === 'refunded') {
        await env.DB.prepare(
          `INSERT OR IGNORE INTO webhook_events (webhook_id, event_type, mode, order_ref, payload, received_at)
           VALUES (?1, ?2, ?3, ?4, ?5, ?6)`
        ).bind(webhookKey, eventType, mode, orderRef || waffoOrderId, raw, nowIso).run();
        return json({ received: true, duplicate: true, refunded: true, ignored: 'order_already_refunded' });
      }
      if (order.status !== 'paid' && order.status !== 'partially_refunded') {
        await env.DB.prepare(
          `INSERT OR IGNORE INTO webhook_events (webhook_id, event_type, mode, order_ref, payload, received_at)
           VALUES (?1, ?2, ?3, ?4, ?5, ?6)`
        ).bind(webhookKey, eventType, mode, orderRef || waffoOrderId, raw, nowIso).run();
        return json({ received: true, duplicate: false, ignored: 'order_not_refundable' });
      }
      if (rawRefund === null || rawRefund <= 0 || !currency) {
        return json({
          error: 'Refund amount and currency are required.',
          code: 'REFUND_INCOMPLETE_DATA',
        }, 422);
      }
      const orderBillingCurrency = String(order.paid_currency || order.currency || CURRENCY).toUpperCase();
      const priorRefundCurrency = order.refunded_currency ? String(order.refunded_currency).toUpperCase() : '';
      if (currency !== orderBillingCurrency || (priorRefundCurrency && currency !== priorRefundCurrency)) {
        return json({
          error: 'Refund currency does not match order currency.',
          code: 'REFUND_CURRENCY_MISMATCH',
        }, 422);
      }

      const baseAmount = (originalCharged !== null && originalCharged > 0)
        ? originalCharged
        : (order.paid_amount_cents || order.amount_cents);
      const prevRefunded = order.refunded_amount_cents || 0;
      const nextRefundedAmount = Math.min(baseAmount, prevRefunded + rawRefund);
      const isPartial = baseAmount > 0 && nextRefundedAmount < baseAmount;
      const nextStatus = isPartial ? 'partially_refunded' : 'refunded';

      const prevTargetRevoked = order.credits_revoked || (order.credits_granted > 0 && baseAmount > 0
        ? Math.min(order.credits_granted, Math.ceil((order.credits_granted * prevRefunded) / baseAmount))
        : 0);
      const nextTargetRevoked = order.credits_granted > 0
        ? (isPartial
          ? Math.min(order.credits_granted, Math.ceil((order.credits_granted * nextRefundedAmount) / baseAmount))
          : order.credits_granted)
        : 0;
      const creditsToRevoke = Math.max(0, nextTargetRevoked - prevTargetRevoked);

      const stmts = [
        env.DB.prepare(
          `UPDATE orders
           SET status = ?2, refunded_amount_cents = ?3, refunded_currency = COALESCE(refunded_currency, ?7),
               credits_revoked = ?8, refunded_at = ?4
           WHERE id = ?1
             AND mode = ?10
             AND provider = 'waffo'
             AND status IN ('paid', 'partially_refunded')
             AND refunded_amount_cents = ?5
             AND NOT EXISTS (SELECT 1 FROM webhook_events WHERE webhook_id = ?6)
             AND NOT EXISTS (SELECT 1 FROM processed_refunds WHERE refund_id = ?9)`
        ).bind(order.id, nextStatus, nextRefundedAmount, nowIso, prevRefunded, webhookKey, currency, nextTargetRevoked, refundKey, mode),
        env.DB.prepare(
          `INSERT INTO webhook_events (webhook_id, event_type, mode, order_ref, payload, received_at)
           SELECT ?1, ?2, ?3, ?4, ?5, ?6 WHERE changes() > 0`
        ).bind(webhookKey, eventType, mode, orderRef || waffoOrderId, raw, nowIso),
        env.DB.prepare(
          `INSERT INTO processed_refunds (refund_id, order_id, payment_id, amount_cents, currency, is_partial, created_at)
           SELECT ?1, ?2, ?3, ?4, ?5, ?6, ?7 WHERE changes() > 0`
        ).bind(refundKey, order.id, paymentId, rawRefund, currency, isPartial ? 1 : 0, nowIso),
      ];
      if (order.credit_code_id && (!isPartial || creditsToRevoke > 0)) {
        stmts.push(
          isPartial
            ? env.DB.prepare(
              `INSERT INTO credit_ledger (id, credit_code_id, mode, delta, balance_after, reason, ref_id, created_at)
               SELECT ?1, c.id, c.mode,
                      -(CASE WHEN c.credits_balance > ?2 THEN ?2 ELSE c.credits_balance END),
                      CASE WHEN c.credits_balance > ?2 THEN c.credits_balance - ?2 ELSE 0 END,
                      'payment_refund_revoke', ?3, ?4
               FROM credit_codes c
               WHERE c.id = ?5 AND c.mode = ?6 AND changes() > 0
                 AND NOT EXISTS (
                   SELECT 1 FROM credit_ledger
                   WHERE credit_code_id = c.id AND reason = 'payment_refund_revoke' AND ref_id = ?3
                 )`
            ).bind(`pa_led_${randomHex(12)}`, creditsToRevoke, refundKey, nowIso, order.credit_code_id, mode)
            : env.DB.prepare(
              `INSERT INTO credit_ledger (id, credit_code_id, mode, delta, balance_after, reason, ref_id, created_at)
               SELECT ?1, c.id, c.mode, -c.credits_balance, 0, 'payment_refund_revoke', ?2, ?3
               FROM credit_codes c
               WHERE c.id = ?4 AND c.mode = ?5 AND changes() > 0
                 AND NOT EXISTS (
                   SELECT 1 FROM credit_ledger
                   WHERE credit_code_id = c.id AND reason = 'payment_refund_revoke' AND ref_id = ?2
                 )
                 AND (
                   c.credits_balance > 0
                   OR NOT EXISTS (
                     SELECT 1 FROM credit_ledger
                     WHERE credit_code_id = c.id AND reason = 'payment_refund_revoke'
                   )
                 )`
            ).bind(`pa_led_${randomHex(12)}`, refundKey, nowIso, order.credit_code_id, mode),
          isPartial
            ? env.DB.prepare(
              `UPDATE credit_codes
               SET credits_debt = credits_debt + CASE WHEN ?1 > credits_balance THEN ?1 - credits_balance ELSE 0 END,
                   credits_balance = CASE WHEN credits_balance > ?1 THEN credits_balance - ?1 ELSE 0 END,
                   updated_at = ?2
               WHERE id = ?3 AND mode = ?4 AND changes() > 0`
            ).bind(creditsToRevoke, nowIso, order.credit_code_id, mode)
            : env.DB.prepare(
              `UPDATE credit_codes
               SET credits_balance = 0,
                   credits_debt = 0,
                   updated_at = ?1
               WHERE id = ?2 AND mode = ?3 AND changes() > 0`
            ).bind(nowIso, order.credit_code_id, mode)
        );
      }

      const batchRes = await env.DB.batch(stmts);
      const updated = batchRes && batchRes[0] && batchRes[0].meta && batchRes[0].meta.changes > 0;
      if (updated) {
        await alert({
          eventType: 'refund_succeeded',
          sourceEventId: eventId,
          orderId: order.id,
          amountCents: rawRefund,
          currency,
          source: order.source || null,
          details: { partial: isPartial, creditsRevoked: creditsToRevoke },
        });
        return json({ received: true, duplicate: false, refunded: true, partial: isPartial, creditsRevoked: creditsToRevoke });
      }

      const racedReceipt = await env.DB.prepare(
        'SELECT 1 FROM webhook_events WHERE webhook_id = ?1'
      ).bind(webhookKey).first();
      const racedRefund = await env.DB.prepare(
        'SELECT 1 FROM processed_refunds WHERE refund_id = ?1'
      ).bind(refundKey).first();
      if (racedReceipt || racedRefund) {
        return json({ received: true, duplicate: true, refunded: true });
      }
    }

    return json({ error: 'Concurrent refund conflict; please retry.' }, 409);
  }

  if (eventType === 'payment.failed' || eventType === 'order.failed' || eventType === 'subscription.payment_failed') {
    if (duplicate) return json({ received: true, duplicate: true, notified: false });
    await runNotificationTask(deps.ctx, async () => {
      const order = await findOrder();
      const failedCents = displayAmountToCents(data.amount ?? data.chargedAmount ?? data.orderAmount) ?? (order ? order.amount_cents : null);
      await notifyOrderEvent(env, {
        site: 'photoanim',
        siteLabel: 'PhotoAnim',
        eventType: 'payment_failed',
        mode,
        provider: 'waffo',
        sourceEventId: eventId,
        orderId: (order && order.id) || orderRef || waffoOrderId || null,
        amountCents: failedCents,
        currency: currency || (order && order.currency) || CURRENCY,
        source: (order && order.source) || null,
        details: { provider: 'waffo', rawEvent: eventType },
      }, alertDeps);
    });
    return json({ received: true, duplicate: false, notified: true });
  }

  return json({ received: true, duplicate, ignored: 'unhandled_event_type' });
}

export async function handleDodoWebhook(request, env, deps = {}) {
  if (!isDodoTestMode(env)) {
    return json({ error: 'Payments are locked to Test Mode only.' }, 503);
  }
  if (!env.DB || !env.DODO_PAYMENTS_WEBHOOK_KEY) {
    return json({ error: 'Webhook is not configured.' }, 503);
  }

  const raw = await request.text();
  const nowMs = deps.now ? deps.now() : Date.now();
  const nowIso = new Date(nowMs).toISOString();
  const verify = await verifyDodoWebhook(raw, request.headers, env.DODO_PAYMENTS_WEBHOOK_KEY, nowMs);
  if (!verify.ok) {
    return json({ error: 'Invalid webhook signature.', reason: verify.reason }, 401);
  }

  let event;
  try { event = JSON.parse(raw); } catch { return json({ error: 'Invalid JSON.' }, 400); }

  const eventType = String((event && event.type) || '');
  const data = (event && event.data) || {};
  const metadata = (data && data.metadata) || {};
  const mode = dodoMode(env);
  const orderRef = typeof metadata.order_id === 'string' ? metadata.order_id : null;

  // Idempotency log via Standard Webhooks `webhook-id`.
  // Refund webhooks record their receipt atomically inside the refund batch so a
  // failed write never causes retries to be skipped.
  let duplicate = false;
  if (eventType !== 'refund.succeeded') {
    const ins = await env.DB.prepare(
      `INSERT OR IGNORE INTO webhook_events (webhook_id, event_type, mode, order_ref, payload, received_at)
       VALUES (?1, ?2, ?3, ?4, ?5, ?6)`
    ).bind(verify.webhookId, eventType, mode, orderRef, raw, nowIso).run();
    duplicate = !ins.meta || ins.meta.changes === 0;
  }

  const dodoAlertDeps = { fetch: deps.fetch, notifier: deps.notifier, nowIso, ctx: deps.ctx, timeoutMs: deps.timeoutMs };
  const alertDodo = (fields) => scheduleOrderNotification(env, {
    site: 'photoanim',
    siteLabel: 'PhotoAnim',
    mode,
    provider: 'dodo',
    ...fields,
    details: { provider: 'dodo', ...(fields && fields.details || {}) },
  }, dodoAlertDeps);

  if (eventType === 'payment.succeeded') {
    // Subscription initial charges & renewals are fulfilled by subscription.* events,
    // but record dodo_payment_id in subscription_payments + orders so payment_id-only
    // refund.succeeded webhooks reliably correlate both initial and renewal charges.
    if (data.subscription_id) {
      const subId = String(data.subscription_id).trim();
      const payId = data.payment_id ? String(data.payment_id).trim() : null;
      const payAmount = typeof data.total_amount === 'number' ? data.total_amount : null;
      const payCurr = String(data.currency || CURRENCY).toUpperCase();
      const paySettleAmt = typeof data.settlement_amount === 'number' ? data.settlement_amount : null;
      const paySettleCurr = data.settlement_currency ? String(data.settlement_currency).toUpperCase() : null;
      let paymentInserted = false;
      if (payId) {
        const subPayStmts = [
          env.DB.prepare(
            `INSERT INTO subscription_payments (
               dodo_payment_id, dodo_subscription_id, order_id, amount_cents, currency,
               settlement_amount_cents, settlement_currency, status, created_at
             ) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, 'paid', ?8)
             ON CONFLICT(dodo_payment_id) DO NOTHING`
          ).bind(payId, subId, orderRef || null, payAmount, payCurr, paySettleAmt, paySettleCurr, nowIso),
        ];
        if (orderRef) {
          subPayStmts.push(
            env.DB.prepare(
              `UPDATE orders
               SET dodo_payment_id = COALESCE(dodo_payment_id, ?2),
                   dodo_subscription_id = COALESCE(dodo_subscription_id, ?3),
                   paid_amount_cents = COALESCE(paid_amount_cents, ?5),
                   paid_currency = COALESCE(paid_currency, ?6),
                   settlement_amount_cents = COALESCE(settlement_amount_cents, ?7),
                   settlement_currency = COALESCE(settlement_currency, ?8)
               WHERE id = ?1 AND mode = ?4`
            ).bind(orderRef, payId, subId, mode, payAmount, payCurr, paySettleAmt, paySettleCurr)
          );
        } else if (data.checkout_session_id) {
          subPayStmts.push(
            env.DB.prepare(
              `UPDATE orders
               SET dodo_payment_id = COALESCE(dodo_payment_id, ?2),
                   dodo_subscription_id = COALESCE(dodo_subscription_id, ?3),
                   paid_amount_cents = COALESCE(paid_amount_cents, ?5),
                   paid_currency = COALESCE(paid_currency, ?6),
                   settlement_amount_cents = COALESCE(settlement_amount_cents, ?7),
                   settlement_currency = COALESCE(settlement_currency, ?8)
               WHERE dodo_session_id = ?1 AND mode = ?4`
            ).bind(String(data.checkout_session_id), payId, subId, mode, payAmount, payCurr, paySettleAmt, paySettleCurr)
          );
        }
        const subPayRes = await env.DB.batch(subPayStmts);
        paymentInserted = Boolean(subPayRes && subPayRes[0] && subPayRes[0].meta && subPayRes[0].meta.changes > 0);
      }
      // A subscription payment names the service period it pays for. Any such payment confirms
      // access through that period's end. Only a renewal charge also starts a new usage period,
      // at the start of the service period it pays for, so a subscriber is not held at the old
      // count until subscription.renewed arrives; a first charge or a (prorated) plan change
      // keeps the current count. Only for a subscription that is already known and active.
      const paidPeriod = (Array.isArray(data.service_periods) ? data.service_periods : [])
        .filter(sp => sp && String(sp.subscription_id || '').trim() === subId)
        .map(sp => ({ start: canonicalIso(sp.starts_at), end: canonicalIso(sp.ends_at) }))
        .filter(sp => sp.end)
        .sort((a, b) => (a.end < b.end ? -1 : a.end > b.end ? 1 : 0))
        .pop() || null;
      if (paidPeriod) {
        const renewalStart = String(data.charge_type || '') === 'renewal' ? paidPeriod.start : null;
        await env.DB.batch([
          env.DB.prepare(
            `UPDATE credit_codes
             SET ${proPeriodSetSql({ end: '?3', start: renewalStart ? '?5' : null })},
                 updated_at = ?4
             WHERE id = (
                 SELECT credit_code_id FROM subscriptions
                 WHERE dodo_subscription_id = ?1 AND mode = ?2 AND status = 'active'
               )
               AND subscription_status = 'active'`
          ).bind(...[subId, mode, paidPeriod.end, nowIso], ...(renewalStart ? [renewalStart] : [])),
          env.DB.prepare(syncNextBillingDateSql()).bind(subId, mode),
        ]);
      }
      if (paymentInserted && !duplicate) {
        await alertDodo({
          eventType: 'payment_succeeded',
          sourceEventId: payId,
          orderId: orderRef || null,
          amountCents: payAmount,
          currency: payCurr,
          details: { event: 'payment.succeeded', subscriptionId: subId, chargeType: data.charge_type || null },
        });
      }
      return json({ received: true, duplicate, handled: 'deferred_to_subscription_event' });
    }

    let order = null;
    if (orderRef) {
      order = await env.DB.prepare('SELECT * FROM orders WHERE id = ?1 AND mode = ?2')
        .bind(orderRef, mode).first();
    }
    if (!order && data.checkout_session_id) {
      order = await env.DB.prepare('SELECT * FROM orders WHERE dodo_session_id = ?1 AND mode = ?2')
        .bind(String(data.checkout_session_id), mode).first();
    }
    if (!order) return json({ received: true, duplicate, ignored: 'unknown_order' });
    if (order.status === 'paid' || order.status === 'refunded') {
      return json({ received: true, duplicate });
    }

    const plan = getPlan(order.plan);
    if (!plan || plan.type !== 'one_time') {
      return json({ received: true, duplicate, ignored: 'non_one_time_order' });
    }

    const paidCurrency = String(data.currency || '').toUpperCase();
    const settlementCurrency = String(data.settlement_currency || '').toUpperCase();
    const paidAmount = typeof data.total_amount === 'number' ? data.total_amount : null;
    const settlementAmount = typeof data.settlement_amount === 'number' ? data.settlement_amount : null;
    const cartMatches = !Array.isArray(data.product_cart) || data.product_cart.length === 0 ||
      data.product_cart.some(item => item && item.product_id === order.product_id);
    // Dodo is MoR and supports Adaptive Currency: verify either USD total_amount or USD settlement_amount.
    const usdTotalOk = paidCurrency === order.currency && paidAmount !== null && paidAmount >= order.amount_cents;
    const usdSettlementOk = settlementCurrency === order.currency &&
      settlementAmount !== null && settlementAmount >= order.amount_cents;
    const amountOk = cartMatches && (usdTotalOk || usdSettlementOk);
    // Record the billing-currency amount and currency so refunds (reported in billing currency)
    // always divide against a same-currency denominator.
    const recordedAmount = paidAmount !== null ? paidAmount : settlementAmount;
    const recordedCurrency = paidCurrency || (usdSettlementOk ? settlementCurrency : order.currency);
    const amountCheck = recordedAmount === null ? 'unknown' : amountOk ? 'ok' : 'mismatch';
    const buyerEmail = String((data.customer && data.customer.email) || order.email).trim().toLowerCase();

    if (!amountOk) {
      await env.DB.prepare(
        `UPDATE orders
         SET dodo_payment_id = ?2, buyer_email = ?3, paid_amount_cents = ?4, paid_currency = ?5, amount_check = ?6
         WHERE id = ?1`
      ).bind(order.id, data.payment_id || null, buyerEmail, recordedAmount, recordedCurrency, amountCheck).run();
      console.error(`order ${order.id}: amount/product check ${amountCheck}, not fulfilled`);
      return json({ received: true, duplicate, fulfilled: false });
    }

    const cc = await createCreditCode(env, buyerEmail, mode, nowIso);
    // Atomically mark order paid and grant credits in a single D1 batch transaction
    // so a failure cannot leave the order paid without crediting the balance.
    const batchRes = await env.DB.batch([
      env.DB.prepare(
        `UPDATE orders
         SET status = 'paid', dodo_payment_id = ?2, buyer_email = ?3, paid_amount_cents = ?4,
             paid_currency = ?5, settlement_amount_cents = ?6, settlement_currency = ?7,
             amount_check = 'ok', credit_code_id = ?8, credits_granted = ?9, paid_at = ?10
         WHERE id = ?1 AND status = 'pending'`
      ).bind(
        order.id, data.payment_id || null, buyerEmail, recordedAmount, recordedCurrency,
        settlementAmount, settlementCurrency || null, cc.id, plan.credits, nowIso
      ),
      env.DB.prepare(
        `UPDATE credit_codes
         SET credits_balance = credits_balance + ?1,
             credits_total_granted = credits_total_granted + ?1,
             updated_at = ?2
         WHERE id = ?3 AND EXISTS (
           SELECT 1 FROM orders WHERE id = ?4 AND status = 'paid' AND credit_code_id = ?3
         )`
      ).bind(plan.credits, nowIso, cc.id, order.id),
      env.DB.prepare(
        `INSERT INTO credit_ledger (id, credit_code_id, mode, delta, balance_after, reason, ref_id, created_at)
         SELECT ?1, c.id, c.mode, ?2, c.credits_balance, 'purchase', ?3, ?4
         FROM credit_codes c
         WHERE c.id = ?5 AND EXISTS (
           SELECT 1 FROM orders WHERE id = ?3 AND status = 'paid' AND credit_code_id = ?5
         )`
      ).bind(`pa_led_${randomHex(12)}`, plan.credits, order.id, nowIso, cc.id),
    ]);
    const claimed = batchRes && batchRes[0] && batchRes[0].meta && batchRes[0].meta.changes > 0;
    if (claimed) {
      await alertDodo({
        eventType: 'payment_succeeded',
        sourceEventId: String(data.payment_id || verify.webhookId),
        orderId: order.id,
        amountCents: recordedAmount,
        currency: recordedCurrency,
        source: order.source || null,
        details: { plan: order.plan, event: 'payment.succeeded' },
      });
    }
    return json({ received: true, duplicate, fulfilled: claimed });
  }

  if (eventType === 'subscription.active' || eventType === 'subscription.renewed') {
    const subId = String(data.subscription_id || '').trim();
    if (!subId) return json({ received: true, duplicate, ignored: 'missing_subscription_id' });

    let order = null;
    if (orderRef) {
      order = await env.DB.prepare('SELECT * FROM orders WHERE id = ?1 AND mode = ?2')
        .bind(orderRef, mode).first();
    }
    const buyerEmail = String(
      (data.customer && data.customer.email) || (order && order.email) || ''
    ).trim().toLowerCase();
    if (!buyerEmail) return json({ received: true, duplicate, ignored: 'missing_email' });

    const productId = String(data.product_id || (order && order.product_id) || '').trim();
    const matchedPlan = planForProductId(env, productId) || (order ? getPlan(order.plan) : null);
    if (!matchedPlan || matchedPlan.id !== 'pro_monthly') {
      return json({ received: true, duplicate, ignored: 'unknown_subscription_product' });
    }

    const paidCurrency = String(data.currency || CURRENCY).toUpperCase();
    const recurringAmount = typeof data.recurring_pre_tax_amount === 'number'
      ? data.recurring_pre_tax_amount
      : null;
    // If billed in USD, require at least $9.99; if localized via Adaptive Currency,
    // accept positive recurring amount since product_id is already verified against DODO_PRODUCT_ID_PRO_MONTHLY.
    const subAmountOk = paidCurrency === CURRENCY
      ? (recurringAmount === null || recurringAmount >= PLANS.pro_monthly.amountCents)
      : (recurringAmount === null || recurringAmount > 0);
    if (!subAmountOk) {
      console.error(`subscription ${subId}: amount mismatch`);
      return json({ received: true, duplicate, fulfilled: false });
    }

    const eventTsMs = event.timestamp ? Date.parse(String(event.timestamp)) : NaN;
    const eventTsIso = Number.isFinite(eventTsMs) ? new Date(eventTsMs).toISOString() : nowIso;
    const nextBilling = data.next_billing_date ? String(data.next_billing_date) : null;
    const existingSub = await env.DB.prepare(
      'SELECT credit_code_id, status, last_event_at FROM subscriptions WHERE dodo_subscription_id = ?1 AND mode = ?2'
    ).bind(subId, mode).first();
    const isStale = Boolean(
      existingSub && existingSub.last_event_at && Date.parse(existingSub.last_event_at) >= Date.parse(eventTsIso)
    );
    if (existingSub && existingSub.status === 'refunded') {
      return json({ received: true, duplicate, ignored: 'subscription_refunded_terminal' });
    }
    if (isStale && existingSub.credit_code_id) {
      return json({ received: true, duplicate, ignored: 'stale_subscription_event' });
    }
    let cc = null;
    let createdFreshCode = false;
    if (existingSub && existingSub.credit_code_id) {
      cc = await env.DB.prepare('SELECT * FROM credit_codes WHERE id = ?1')
        .bind(existingSub.credit_code_id).first();
    }
    if (!cc) {
      cc = await createCreditCode(env, buyerEmail, mode, nowIso);
      createdFreshCode = true;
    }
    // Canonical ISO time of the period end this event reports, or null when it reports none.
    const periodEnd = canonicalIso(nextBilling);
    // subscription.renewed fires when a renewal charge is taken: with a period end it starts a
    // new usage period at the start of the billing period it reports (previous_billing_date,
    // "the start of current billing period" in Dodo's subscription object). Without a usable
    // start there is no confirmed moment to attribute usage from: the event then only confirms
    // access, and the usage period waits for a signal that carries the start (the renewal
    // payment). The time of the event is not used, since it would drop conversions already
    // made in the new period.
    const renewalStart = eventType === 'subscription.renewed' && periodEnd !== null
      ? canonicalIso(data.previous_billing_date)
      : null;

    // If a termination event (e.g. subscription.cancelled) arrived before subscription.active
    // and created a tombstone with credit_code_id IS NULL, preserve its newer status and
    // last_event_at while still binding a credit code + next_billing_date so the paid order
    // settles and any cancelled grace period remains accessible.
    if (isStale && !existingSub.credit_code_id) {
      const tombStmts = [
        env.DB.prepare(
          `UPDATE subscriptions
           SET credit_code_id = ?2,
               email = CASE WHEN email = '' THEN ?3 ELSE email END,
               product_id = CASE WHEN product_id = '' THEN ?4 ELSE product_id END,
               amount_cents = CASE WHEN amount_cents = 0 THEN ?5 ELSE amount_cents END,
               currency = ?6,
               next_billing_date = COALESCE(next_billing_date, ?7),
               updated_at = ?8
           WHERE dodo_subscription_id = ?1 AND mode = ?9 AND credit_code_id IS NULL AND status != 'refunded'`
        ).bind(
          subId, cc.id, buyerEmail, productId,
          recurringAmount ?? PLANS.pro_monthly.amountCents, paidCurrency, nextBilling, nowIso, mode
        ),
        env.DB.prepare(
          `UPDATE credit_codes
           SET subscription_id = ?1,
               subscription_status = (SELECT status FROM subscriptions WHERE dodo_subscription_id = ?1 AND mode = ?4),
               ${proPeriodSetSql({ end: '?2' })},
               updated_at = ?3
           WHERE id = (SELECT credit_code_id FROM subscriptions WHERE dodo_subscription_id = ?1 AND mode = ?4)
             AND changes() > 0`
        ).bind(subId, periodEnd, nowIso, mode),
        env.DB.prepare(syncNextBillingDateSql()).bind(subId, mode),
      ];
      if (order && order.status === 'pending') {
        tombStmts.push(
          env.DB.prepare(
            `UPDATE orders
             SET status = 'paid', dodo_subscription_id = ?2, buyer_email = ?3,
                 paid_amount_cents = ?4, paid_currency = ?5, amount_check = 'ok',
                 credit_code_id = (SELECT credit_code_id FROM subscriptions WHERE dodo_subscription_id = ?2 AND mode = ?7),
                 paid_at = ?6
             WHERE id = ?1 AND status = 'pending'`
          ).bind(order.id, subId, buyerEmail, recurringAmount ?? order.amount_cents, paidCurrency, nowIso, mode)
        );
      }
      await env.DB.batch(tombStmts);
      if (createdFreshCode) {
        const boundSub = await env.DB.prepare(
          'SELECT credit_code_id FROM subscriptions WHERE dodo_subscription_id = ?1 AND mode = ?2'
        ).bind(subId, mode).first();
        if (!boundSub || boundSub.credit_code_id !== cc.id) {
          await env.DB.prepare(
            'DELETE FROM credit_codes WHERE id = ?1 AND subscription_id IS NULL AND credits_total_granted = 0'
          ).bind(cc.id).run();
        }
      }
      return json({ received: true, duplicate, ignored: 'stale_subscription_event', tombstoneHydrated: true });
    }

    // Atomically upsert subscription guarded by last_event_at in SQL so stale events
    // cannot overwrite newer states (including pre-arrival termination tombstones),
    // and concurrent first-activation deliveries bind only the single winning credit_code_id.
    const subStmts = [
      env.DB.prepare(
        `INSERT INTO subscriptions (
           dodo_subscription_id, credit_code_id, email, product_id, mode, status,
           amount_cents, currency, next_billing_date, last_event_at, created_at, updated_at
         ) VALUES (?1, ?2, ?3, ?4, ?5, 'active', ?6, ?7, ?8, ?9, ?10, ?10)
         ON CONFLICT(dodo_subscription_id) DO UPDATE SET
           credit_code_id = COALESCE(NULLIF(subscriptions.credit_code_id, ''), excluded.credit_code_id),
           email = CASE WHEN subscriptions.email = '' THEN excluded.email ELSE subscriptions.email END,
           product_id = CASE WHEN subscriptions.product_id = '' THEN excluded.product_id ELSE subscriptions.product_id END,
           status = 'active',
           amount_cents = excluded.amount_cents,
           currency = excluded.currency,
           next_billing_date = COALESCE(excluded.next_billing_date, subscriptions.next_billing_date),
           cancelled_at = NULL,
           last_event_at = excluded.last_event_at,
           updated_at = excluded.updated_at
         WHERE subscriptions.status != 'refunded'
           AND (subscriptions.last_event_at IS NULL OR subscriptions.last_event_at < excluded.last_event_at)`
      ).bind(
        subId, cc.id, buyerEmail, productId, mode,
        recurringAmount ?? PLANS.pro_monthly.amountCents, paidCurrency, nextBilling, eventTsIso, nowIso
      ),
      env.DB.prepare(
        `UPDATE credit_codes
         SET subscription_id = ?1, subscription_status = 'active',
             ${proPeriodSetSql({ end: '?2', start: renewalStart ? '?5' : null })},
             updated_at = ?3
         WHERE id = (SELECT credit_code_id FROM subscriptions WHERE dodo_subscription_id = ?1 AND mode = ?4)
           AND changes() > 0`
      ).bind(...[subId, periodEnd, nowIso, mode], ...(renewalStart ? [renewalStart] : [])),
      env.DB.prepare(syncNextBillingDateSql()).bind(subId, mode),
    ];
    if (order && order.status === 'pending') {
      subStmts.push(
        env.DB.prepare(
          `UPDATE orders
           SET status = 'paid', dodo_subscription_id = ?2, buyer_email = ?3,
               paid_amount_cents = ?4, paid_currency = ?5, amount_check = 'ok',
               credit_code_id = (SELECT credit_code_id FROM subscriptions WHERE dodo_subscription_id = ?2 AND mode = ?7),
               paid_at = ?6
           WHERE id = ?1 AND status = 'pending' AND EXISTS (
             SELECT 1 FROM subscriptions WHERE dodo_subscription_id = ?2 AND mode = ?7 AND status = 'active'
           )`
        ).bind(order.id, subId, buyerEmail, recurringAmount ?? order.amount_cents, paidCurrency, nowIso, mode)
      );
    }
    const subBatchRes = await env.DB.batch(subStmts);
    const subApplied = subBatchRes && subBatchRes[0] && subBatchRes[0].meta && subBatchRes[0].meta.changes > 0;

    if (createdFreshCode) {
      const boundSub = await env.DB.prepare(
        'SELECT credit_code_id FROM subscriptions WHERE dodo_subscription_id = ?1 AND mode = ?2'
      ).bind(subId, mode).first();
      if (!boundSub || boundSub.credit_code_id !== cc.id) {
        await env.DB.prepare(
          'DELETE FROM credit_codes WHERE id = ?1 AND subscription_id IS NULL AND credits_total_granted = 0'
        ).bind(cc.id).run();
      }
    }

    if (!subApplied) {
      return json({ received: true, duplicate, ignored: 'stale_subscription_event' });
    }
    return json({ received: true, duplicate, fulfilled: true });
  }

  if (
    eventType === 'subscription.cancelled' ||
    eventType === 'subscription.expired' ||
    eventType === 'subscription.failed' ||
    eventType === 'subscription.on_hold'
  ) {
    const subId = String(data.subscription_id || '').trim();
    if (!subId) return json({ received: true, duplicate, ignored: 'missing_subscription_id' });
    const statusMap = {
      'subscription.cancelled': 'cancelled',
      'subscription.expired': 'expired',
      'subscription.failed': 'failed',
      'subscription.on_hold': 'on_hold',
    };
    const nextStatus = statusMap[eventType];
    const eventTsMs = event.timestamp ? Date.parse(String(event.timestamp)) : NaN;
    const eventTsIso = Number.isFinite(eventTsMs) ? new Date(eventTsMs).toISOString() : nowIso;
    const cancelledAt = eventType === 'subscription.cancelled'
      ? String(data.cancelled_at || nowIso)
      : null;
    const buyerEmail = String((data.customer && data.customer.email) || '').trim().toLowerCase();
    const productId = String(data.product_id || '').trim();

    // Upsert so a termination event arriving before subscription.active is preserved as a
    // tombstone, and guard updates with last_event_at <= excluded.last_event_at in SQL.
    const termRes = await env.DB.batch([
      env.DB.prepare(
        `INSERT INTO subscriptions (
           dodo_subscription_id, credit_code_id, email, product_id, mode, status,
           amount_cents, currency, cancelled_at, last_event_at, created_at, updated_at
         ) VALUES (?1, NULL, ?2, ?3, ?4, ?5, 0, ?6, ?7, ?8, ?9, ?9)
         ON CONFLICT(dodo_subscription_id) DO UPDATE SET
           status = excluded.status,
           cancelled_at = COALESCE(excluded.cancelled_at, subscriptions.cancelled_at),
           last_event_at = excluded.last_event_at,
           updated_at = excluded.updated_at
         WHERE subscriptions.status != 'refunded'
           AND (subscriptions.last_event_at IS NULL OR subscriptions.last_event_at < excluded.last_event_at)`
      ).bind(subId, buyerEmail, productId, mode, nextStatus, CURRENCY, cancelledAt, eventTsIso, nowIso),
      env.DB.prepare(
        `UPDATE credit_codes
         SET subscription_status = ?2, updated_at = ?3
         WHERE subscription_id = ?1 AND mode = ?4 AND changes() > 0`
      ).bind(subId, nextStatus, nowIso, mode),
    ]);
    const applied = termRes && termRes[0] && termRes[0].meta && termRes[0].meta.changes > 0;
    if (!applied) {
      return json({ received: true, duplicate, ignored: 'stale_subscription_event' });
    }

    return json({ received: true, duplicate, status: nextStatus });
  }

  if (eventType === 'refund.succeeded') {
    const paymentId = String(data.payment_id || '').trim();
    const subIdFromRefund = String(data.subscription_id || '').trim();
    const rawRefund = typeof data.amount === 'number' && data.amount > 0 ? data.amount : null;
    const refundCurrency = String(data.currency || '').toUpperCase();
    const explicitRefundId = String(data.refund_id || '').trim();
    // A provider refund_id dedupes retries that mint a new webhook id. When it is missing, the
    // webhook id stays the receipt key so two distinct partials of the same amount can both apply.
    // A later event for an order that is already fully refunded does not revoke again, whatever id it carries.
    const refundId = explicitRefundId || String(verify.webhookId || '').trim();
    const existingReceipt = await env.DB.prepare(
      'SELECT 1 FROM webhook_events WHERE webhook_id = ?1'
    ).bind(verify.webhookId).first();
    const existingRefund = await env.DB.prepare(
      'SELECT 1 FROM processed_refunds WHERE refund_id = ?1'
    ).bind(refundId).first();
    if (existingReceipt || existingRefund) {
      return json({ received: true, duplicate: true, refunded: true });
    }

    const eventTsMs = event.timestamp ? Date.parse(String(event.timestamp)) : NaN;
    const eventTsIso = Number.isFinite(eventTsMs) ? new Date(eventTsMs).toISOString() : nowIso;

    for (let attempt = 0; attempt < 5; attempt++) {
      let order = null;
      let subPayment = null;
      if (paymentId) {
        subPayment = await env.DB.prepare(
          'SELECT * FROM subscription_payments WHERE dodo_payment_id = ?1'
        ).bind(paymentId).first();
        order = await env.DB.prepare('SELECT * FROM orders WHERE dodo_payment_id = ?1 AND mode = ?2')
          .bind(paymentId, mode).first();
      }
      if (!order && subPayment && subPayment.order_id) {
        order = await env.DB.prepare('SELECT * FROM orders WHERE id = ?1 AND mode = ?2')
          .bind(subPayment.order_id, mode).first();
      }
      if (!order && orderRef) {
        order = await env.DB.prepare('SELECT * FROM orders WHERE id = ?1 AND mode = ?2')
          .bind(orderRef, mode).first();
      }
      if (!order && !subPayment && subIdFromRefund) {
        order = await env.DB.prepare(
          'SELECT * FROM orders WHERE dodo_subscription_id = ?1 AND mode = ?2 ORDER BY paid_at DESC LIMIT 1'
        ).bind(subIdFromRefund, mode).first();
      }

      // Subscription refund (initial OR renewal charge matched via subscription_payments,
      // order.dodo_subscription_id, or explicit subscription_id).
      const targetSubId =
        (subPayment && subPayment.dodo_subscription_id) ||
        (order && order.dodo_subscription_id) ||
        subIdFromRefund ||
        null;
      const isSubscriptionRefund = Boolean(
        subPayment || (order && (order.dodo_subscription_id || order.plan === 'pro_monthly'))
      );

      if (isSubscriptionRefund) {
        const subRow = targetSubId
          ? await env.DB.prepare(
              'SELECT * FROM subscriptions WHERE dodo_subscription_id = ?1 AND mode = ?2'
            ).bind(targetSubId, mode).first()
          : null;
        if ((!order || order.status === 'pending') && !subRow && !subPayment) {
          return json({
            error: 'Subscription payment not yet finalized; retry refund webhook.',
            code: 'ORDER_PENDING_PAYMENT',
          }, 409);
        }

        const paymentFullyRefunded = Boolean(
          (subPayment && subPayment.status === 'refunded') ||
          (!subPayment && order && order.status === 'refunded')
        );
        if (paymentFullyRefunded) {
          return json({
            error: 'Subscription payment is already fully refunded or refund exceeds payment total; manual reconciliation required.',
            code: 'REFUND_RECONCILIATION_REQUIRED',
            localTerminated: true,
            dodoCancelled: Boolean(targetSubId),
            reconciliationRequired: true,
            partial: data.is_partial === true,
            alreadyRefundedCents: (subPayment && subPayment.refunded_amount_cents) || (order && order.refunded_amount_cents) || 0,
          }, 409);
        }

        // Step 1: Immediately terminate local subscription access (idempotent on retries)
        // WITHOUT touching any other credit_codes/orders under the same email.
        const targetCodeId = (subRow && subRow.credit_code_id) || (order && order.credit_code_id) || null;
        const targetEmail = (subRow && subRow.email) || (order && (order.buyer_email || order.email)) || '';
        const targetProductId = (subRow && subRow.product_id) || (order && order.product_id) || (env.DODO_PRODUCT_ID_PRO_MONTHLY || '');
        const targetAmount = (subRow && subRow.amount_cents) || (subPayment && subPayment.amount_cents) || (order && (order.paid_amount_cents || order.amount_cents)) || PLANS.pro_monthly.priceCents;
        const targetCurrency = (subRow && subRow.currency) || (subPayment && subPayment.currency) || (order && (order.paid_currency || order.currency)) || CURRENCY;
        const localStmts = [];
        if (targetSubId) {
          localStmts.push(
            env.DB.prepare(
              `INSERT INTO subscriptions
                (dodo_subscription_id, credit_code_id, email, product_id, mode, status, amount_cents, currency, next_billing_date, cancelled_at, last_event_at, created_at, updated_at)
               VALUES (?1, ?2, ?3, ?4, ?5, 'refunded', ?6, ?7, NULL, ?8, ?9, ?8, ?8)
               ON CONFLICT(dodo_subscription_id) DO UPDATE SET
                 status = 'refunded',
                 cancelled_at = COALESCE(subscriptions.cancelled_at, excluded.cancelled_at),
                 last_event_at = CASE WHEN subscriptions.last_event_at IS NULL OR subscriptions.last_event_at < excluded.last_event_at THEN excluded.last_event_at ELSE subscriptions.last_event_at END,
                 updated_at = excluded.updated_at`
            ).bind(targetSubId, targetCodeId, targetEmail, targetProductId, mode, targetAmount, targetCurrency, nowIso, eventTsIso)
          );
        }
        if (targetSubId) {
          localStmts.push(
            env.DB.prepare(
              `UPDATE credit_codes
               SET subscription_status = 'refunded',
                   subscription_expires_at = ?1,
                   updated_at = ?1
               WHERE ((subscription_id = ?2 AND mode = ?3) OR (?4 IS NOT NULL AND id = ?4))
                 AND COALESCE(subscription_status, '') != 'refunded'`
            ).bind(nowIso, targetSubId, mode, targetCodeId)
          );
        } else if (targetCodeId) {
          localStmts.push(
            env.DB.prepare(
              `UPDATE credit_codes
               SET subscription_status = 'refunded',
                   subscription_expires_at = ?1,
                   updated_at = ?1
               WHERE id = ?2 AND COALESCE(subscription_status, '') != 'refunded'`
            ).bind(nowIso, targetCodeId)
          );
        }
        if (localStmts.length > 0) {
          await env.DB.batch(localStmts);
        }

        // Step 2: Stop future renewals at Dodo Test Mode via PATCH /subscriptions/{id}.
        // If Dodo cancel fails (including unconfirmed 409/404), return 502 without recording
        // financial refund totals or idempotency receipts so Dodo retries cleanly.
        if (targetSubId) {
          try {
            await cancelSubscription(env, targetSubId, deps.fetch);
          } catch (cancelErr) {
            console.error('Dodo subscription cancel error:', {
              code: (cancelErr && cancelErr.code) || 'DODO_SUB_CANCEL_ERROR',
              status: (cancelErr && cancelErr.status) || null,
            });
            return json({
              error: 'Local subscription terminated, but Dodo cancellation failed; retry webhook.',
              code: 'DODO_SUB_CANCEL_FAILED',
              localTerminated: true,
              dodoCancelled: false,
            }, 502);
          }
        }

        // Step 3: Financial accounting for subscription refunds.
        // Do NOT guess full refund when a partial/ambiguous refund omits amount or currency;
        // local access is already terminated and Dodo subscription cancelled in Steps 1-2.
        const subExplicitFull = data.is_partial === false;
        if ((!subExplicitFull && rawRefund === null) || (rawRefund !== null && !refundCurrency)) {
          return json({
            error: 'Subscription terminated, but refund amount/currency is incomplete; financial accounting left pending.',
            code: 'REFUND_INCOMPLETE_DATA',
            localTerminated: true,
            dodoCancelled: Boolean(targetSubId),
            accountingPending: true,
            partial: data.is_partial === true,
          }, 422);
        }

        // Atomically accumulate refunded_amount_cents on subscription_payments (and linked order)
        // using optimistic CAS + retry so concurrent refunds never drop updates.
        for (let subAttempt = 0; subAttempt < 5; subAttempt++) {
          const dupWhNow = await env.DB.prepare('SELECT 1 FROM webhook_events WHERE webhook_id = ?1')
            .bind(verify.webhookId).first();
          if (dupWhNow) {
            return json({ received: true, duplicate: true });
          }
          const dupRefNow = await env.DB.prepare('SELECT 1 FROM processed_refunds WHERE refund_id = ?1')
            .bind(refundId).first();
          if (dupRefNow) {
            return json({ received: true, duplicate: true });
          }

          const curSubPay = paymentId
            ? await env.DB.prepare('SELECT * FROM subscription_payments WHERE dodo_payment_id = ?1')
                .bind(paymentId).first()
            : null;
          const curOrder = order
            ? await env.DB.prepare('SELECT * FROM orders WHERE id = ?1 AND mode = ?2')
                .bind(order.id, mode).first()
            : null;

          const payBillingCurrency = String(
            (curSubPay && curSubPay.currency) ||
            (curOrder && (curOrder.paid_currency || curOrder.currency)) || ''
          ).toUpperCase();
          const paySettlementCurrency = String(
            (curSubPay && curSubPay.settlement_currency) ||
            (curOrder && curOrder.settlement_currency) || ''
          ).toUpperCase();
          const payBillingAmount = (curSubPay && curSubPay.amount_cents) ||
            (curOrder && (curOrder.paid_amount_cents || curOrder.amount_cents)) || 0;
          const paySettlementAmount = (curSubPay && curSubPay.settlement_amount_cents) ||
            (curOrder && curOrder.settlement_amount_cents) || 0;
          const priorSubRefundCurrency = String(
            (curSubPay && curSubPay.refunded_currency) ||
            (curOrder && curOrder.refunded_currency) || ''
          ).toUpperCase();

          let subBaseAmount = 0;
          let subReceiptCurrency = refundCurrency || CURRENCY;
          if (curSubPay || curOrder) {
            if (rawRefund !== null) {
              if (priorSubRefundCurrency && refundCurrency !== priorSubRefundCurrency) {
                return json({
                  error: 'Subscription terminated, but refund currency differs from prior refunds on this payment; financial accounting left pending.',
                  code: 'REFUND_CURRENCY_MISMATCH',
                  localTerminated: true,
                  dodoCancelled: Boolean(targetSubId),
                  accountingPending: true,
                  partial: data.is_partial === true,
                }, 422);
              }
              if (payBillingCurrency && refundCurrency === payBillingCurrency) {
                subBaseAmount = payBillingAmount;
                subReceiptCurrency = payBillingCurrency;
              } else if (paySettlementCurrency && refundCurrency === paySettlementCurrency && paySettlementAmount > 0) {
                subBaseAmount = paySettlementAmount;
                subReceiptCurrency = paySettlementCurrency;
              } else {
                return json({
                  error: 'Subscription terminated, but refund currency does not match payment billing or settlement currency; financial accounting left pending.',
                  code: 'REFUND_CURRENCY_MISMATCH',
                  localTerminated: true,
                  dodoCancelled: Boolean(targetSubId),
                  accountingPending: true,
                  partial: data.is_partial === true,
                }, 422);
              }
            } else {
              if (priorSubRefundCurrency && refundCurrency && refundCurrency !== priorSubRefundCurrency) {
                return json({
                  error: 'Subscription terminated, but full refund currency differs from prior refunds on this payment; financial accounting left pending.',
                  code: 'REFUND_CURRENCY_MISMATCH',
                  localTerminated: true,
                  dodoCancelled: Boolean(targetSubId),
                  accountingPending: true,
                  partial: false,
                }, 422);
              }
              const targetCurr = priorSubRefundCurrency || refundCurrency || payBillingCurrency;
              if (paySettlementCurrency && paySettlementCurrency !== payBillingCurrency && targetCurr === paySettlementCurrency && paySettlementAmount > 0) {
                subBaseAmount = paySettlementAmount;
                subReceiptCurrency = paySettlementCurrency;
              } else if (payBillingCurrency && targetCurr === payBillingCurrency) {
                subBaseAmount = payBillingAmount;
                subReceiptCurrency = payBillingCurrency;
              } else {
                return json({
                  error: 'Subscription terminated, but full refund currency does not match payment billing or settlement currency; financial accounting left pending.',
                  code: 'REFUND_CURRENCY_MISMATCH',
                  localTerminated: true,
                  dodoCancelled: Boolean(targetSubId),
                  accountingPending: true,
                  partial: false,
                }, 422);
              }
            }
          }

          const subPrevRefunded = Math.max(
            (curSubPay && curSubPay.refunded_amount_cents) || 0,
            (curOrder && curOrder.refunded_amount_cents) || 0
          );
          const subReceiptIsPartial = subExplicitFull
            ? false
            : (data.is_partial === true
              ? true
              : (subBaseAmount > 0 && rawRefund !== null ? rawRefund < subBaseAmount : false));

          // Guard against out-of-order late partial refunds arriving after a full refund
          // (or refunds that would exceed the payment's base amount): never over-count receipts.
          const alreadyFullyRefunded = Boolean(
            (curSubPay && curSubPay.status === 'refunded') ||
            (!curSubPay && curOrder && curOrder.status === 'refunded') ||
            (subBaseAmount > 0 && subPrevRefunded >= subBaseAmount)
          );
          const wouldExceedBase = rawRefund !== null && subBaseAmount > 0 && (subPrevRefunded + rawRefund > subBaseAmount);
          if (alreadyFullyRefunded || wouldExceedBase) {
            return json({
              error: 'Subscription payment is already fully refunded or refund exceeds payment total; manual reconciliation required.',
              code: 'REFUND_RECONCILIATION_REQUIRED',
              localTerminated: true,
              dodoCancelled: Boolean(targetSubId),
              reconciliationRequired: true,
              partial: subReceiptIsPartial,
              alreadyRefundedCents: subPrevRefunded,
            }, 409);
          }

          const subNextRefunded = subExplicitFull
            ? (subBaseAmount > 0 ? subBaseAmount : (rawRefund !== null ? subPrevRefunded + rawRefund : subPrevRefunded))
            : (subBaseAmount > 0 ? Math.min(subBaseAmount, subPrevRefunded + rawRefund) : subPrevRefunded + rawRefund);
          const subIsPartial = subExplicitFull
            ? false
            : (subBaseAmount > 0 ? subNextRefunded < subBaseAmount : data.is_partial === true);
          const subNextOrderStatus = subIsPartial ? 'partially_refunded' : 'refunded';
          const subReceiptAmount = rawRefund !== null
            ? rawRefund
            : (subBaseAmount > 0 ? Math.max(0, subNextRefunded - subPrevRefunded) : null);

          if (curSubPay) {
            const curSubPayPrev = curSubPay.refunded_amount_cents || 0;
            const accountingStmts = [
              env.DB.prepare(
                `UPDATE subscription_payments
                 SET status = ?2,
                     refunded_amount_cents = ?3,
                     refunded_currency = COALESCE(refunded_currency, ?4),
                     refunded_at = COALESCE(refunded_at, ?5)
                 WHERE dodo_payment_id = ?1
                   AND refunded_amount_cents = ?6
                   AND NOT EXISTS (SELECT 1 FROM webhook_events WHERE webhook_id = ?7)
                   AND NOT EXISTS (SELECT 1 FROM processed_refunds WHERE refund_id = ?8)`
              ).bind(paymentId, subNextOrderStatus, subNextRefunded, subReceiptCurrency, nowIso, curSubPayPrev, verify.webhookId, refundId),
              env.DB.prepare(
                `INSERT INTO webhook_events (webhook_id, event_type, mode, order_ref, payload, received_at)
                 SELECT ?1, ?2, ?3, ?4, ?5, ?6 WHERE changes() > 0`
              ).bind(verify.webhookId, eventType, mode, orderRef, raw, nowIso),
              env.DB.prepare(
                `INSERT INTO processed_refunds (refund_id, order_id, payment_id, amount_cents, currency, is_partial, created_at)
                 SELECT ?1, ?2, ?3, ?4, ?5, ?6, ?7 WHERE changes() > 0`
              ).bind(
                refundId,
                (curOrder && curOrder.id) || curSubPay.order_id || null,
                paymentId || null,
                subReceiptAmount,
                subReceiptCurrency,
                subReceiptIsPartial ? 1 : 0,
                nowIso
              ),
            ];
            if (curOrder && (curOrder.status === 'pending' || curOrder.status === 'paid' || curOrder.status === 'partially_refunded')) {
              accountingStmts.push(
                env.DB.prepare(
                  `UPDATE orders
                   SET status = ?2,
                       refunded_amount_cents = ?3,
                       refunded_currency = COALESCE(refunded_currency, ?4),
                       refunded_at = COALESCE(refunded_at, ?5)
                   WHERE id = ?1 AND status IN ('pending', 'paid', 'partially_refunded')
                     AND changes() > 0`
                ).bind(curOrder.id, subNextOrderStatus, subNextRefunded, subReceiptCurrency, nowIso)
              );
            }
            const batchRes = await env.DB.batch(accountingStmts);
            if ((batchRes[0] && batchRes[0].meta && batchRes[0].meta.changes) > 0) {
              await alertDodo({
                eventType: 'refund_succeeded',
                sourceEventId: refundId,
                orderId: (curOrder && curOrder.id) || curSubPay.order_id || orderRef || null,
                amountCents: subReceiptAmount,
                currency: subReceiptCurrency,
                source: curOrder ? curOrder.source || null : null,
                details: { partial: subReceiptIsPartial, subscription: true },
              });
              return json({
                received: true,
                duplicate: false,
                refunded: true,
                partial: subReceiptIsPartial,
                subscriptionTerminated: true,
                dodoCancelled: Boolean(targetSubId),
              });
            }
            continue;
          }

          if (curOrder && (curOrder.status === 'pending' || curOrder.status === 'paid' || curOrder.status === 'partially_refunded')) {
            const curOrderPrev = curOrder.refunded_amount_cents || 0;
            const batchRes = await env.DB.batch([
              env.DB.prepare(
                `UPDATE orders
                 SET status = ?2,
                     refunded_amount_cents = ?3,
                     refunded_currency = COALESCE(refunded_currency, ?4),
                     refunded_at = COALESCE(refunded_at, ?5)
                 WHERE id = ?1 AND status IN ('pending', 'paid', 'partially_refunded')
                   AND refunded_amount_cents = ?6
                   AND NOT EXISTS (SELECT 1 FROM webhook_events WHERE webhook_id = ?7)
                   AND NOT EXISTS (SELECT 1 FROM processed_refunds WHERE refund_id = ?8)`
              ).bind(curOrder.id, subNextOrderStatus, subNextRefunded, subReceiptCurrency, nowIso, curOrderPrev, verify.webhookId, refundId),
              env.DB.prepare(
                `INSERT INTO webhook_events (webhook_id, event_type, mode, order_ref, payload, received_at)
                 SELECT ?1, ?2, ?3, ?4, ?5, ?6 WHERE changes() > 0`
              ).bind(verify.webhookId, eventType, mode, orderRef, raw, nowIso),
              env.DB.prepare(
                `INSERT INTO processed_refunds (refund_id, order_id, payment_id, amount_cents, currency, is_partial, created_at)
                 SELECT ?1, ?2, ?3, ?4, ?5, ?6, ?7 WHERE changes() > 0`
              ).bind(
                refundId,
                curOrder.id,
                paymentId || null,
                subReceiptAmount,
                subReceiptCurrency,
                subReceiptIsPartial ? 1 : 0,
                nowIso
              ),
            ]);
            if ((batchRes[0] && batchRes[0].meta && batchRes[0].meta.changes) > 0) {
              await alertDodo({
                eventType: 'refund_succeeded',
                sourceEventId: refundId,
                orderId: curOrder.id,
                amountCents: subReceiptAmount,
                currency: subReceiptCurrency,
                source: curOrder.source || null,
                details: { partial: subReceiptIsPartial, subscription: true },
              });
              return json({
                received: true,
                duplicate: false,
                refunded: true,
                partial: subReceiptIsPartial,
                subscriptionTerminated: true,
                dodoCancelled: Boolean(targetSubId),
              });
            }
            continue;
          }

          // Fallback when neither subscription_payments nor an editable order exists
          const fallbackOrderId = (curOrder && curOrder.id) || null;
          // Payment SQL stays unchanged. A missing refund_id falls back to webhook-id, so a
          // replay under a new webhook-id inserts another processed_refunds row; only then
          // gate the alert on any earlier receipt for this payment/order. With an explicit
          // refund_id, a distinct refund is a distinct event and must alert even when an
          // earlier refund exists for the same order (pre-merge P2: second refund mail
          // was suppressed); the refund_id conflict check below still dedupes replays.
          let priorFallbackReceipt = null;
          if (!explicitRefundId && paymentId) {
            priorFallbackReceipt = await env.DB.prepare(
              'SELECT 1 FROM processed_refunds WHERE payment_id = ?1'
            ).bind(paymentId).first();
          }
          if (!explicitRefundId && !priorFallbackReceipt && fallbackOrderId) {
            priorFallbackReceipt = await env.DB.prepare(
              'SELECT 1 FROM processed_refunds WHERE order_id = ?1'
            ).bind(fallbackOrderId).first();
          }
          const fallbackRes = await env.DB.batch([
            env.DB.prepare(
              `INSERT INTO webhook_events (webhook_id, event_type, mode, order_ref, payload, received_at)
               VALUES (?1, ?2, ?3, ?4, ?5, ?6)
               ON CONFLICT(webhook_id) DO NOTHING`
            ).bind(verify.webhookId, eventType, mode, orderRef, raw, nowIso),
            env.DB.prepare(
              `INSERT INTO processed_refunds (refund_id, order_id, payment_id, amount_cents, currency, is_partial, created_at)
               VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7)
               ON CONFLICT(refund_id) DO NOTHING`
            ).bind(refundId, (curOrder && curOrder.id) || null, paymentId || null, subReceiptAmount, subReceiptCurrency, subReceiptIsPartial ? 1 : 0, nowIso),
          ]);
          const refundInserted = Number(
            (fallbackRes && fallbackRes[1] && fallbackRes[1].meta && fallbackRes[1].meta.changes) || 0
          ) > 0;
          if (refundInserted && !priorFallbackReceipt) {
            await alertDodo({
              eventType: 'refund_succeeded',
              sourceEventId: refundId,
              orderId: fallbackOrderId || orderRef || null,
              amountCents: subReceiptAmount,
              currency: subReceiptCurrency,
              source: curOrder ? curOrder.source || null : null,
              details: { partial: subReceiptIsPartial, subscription: true },
            });
          }
          return json({
            received: true,
            duplicate: false,
            refunded: true,
            partial: subReceiptIsPartial,
            subscriptionTerminated: true,
            dodoCancelled: Boolean(targetSubId),
          });
        }
        return json({ error: 'Concurrent subscription refund conflict; retry webhook.' }, 409);
      }

      // Out-of-order one-time refund arriving before payment.succeeded:
      // return 409 without recording a receipt so Dodo retries once payment settles.
      if (!order || order.status === 'pending') {
        return json({
          error: 'Order payment not yet finalized; retry refund webhook.',
          code: 'ORDER_PENDING_PAYMENT',
        }, 409);
      }
      if (order.status === 'refunded') {
        return json({ received: true, duplicate: true, refunded: true, ignored: 'order_already_refunded' });
      }
      if (order.status !== 'paid' && order.status !== 'partially_refunded') {
        return json({ received: true, duplicate: false, ignored: 'order_not_refundable' });
      }

      // One-time credit pack refund: reject incomplete refund data instead of guessing.
      const explicitFull = data.is_partial === false;
      if (!explicitFull && rawRefund === null) {
        return json({
          error: 'Refund amount is required unless is_partial is explicitly false.',
          code: 'REFUND_INCOMPLETE_DATA',
        }, 422);
      }
      if (rawRefund !== null && !refundCurrency) {
        return json({
          error: 'Refund currency is required when refund amount is provided.',
          code: 'REFUND_INCOMPLETE_DATA',
        }, 422);
      }

      // Enforce same-currency denominator (matching either billing currency or Adaptive Currency
      // settlement currency, and consistent with any prior partial refund on the same order).
      const orderBillingCurrency = String(order.paid_currency || order.currency || CURRENCY).toUpperCase();
      const orderSettlementCurrency = String(order.settlement_currency || '').toUpperCase();
      const priorRefundCurrency = order.refunded_currency ? String(order.refunded_currency).toUpperCase() : '';
      let baseAmount = order.paid_amount_cents || order.amount_cents;
      let activeRefundCurrency = orderBillingCurrency;
      if (explicitFull) {
        const targetFullCurrency = priorRefundCurrency || refundCurrency || orderBillingCurrency;
        if (
          orderSettlementCurrency &&
          orderSettlementCurrency !== orderBillingCurrency &&
          targetFullCurrency === orderSettlementCurrency &&
          order.settlement_amount_cents > 0
        ) {
          baseAmount = order.settlement_amount_cents;
          activeRefundCurrency = orderSettlementCurrency;
        }
      } else if (rawRefund !== null) {
        if (priorRefundCurrency && refundCurrency !== priorRefundCurrency) {
          return json({
            error: 'Refund currency does not match prior partial refund currency on this order.',
            code: 'REFUND_CURRENCY_MISMATCH',
          }, 422);
        }
        if (refundCurrency === orderBillingCurrency) {
          baseAmount = order.paid_amount_cents || order.amount_cents;
          activeRefundCurrency = orderBillingCurrency;
        } else if (
          orderSettlementCurrency &&
          refundCurrency === orderSettlementCurrency &&
          order.settlement_amount_cents > 0
        ) {
          baseAmount = order.settlement_amount_cents;
          activeRefundCurrency = orderSettlementCurrency;
        } else {
          return json({
            error: 'Refund currency does not match order billing or settlement currency.',
            code: 'REFUND_CURRENCY_MISMATCH',
          }, 422);
        }
      }

      const prevRefunded = order.refunded_amount_cents || 0;
      const nextRefundedAmount = explicitFull
        ? baseAmount
        : Math.min(baseAmount, prevRefunded + rawRefund);
      const isPartial = explicitFull
        ? false
        : (baseAmount > 0 && nextRefundedAmount < baseAmount);
      const nextStatus = isPartial ? 'partially_refunded' : 'refunded';

      // Compute credits to revoke from the cumulative refunded total so split
      // partial refunds revoke the exact same total credits as a single refund.
      const prevTargetRevoked = order.credits_revoked || (order.credits_granted > 0 && baseAmount > 0
        ? Math.min(order.credits_granted, Math.ceil((order.credits_granted * prevRefunded) / baseAmount))
        : 0);
      const nextTargetRevoked = order.credits_granted > 0
        ? (isPartial
          ? Math.min(order.credits_granted, Math.ceil((order.credits_granted * nextRefundedAmount) / baseAmount))
          : order.credits_granted)
        : 0;
      const creditsToRevoke = Math.max(0, nextTargetRevoked - prevTargetRevoked);

      // Atomically update the order (with optimistic concurrency check on refunded_amount_cents),
      // record webhook_events and processed_refunds, and deduct/zero credits in one D1 batch.
      const stmts = [
        env.DB.prepare(
          `UPDATE orders
           SET status = ?2, refunded_amount_cents = ?3, refunded_currency = COALESCE(refunded_currency, ?7),
               credits_revoked = ?8, refunded_at = ?4
           WHERE id = ?1
             AND status IN ('paid', 'partially_refunded')
             AND refunded_amount_cents = ?5
             AND NOT EXISTS (SELECT 1 FROM webhook_events WHERE webhook_id = ?6)
             AND NOT EXISTS (SELECT 1 FROM processed_refunds WHERE refund_id = ?9)`
        ).bind(order.id, nextStatus, nextRefundedAmount, nowIso, prevRefunded, verify.webhookId, activeRefundCurrency, nextTargetRevoked, refundId),
        env.DB.prepare(
          `INSERT INTO webhook_events (webhook_id, event_type, mode, order_ref, payload, received_at)
           SELECT ?1, ?2, ?3, ?4, ?5, ?6 WHERE changes() > 0`
        ).bind(verify.webhookId, eventType, mode, orderRef, raw, nowIso),
        env.DB.prepare(
          `INSERT INTO processed_refunds (refund_id, order_id, payment_id, amount_cents, currency, is_partial, created_at)
           SELECT ?1, ?2, ?3, ?4, ?5, ?6, ?7 WHERE changes() > 0`
        ).bind(
          refundId,
          order.id,
          paymentId || null,
          rawRefund ?? Math.max(0, nextRefundedAmount - prevRefunded),
          refundCurrency || activeRefundCurrency,
          isPartial ? 1 : 0,
          nowIso
        ),
      ];
      if (order.credit_code_id && (!isPartial || creditsToRevoke > 0)) {
        stmts.push(
          isPartial
            ? env.DB.prepare(
              `INSERT INTO credit_ledger (id, credit_code_id, mode, delta, balance_after, reason, ref_id, created_at)
               SELECT ?1, c.id, c.mode,
                      -(CASE WHEN c.credits_balance > ?2 THEN ?2 ELSE c.credits_balance END),
                      CASE WHEN c.credits_balance > ?2 THEN c.credits_balance - ?2 ELSE 0 END,
                      'payment_refund_revoke', ?3, ?4
               FROM credit_codes c
               WHERE c.id = ?5 AND changes() > 0
                 AND NOT EXISTS (
                   SELECT 1 FROM credit_ledger
                   WHERE credit_code_id = c.id AND reason = 'payment_refund_revoke' AND ref_id = ?3
                 )`
            ).bind(`pa_led_${randomHex(12)}`, creditsToRevoke, refundId, nowIso, order.credit_code_id)
            : env.DB.prepare(
              `INSERT INTO credit_ledger (id, credit_code_id, mode, delta, balance_after, reason, ref_id, created_at)
               SELECT ?1, c.id, c.mode, -c.credits_balance, 0, 'payment_refund_revoke', ?2, ?3
               FROM credit_codes c
               WHERE c.id = ?4 AND changes() > 0
                 AND NOT EXISTS (
                   SELECT 1 FROM credit_ledger
                   WHERE credit_code_id = c.id AND reason = 'payment_refund_revoke' AND ref_id = ?2
                 )
                 AND (
                   c.credits_balance > 0
                   OR NOT EXISTS (
                     SELECT 1 FROM credit_ledger
                     WHERE credit_code_id = c.id AND reason = 'payment_refund_revoke'
                   )
                 )`
            ).bind(`pa_led_${randomHex(12)}`, refundId, nowIso, order.credit_code_id),
          isPartial
            ? env.DB.prepare(
              `UPDATE credit_codes
               SET credits_debt = credits_debt + CASE WHEN ?1 > credits_balance THEN ?1 - credits_balance ELSE 0 END,
                   credits_balance = CASE WHEN credits_balance > ?1 THEN credits_balance - ?1 ELSE 0 END,
                   updated_at = ?2
               WHERE id = ?3 AND changes() > 0`
            ).bind(creditsToRevoke, nowIso, order.credit_code_id)
            : env.DB.prepare(
              `UPDATE credit_codes
               SET credits_balance = 0,
                   credits_debt = 0,
                   updated_at = ?1
               WHERE id = ?2 AND changes() > 0`
            ).bind(nowIso, order.credit_code_id)
        );
      }

      const batchRes = await env.DB.batch(stmts);
      const updated = batchRes && batchRes[0] && batchRes[0].meta && batchRes[0].meta.changes > 0;
      if (updated) {
        await alertDodo({
          eventType: 'refund_succeeded',
          sourceEventId: refundId,
          orderId: order.id,
          amountCents: rawRefund ?? Math.max(0, nextRefundedAmount - prevRefunded),
          currency: refundCurrency || activeRefundCurrency,
          source: order.source || null,
          details: { partial: isPartial, creditsRevoked: creditsToRevoke },
        });
        return json({ received: true, duplicate: false, refunded: true, partial: isPartial, creditsRevoked: creditsToRevoke });
      }

      const racedReceipt = await env.DB.prepare(
        'SELECT 1 FROM webhook_events WHERE webhook_id = ?1'
      ).bind(verify.webhookId).first();
      const racedRefund = await env.DB.prepare(
        'SELECT 1 FROM processed_refunds WHERE refund_id = ?1'
      ).bind(refundId).first();
      if (racedReceipt || racedRefund) {
        return json({ received: true, duplicate: true, refunded: true });
      }
    }

    return json({ error: 'Concurrent refund conflict; please retry.' }, 409);
  }

  if (eventType === 'payment.failed') {
    if (duplicate) return json({ received: true, duplicate: true, notified: false });
    await runNotificationTask(deps.ctx, async () => {
      let order = null;
      if (orderRef) {
        order = await env.DB.prepare('SELECT * FROM orders WHERE id = ?1 AND mode = ?2').bind(orderRef, mode).first();
      }
      const amountCents = typeof data.total_amount === 'number' ? data.total_amount : (order ? order.amount_cents : null);
      await notifyOrderEvent(env, {
        site: 'photoanim',
        siteLabel: 'PhotoAnim',
        eventType: 'payment_failed',
        mode,
        provider: 'dodo',
        sourceEventId: String(data.payment_id || verify.webhookId),
        orderId: (order && order.id) || orderRef || null,
        amountCents,
        currency: String(data.currency || (order && order.currency) || CURRENCY).toUpperCase(),
        source: (order && order.source) || null,
        details: { provider: 'dodo', rawEvent: eventType },
      }, dodoAlertDeps);
    });
    return json({ received: true, duplicate: false, notified: true });
  }

  return json({ received: true, duplicate, ignored: 'unhandled_event' });
}

export async function handleOrderStatus(request, env) {
  const mode = activePaymentMode(env);
  if (!env.DB || !mode) return json({ error: 'Not configured.' }, 503, request, env);
  const url = new URL(request.url);
  let id = url.searchParams.get('order') || '';
  let token = url.searchParams.get('token') || '';
  if (request.method === 'POST') {
    const body = await request.json().catch(() => ({}));
    id = String(body.order || id || '');
    token = String(body.token || token || '');
  }
  if (!ORDER_RE.test(id) || !TOKEN_RE.test(token)) {
    return json({ paid: false, error: 'Invalid order parameters.' }, 400, request, env);
  }
  const order = await env.DB.prepare(
    'SELECT * FROM orders WHERE id = ?1 AND mode = ?2'
  ).bind(id, mode).first();
  if (!order || order.token_hash !== await sha256Hex(token)) {
    return json({ paid: false }, 404, request, env);
  }
  if ((order.status !== 'paid' && order.status !== 'partially_refunded') || !order.credit_code_id) {
    return json({ paid: false, status: order.status, plan: order.plan }, 200, request, env);
  }
  const cc = await env.DB.prepare(
    'SELECT code, credits_balance, subscription_status, subscription_expires_at FROM credit_codes WHERE id = ?1 AND mode = ?2'
  ).bind(order.credit_code_id, mode).first();

  return json({
    paid: true,
    status: order.status,
    plan: order.plan,
    creditCode: cc ? cc.code : null,
    creditsBalance: cc ? cc.credits_balance : 0,
    subscriptionStatus: cc ? cc.subscription_status : null,
    subscriptionExpiresAt: cc ? cc.subscription_expires_at : null,
  }, 200, request, env);
}

export async function handleCreditsStatus(request, env, deps = {}) {
  if (!env.DB) return json({ error: 'Not configured.' }, 503, request, env);
  const url = new URL(request.url);
  let rawCode = request.headers.get('X-Credit-Code') || url.searchParams.get('code') || '';
  if (!rawCode && request.method === 'POST') {
    const body = await request.json().catch(() => ({}));
    rawCode = String(body.code || '');
  }
  if (!rawCode) {
    return json({ valid: false, error: 'Credit code is required.' }, 400, request, env);
  }
  const nowMs = deps.now ? deps.now() : Date.now();
  const caller = await resolveCaller(request, env, { creditCode: rawCode }, nowMs);
  if (caller.error) {
    return json({ valid: false, error: caller.error }, caller.status, request, env);
  }
  return json({
    valid: true,
    tier: caller.tier,
    isPaid: caller.isPaid,
    remaining: caller.remaining,
    limit: caller.limit ?? null,
    creditsBalance: caller.creditsBalance,
    subscriptionStatus: caller.subscriptionStatus,
    subscriptionExpiresAt: caller.subscriptionExpiresAt,
    features: featuresForTier(caller.tier),
  }, 200, request, env);
}

export async function handleCreditsRecover(request, env) {
  const mode = activePaymentMode(env);
  if (!env.DB || !mode) return json({ error: 'Not configured.' }, 503, request, env);
  let input;
  try { input = await request.json(); } catch { return json({ error: 'Invalid JSON.' }, 400, request, env); }

  const email = String((input && input.email) || '').trim().toLowerCase();
  if (!EMAIL_RE.test(email) || email.length > 254) {
    return json({ recovered: false, error: 'Enter a valid email address.' }, 400, request, env);
  }

  const orderId = String((input && input.orderId) || '').trim();
  const paymentId = String((input && input.paymentId) || '').trim();
  const sessionId = String((input && input.sessionId) || '').trim();
  const token = String((input && input.token) || '').trim();

  if (!orderId && !paymentId && !sessionId && !token) {
    return json({
      recovered: false,
      requiresVerification: true,
      error: 'Provide your order ID, payment ID, or checkout session ID along with your email to recover your credit code.',
    }, 400, request, env);
  }

  let order = null;
  if (orderId) {
    order = await env.DB.prepare(
      `SELECT * FROM orders
       WHERE id = ?1 AND mode = ?2 AND status IN ('paid', 'partially_refunded') AND (email = ?3 OR buyer_email = ?3)`
    ).bind(orderId, mode, email).first();
  } else if (paymentId) {
    order = await env.DB.prepare(
      `SELECT * FROM orders
       WHERE (dodo_payment_id = ?1 OR waffo_payment_id = ?1 OR waffo_order_id = ?1) AND mode = ?2
         AND status IN ('paid', 'partially_refunded') AND (email = ?3 OR buyer_email = ?3)`
    ).bind(paymentId, mode, email).first();
  } else if (sessionId) {
    order = await env.DB.prepare(
      `SELECT * FROM orders
       WHERE (dodo_session_id = ?1 OR waffo_session_id = ?1) AND mode = ?2
         AND status IN ('paid', 'partially_refunded') AND (email = ?3 OR buyer_email = ?3)`
    ).bind(sessionId, mode, email).first();
  } else if (token && TOKEN_RE.test(token)) {
    order = await env.DB.prepare(
      `SELECT * FROM orders
       WHERE token_hash = ?1 AND mode = ?2 AND status IN ('paid', 'partially_refunded') AND (email = ?3 OR buyer_email = ?3)
       ORDER BY paid_at DESC LIMIT 1`
    ).bind(await sha256Hex(token), mode, email).first();
  }

  if (!order || !order.credit_code_id) {
    return json({ recovered: false, error: 'No matching paid order found.' }, 404, request, env);
  }

  const cc = await env.DB.prepare(
    'SELECT code, credits_balance, subscription_status, subscription_expires_at FROM credit_codes WHERE id = ?1 AND mode = ?2'
  ).bind(order.credit_code_id, mode).first();
  if (!cc) {
    return json({ recovered: false, error: 'Credit code record not found.' }, 404, request, env);
  }

  return json({
    recovered: true,
    creditCode: cc.code,
    plan: order.plan,
    creditsBalance: cc.credits_balance,
    subscriptionStatus: cc.subscription_status,
    subscriptionExpiresAt: cc.subscription_expires_at,
  }, 200, request, env);
}

export async function handleHistoryList(request, env, deps = {}) {
  if (!env.DB) return json({ error: 'Not configured.' }, 503, request, env);
  const nowMs = deps.now ? deps.now() : Date.now();
  const caller = await resolveCaller(request, env, {}, nowMs);
  if (caller.error) return json({ error: caller.error }, caller.status, request, env);
  if (!caller.creditCodeRow) {
    return json({
      error: 'Prompt history is a paid feature. Enter your credit code or upgrade.',
      code: 'PAYWALL_HISTORY',
      upgradeRequired: true,
    }, 402, request, env);
  }

  const res = await env.DB.prepare(
    `SELECT id, formats_json, prompts_json, image_count, created_at
     FROM prompt_history
     WHERE credit_code_id = ?1
     ORDER BY created_at DESC
     LIMIT 50`
  ).bind(caller.creditCodeRow.id).all();

  const items = (res.results || []).map(row => ({
    id: row.id,
    formats: JSON.parse(row.formats_json),
    results: JSON.parse(row.prompts_json),
    imageCount: row.image_count,
    createdAt: row.created_at,
  }));

  return json({ items }, 200, request, env);
}

export async function handleHistoryDelete(request, env, historyId, deps = {}) {
  if (!env.DB) return json({ error: 'Not configured.' }, 503, request, env);
  const nowMs = deps.now ? deps.now() : Date.now();
  const caller = await resolveCaller(request, env, {}, nowMs);
  if (caller.error) return json({ error: caller.error }, caller.status, request, env);
  if (!caller.creditCodeRow) {
    return json({ error: 'Prompt history requires a credit code.', code: 'PAYWALL_HISTORY' }, 402, request, env);
  }

  const r = await env.DB.prepare(
    'DELETE FROM prompt_history WHERE id = ?1 AND credit_code_id = ?2'
  ).bind(historyId, caller.creditCodeRow.id).run();

  if (!r.meta || r.meta.changes === 0) {
    return json({ error: 'History item not found.' }, 404, request, env);
  }
  return json({ deleted: true, id: historyId }, 200, request, env);
}

export default {
  async fetch(request, env, ctx) {
    if (request.method === 'OPTIONS') {
      return new Response(null, { status: 204, headers: corsHeaders(request, env) });
    }
    const { pathname } = new URL(request.url);
    try {
      if (pathname === '/api/health') {
        return request.method === 'GET' ? handleHealth(request, env) : json({ error: 'Method not allowed.' }, 405, request, env);
      }
      if (pathname === '/api/event') {
        return request.method === 'POST' ? handleEvent(request, env, { json, ctx }) : json({ error: 'Method not allowed.' }, 405, request, env);
      }
      if (pathname === '/api/quota') {
        return request.method === 'GET' ? handleQuota(request, env) : json({ error: 'Method not allowed.' }, 405, request, env);
      }
      if (pathname === '/api/send-code') {
        return request.method === 'POST' ? handleFreePassSendCode(request, env) : json({ error: 'Method not allowed.' }, 405, request, env);
      }
      if (pathname === '/api/verify-code') {
        return request.method === 'POST' ? handleVerifyCode(request, env) : json({ error: 'Method not allowed.' }, 405, request, env);
      }
      if (pathname === '/api/free-pass') {
        return request.method === 'POST' ? handleFreePass(request, env) : json({ error: 'Method not allowed.' }, 405, request, env);
      }
      if (pathname === '/api/convert') {
        return request.method === 'POST' ? handleConvert(request, env, { ctx }) : json({ error: 'Method not allowed.' }, 405, request, env);
      }
      if (pathname === '/api/checkout') {
        return request.method === 'POST' ? handleCheckout(request, env) : json({ error: 'Method not allowed.' }, 405, request, env);
      }
      if (pathname === '/api/waffo-webhook') {
        return request.method === 'POST' ? handleWaffoWebhook(request, env, { ctx }) : json({ error: 'Method not allowed.' }, 405, request, env);
      }
      if (pathname === '/api/dodo-webhook') {
        return request.method === 'POST' ? handleDodoWebhook(request, env, { ctx }) : json({ error: 'Method not allowed.' }, 405, request, env);
      }
      if (pathname === '/api/order-status' || pathname === '/api/credits/status') {
        // Credentials travel in POST body/headers; legacy GET (credential in URL)
        // stays closed unless LEGACY_STATUS_GET_ENABLED=true (Wave 0B, 2026-12-24).
        const legacyGet = String(env.LEGACY_STATUS_GET_ENABLED || '').toLowerCase() === 'true';
        if (request.method !== 'POST' && !(legacyGet && request.method === 'GET')) {
          return json({ error: 'Method not allowed.' }, 405, request, env);
        }
        return pathname === '/api/order-status' ? handleOrderStatus(request, env) : handleCreditsStatus(request, env);
      }
      if (pathname === '/api/credits/recover') {
        return request.method === 'POST' ? handleCreditsRecover(request, env) : json({ error: 'Method not allowed.' }, 405, request, env);
      }
      if (pathname === '/api/history') {
        return request.method === 'GET' ? handleHistoryList(request, env) : json({ error: 'Method not allowed.' }, 405, request, env);
      }
      const histMatch = pathname.match(/^\/api\/history\/(pa_hist_[a-f0-9]{24})$/);
      if (histMatch) {
        return request.method === 'DELETE'
          ? handleHistoryDelete(request, env, histMatch[1])
          : json({ error: 'Method not allowed.' }, 405, request, env);
      }
      return json({ error: 'Not found.' }, 404, request, env);
    } catch (err) {
      console.error(err && err.stack || err);
      return json({ error: 'Server error.' }, 500, request, env);
    }
  },
  // Hourly cron: removes verification records and replays any pending quota rollback compensations.
  async scheduled(event, env, ctx) {
    if (env.DB) {
      ctx.waitUntil(Promise.all([
        purgeOldVerifications(env),
        processPendingQuotaRollbacks(env),
      ]));
    }
  },
};
