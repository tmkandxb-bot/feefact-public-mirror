-- D1 schema for photoanim-api Worker. Apply with:
--   wrangler d1 execute photoanim --file=schema.sql
--
-- Privacy guarantee: uploaded images are processed strictly in memory and NEVER
-- stored in D1 or any other persistent storage. prompt_history stores only text.

CREATE TABLE IF NOT EXISTS credit_codes (
  id TEXT PRIMARY KEY,
  code TEXT NOT NULL UNIQUE,           -- e.g. PA-XXXX-XXXX-XXXX
  code_hash TEXT NOT NULL UNIQUE,      -- sha256(normalized code)
  email TEXT NOT NULL,                 -- lowercased owner email
  mode TEXT NOT NULL,                  -- 'test' or 'live'
  credits_balance INTEGER NOT NULL DEFAULT 0,
  credits_total_granted INTEGER NOT NULL DEFAULT 0,
  credits_debt INTEGER NOT NULL DEFAULT 0, -- unapplied refund revocations owed from in-flight reservations
  subscription_id TEXT,                -- latest Dodo subscription_id if subscribed
  subscription_status TEXT,            -- 'active' | 'cancelled' | 'expired' | 'failed' | 'on_hold' | 'refunded' | NULL
  subscription_expires_at TEXT,        -- ISO timestamp: access confirmed until (latest period end Dodo confirmed; only moves forward)
  usage_period_start TEXT,             -- start of the Pro usage period the 1,000 are counted in (service period start of the latest confirmed renewal); NULL = first period
  subscription_period_number INTEGER,  -- active Waffo Pro billing period number granted by activated/renewed/recovered; NULL = pre-migration or non-Waffo
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS credit_codes_email_mode ON credit_codes (email, mode);
CREATE UNIQUE INDEX IF NOT EXISTS credit_codes_sub_id_unique ON credit_codes (subscription_id) WHERE subscription_id IS NOT NULL;

CREATE TABLE IF NOT EXISTS orders (
  id TEXT PRIMARY KEY,                 -- our reference (pa_ord_...), passed in Dodo metadata.order_id
  email TEXT NOT NULL,                 -- email entered at checkout (lowercased)
  token_hash TEXT NOT NULL,            -- sha256(browser order token) for /api/order-status polling
  plan TEXT NOT NULL,                  -- 'credits_200' ($4.99) | 'pro_monthly' ($9.99/mo)
  product_id TEXT NOT NULL,            -- Dodo product_id used for checkout
  amount_cents INTEGER NOT NULL,       -- expected pre-tax price in cents (499 or 999)
  currency TEXT NOT NULL,              -- 'USD'
  mode TEXT NOT NULL,                  -- 'test' or 'live'
  status TEXT NOT NULL,                -- 'pending' | 'paid' | 'partially_refunded' | 'refunded'
  dodo_session_id TEXT,
  dodo_payment_id TEXT,
  dodo_subscription_id TEXT,
  buyer_email TEXT,                    -- email reported by Dodo webhook
  paid_amount_cents INTEGER,           -- total_amount reported by Dodo in paid_currency (may include MoR tax)
  paid_currency TEXT,                  -- billing currency reported by Dodo
  settlement_amount_cents INTEGER,     -- settlement_amount reported by Dodo in settlement_currency
  settlement_currency TEXT,            -- settlement currency reported by Dodo (e.g. 'USD')
  amount_check TEXT,                   -- 'ok' | 'mismatch' | 'unknown'
  credit_code_id TEXT,                 -- FK -> credit_codes.id once fulfilled
  credits_granted INTEGER NOT NULL DEFAULT 0,
  credits_revoked INTEGER NOT NULL DEFAULT 0,
  refunded_amount_cents INTEGER NOT NULL DEFAULT 0,
  refunded_currency TEXT,
  created_at TEXT NOT NULL,
  paid_at TEXT,
  refunded_at TEXT,
  provider TEXT NOT NULL DEFAULT 'dodo', -- 'dodo' | 'waffo': which checkout created the order
  waffo_session_id TEXT,               -- Waffo checkout session id (cs_...)
  waffo_order_id TEXT,                 -- Waffo order id (ORD_...), from the webhooks
  waffo_payment_id TEXT                -- Waffo payment id (PAY_...) of the first charge
);
CREATE INDEX IF NOT EXISTS orders_waffo_order ON orders (waffo_order_id);
CREATE INDEX IF NOT EXISTS orders_email_mode ON orders (email, mode);
CREATE INDEX IF NOT EXISTS orders_dodo_session ON orders (dodo_session_id);
CREATE INDEX IF NOT EXISTS orders_dodo_payment ON orders (dodo_payment_id);
CREATE INDEX IF NOT EXISTS orders_dodo_sub ON orders (dodo_subscription_id);

CREATE TABLE IF NOT EXISTS subscriptions (
  dodo_subscription_id TEXT PRIMARY KEY,
  credit_code_id TEXT,                 -- nullable when a termination event arrives before subscription.active
  email TEXT NOT NULL,
  product_id TEXT NOT NULL,
  mode TEXT NOT NULL,                  -- 'test'
  status TEXT NOT NULL,                -- 'active' | 'cancelled' | 'expired' | 'failed' | 'on_hold' | 'refunded'
  amount_cents INTEGER NOT NULL,
  currency TEXT NOT NULL,
  next_billing_date TEXT,
  cancelled_at TEXT,
  last_event_at TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS subscriptions_email_mode ON subscriptions (email, mode);

CREATE TABLE IF NOT EXISTS free_passes (
  token_hash TEXT PRIMARY KEY,         -- sha256(free client token)
  email TEXT NOT NULL,                 -- canonical mailbox (lowercased, +tag dropped, Gmail dots ignored) holding the 5/day free pass
  created_at TEXT NOT NULL,
  verified_at TEXT                     -- when the emailed code was confirmed for this token; NULL rows grant nothing
);
CREATE INDEX IF NOT EXISTS free_passes_email ON free_passes (email);
-- One mailbox holds one free pass: at most one verified token per (canonical) email.
CREATE UNIQUE INDEX IF NOT EXISTS free_passes_one_verified_per_email ON free_passes (email) WHERE verified_at IS NOT NULL;

CREATE TABLE IF NOT EXISTS email_verifications (
  id TEXT PRIMARY KEY,                 -- pa_ver_...
  email TEXT NOT NULL,                 -- canonical mailbox the code was issued for
  code_hash TEXT NOT NULL,             -- sha256(id:email:code); the 6-digit code itself is never stored
  ip_hash TEXT NOT NULL,               -- sha256 of the requesting IP, for the per-IP send cap
  attempts INTEGER NOT NULL DEFAULT 0, -- wrong + right guesses made against this code (max 5)
  created_at TEXT NOT NULL,
  expires_at TEXT NOT NULL,            -- created_at + 10 minutes
  consumed_at TEXT                     -- set once when the code is accepted; a code works once
);
CREATE INDEX IF NOT EXISTS email_verifications_email_created ON email_verifications (email, created_at);
CREATE INDEX IF NOT EXISTS email_verifications_ip_created ON email_verifications (ip_hash, created_at);

CREATE TABLE IF NOT EXISTS quota_usage (
  subject_key TEXT NOT NULL,           -- 'guest:<hash>', 'guest_global', 'free:<email_hash>' or 'free_ip:<ip_hash>'
  bucket TEXT NOT NULL,                -- 'lifetime' for guest, 'YYYY-MM-DD' (UTC) for free daily and guest_global,
  used_count INTEGER NOT NULL DEFAULT 0,
  updated_at TEXT NOT NULL,
  PRIMARY KEY (subject_key, bucket)
);

-- Pro Monthly conversions, one row per successful /api/convert request, kept with their time so
-- usage is attributed to the billing period it happened in. A failed request deletes its row.
-- Holds no image or prompt data.
CREATE TABLE IF NOT EXISTS pro_usage (
  id TEXT PRIMARY KEY,
  credit_code_id TEXT NOT NULL,
  used_at TEXT NOT NULL,               -- ISO time of the request
  count INTEGER NOT NULL               -- images converted by the request
);
CREATE INDEX IF NOT EXISTS pro_usage_code_time ON pro_usage (credit_code_id, used_at);

CREATE TABLE IF NOT EXISTS prompt_history (
  id TEXT PRIMARY KEY,
  credit_code_id TEXT NOT NULL,
  formats_json TEXT NOT NULL,          -- JSON array of formats generated
  prompts_json TEXT NOT NULL,          -- JSON array of generated prompt objects (text only, NO images)
  image_count INTEGER NOT NULL DEFAULT 1,
  created_at TEXT NOT NULL,
  conversion_id TEXT                   -- moderation_checks.conversion_id of the conversion that produced it
);
CREATE INDEX IF NOT EXISTS prompt_history_code_created ON prompt_history (credit_code_id, created_at DESC);

CREATE TABLE IF NOT EXISTS webhook_events (
  webhook_id TEXT PRIMARY KEY,         -- Standard Webhooks `webhook-id` header for idempotency
  event_type TEXT NOT NULL,
  mode TEXT NOT NULL,
  order_ref TEXT,
  payload TEXT NOT NULL,
  received_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS processed_refunds (
  refund_id TEXT PRIMARY KEY,          -- Dodo refund_id (deduplicates across distinct webhook_id deliveries)
  order_id TEXT,
  payment_id TEXT,
  amount_cents INTEGER,
  currency TEXT,
  is_partial INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS subscription_payments (
  dodo_payment_id TEXT PRIMARY KEY,    -- Dodo payment_id for initial + renewal subscription charges
  dodo_subscription_id TEXT NOT NULL,
  order_id TEXT,
  amount_cents INTEGER,
  currency TEXT,
  settlement_amount_cents INTEGER,     -- Dodo Adaptive Currency settlement amount (optional)
  settlement_currency TEXT,            -- Dodo Adaptive Currency settlement currency (optional)
  status TEXT NOT NULL DEFAULT 'paid', -- 'paid' | 'partially_refunded' | 'refunded'
  refunded_amount_cents INTEGER NOT NULL DEFAULT 0,
  refunded_currency TEXT,
  created_at TEXT NOT NULL,
  refunded_at TEXT
);
CREATE INDEX IF NOT EXISTS sub_payments_sub_idx ON subscription_payments (dodo_subscription_id);

-- Waffo Prompt Sift verdicts, one row per scan of generated prompts, kept for audit sampling.
-- Holds the Waffo requestId and verdict only: no prompt text and no image data.
CREATE TABLE IF NOT EXISTS moderation_checks (
  id TEXT PRIMARY KEY,                 -- pa_mod_...
  conversion_id TEXT NOT NULL,         -- pa_conv_...: one /api/convert request
  stage TEXT NOT NULL,                 -- 'output' (generated prompts, scanned before delivery)
  image_index INTEGER NOT NULL,        -- 0-based image position in the request
  action TEXT NOT NULL,                -- 'allow' | 'review' | 'block'
  reason_code TEXT,                    -- Waffo reasonCode
  request_id TEXT,                     -- Waffo requestId
  tier TEXT NOT NULL,                  -- caller tier at the time ('guest' | 'free' | 'credits' | 'pro_monthly')
  credit_code_id TEXT,                 -- paid callers only
  created_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS moderation_checks_conversion ON moderation_checks (conversion_id);
CREATE INDEX IF NOT EXISTS moderation_checks_created ON moderation_checks (created_at);

-- Waffo payment receipts (order.completed and subscription.payment_succeeded).
CREATE TABLE IF NOT EXISTS waffo_payments (
  payment_id TEXT PRIMARY KEY,         -- Waffo PAY_... id
  event_type TEXT NOT NULL,
  waffo_order_id TEXT,                 -- Waffo ORD_... id
  order_id TEXT,                       -- our pa_ord_... id when matched
  period_number INTEGER,               -- subscription billing period the charge paid for
  amount_cents INTEGER,
  currency TEXT,
  created_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS waffo_payments_order ON waffo_payments (waffo_order_id);

-- Indeterminate Pro subscription refunds (missing periodNumber and no confirmed paymentId period mapping)
-- are persisted atomically for manual review instead of guessing or auto-revoking entitlements.
CREATE TABLE IF NOT EXISTS pending_refund_reviews (
  refund_id TEXT PRIMARY KEY,          -- mode-scoped 'waffo:[live:]<eventId>'
  mode TEXT NOT NULL,                  -- 'test' | 'live'
  order_id TEXT,                       -- internal pa_ord_... id when known
  waffo_order_id TEXT,                 -- Waffo ORD_... id when known
  payment_id TEXT,                     -- Waffo PAY_... id when known
  credit_code_id TEXT,                 -- linked credit_codes.id when known
  amount_cents INTEGER NOT NULL,
  currency TEXT NOT NULL,
  event_timestamp TEXT NOT NULL,       -- UTC ISO event timestamp
  reason TEXT NOT NULL,                -- 'refund_period_unknown' | 'subscription_period_unknown'
  payload TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending', -- 'pending' | 'resolved'
  created_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS pending_refund_reviews_mode_status ON pending_refund_reviews (mode, status, created_at);

-- Per-transaction credit ledger for paid credit packs, recording every balance change with a reason.
CREATE TABLE IF NOT EXISTS credit_ledger (
  id TEXT PRIMARY KEY,                 -- pa_led_...
  credit_code_id TEXT NOT NULL,
  mode TEXT NOT NULL,                  -- 'test' | 'live'
  delta INTEGER NOT NULL,              -- positive for grant/refund, negative for deduct/revoke
  balance_after INTEGER,               -- resulting credits_balance after the change (when known)
  reason TEXT NOT NULL,                -- 'purchase' | 'convert_deduct' | 'convert_refund_gemini_error' | 'convert_refund_moderation' | 'convert_refund_moderation_unavailable' | 'convert_refund_client_disconnected' | 'convert_refund_unexpected_error' | 'convert_refund_compensation' | 'payment_refund_revoke'
  ref_id TEXT,                         -- order_id, conversion_id, refund_id, or compensation_id
  created_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS credit_ledger_code_created ON credit_ledger (credit_code_id, created_at DESC);
CREATE INDEX IF NOT EXISTS credit_ledger_ref ON credit_ledger (ref_id);
-- One payment_refund_revoke row per refund identity. Replays cannot insert a second revocation.
CREATE UNIQUE INDEX IF NOT EXISTS credit_ledger_refund_revoke_once
  ON credit_ledger (credit_code_id, ref_id)
  WHERE reason = 'payment_refund_revoke';

-- Durable compensation queue for quota/credit rollbacks that still failed after inline retries.
-- Replayed idempotently by the scheduled cron (processPendingQuotaRollbacks).
CREATE TABLE IF NOT EXISTS pending_quota_rollbacks (
  id TEXT PRIMARY KEY,                 -- pa_rbk_...
  conversion_id TEXT,
  tier TEXT NOT NULL,                  -- 'guest' | 'free' | 'credits' | 'pro_monthly'
  credit_code_id TEXT,
  pro_reservation_id TEXT,
  subject_key TEXT,
  ip_subject_key TEXT,
  bucket TEXT,
  daily_bucket TEXT,                   -- UTC day of a guest global reservation; NULL for other tiers
  count INTEGER NOT NULL,
  reason TEXT NOT NULL,
  attempts INTEGER NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'pending', -- 'pending' | 'resolved' | 'skipped'
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  resolved_at TEXT
);
CREATE INDEX IF NOT EXISTS pending_quota_rollbacks_status ON pending_quota_rollbacks (status, created_at);

-- Durable in-flight conversion tracking for credit packs so cron reconciliation can
-- automatically recover credits even if both inline rollback and compensation enqueue fail.
CREATE TABLE IF NOT EXISTS credit_conversions (
  conversion_id TEXT PRIMARY KEY,
  credit_code_id TEXT NOT NULL,
  count INTEGER NOT NULL,
  status TEXT NOT NULL DEFAULT 'in_flight', -- 'in_flight' | 'completed' | 'refunded' | 'skipped'
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS credit_conversions_status_created ON credit_conversions (status, created_at);

-- Per-conversion idempotency marker for guest/free quota_usage reservations so retries
-- after a lost D1 ack cannot decrement quota_usage twice.
CREATE TABLE IF NOT EXISTS quota_reservations (
  conversion_id TEXT PRIMARY KEY,
  subject_key TEXT NOT NULL,
  ip_subject_key TEXT,
  bucket TEXT NOT NULL,
  daily_bucket TEXT,                   -- UTC day of a guest global reservation; NULL for other tiers
  count INTEGER NOT NULL,
  status TEXT NOT NULL DEFAULT 'reserved', -- 'reserved' | 'rolled_back'
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS quota_reservations_status ON quota_reservations (status, created_at);
-- Standalone funnel_events table for async outside-checkout tracking.
-- Does not alter orders or any payment/webhook table.
CREATE TABLE IF NOT EXISTS funnel_events (
  id TEXT PRIMARY KEY,
  site TEXT NOT NULL,
  event TEXT NOT NULL,
  page_path TEXT NOT NULL,
  referrer TEXT,
  utm_source TEXT,
  utm_medium TEXT,
  utm_campaign TEXT,
  utm_content TEXT,
  utm_term TEXT,
  landing_page TEXT,
  meta_json TEXT,
  created_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS funnel_events_site_event_time ON funnel_events (site, event, created_at);
CREATE INDEX IF NOT EXISTS funnel_events_site_source_time ON funnel_events (site, utm_source, created_at);
-- Persistent order notification audit log (payment succeeded / failed / refunded).
-- dedupe_key = site:mode:provider:event_type:source_event_id (UNIQUE; claimed before any outbound email).
CREATE TABLE IF NOT EXISTS order_notifications (
  id TEXT PRIMARY KEY,
  site TEXT NOT NULL,
  event_type TEXT NOT NULL,
  mode TEXT NOT NULL,
  provider TEXT,
  source_event_id TEXT,
  dedupe_key TEXT NOT NULL,
  order_id TEXT,
  amount_cents INTEGER,
  currency TEXT,
  source_json TEXT,
  channel TEXT NOT NULL,
  recipient TEXT NOT NULL,
  subject TEXT NOT NULL,
  status TEXT NOT NULL,
  error_code TEXT,
  payload_json TEXT,
  created_at TEXT NOT NULL
);
CREATE UNIQUE INDEX IF NOT EXISTS order_notifications_dedupe_key ON order_notifications (dedupe_key);
CREATE INDEX IF NOT EXISTS order_notifications_event_created ON order_notifications (event_type, created_at);
CREATE INDEX IF NOT EXISTS order_notifications_order ON order_notifications (order_id);
