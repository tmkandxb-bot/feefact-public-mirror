-- D1 schema for the MyForm413 export paywall. Apply with:
--   wrangler d1 execute myform413 --file=schema.sql
CREATE TABLE IF NOT EXISTS orders (
  id TEXT PRIMARY KEY,
  applicant_hash TEXT NOT NULL,
  email TEXT NOT NULL,               -- email entered on the site (lowercased)
  token_hash TEXT NOT NULL,          -- sha256 of the browser's export token
  tier TEXT NOT NULL,                -- 'first' ($19) or 'standard' ($29)
  product_id TEXT NOT NULL,
  amount_cents INTEGER NOT NULL,
  currency TEXT NOT NULL,
  mode TEXT NOT NULL CHECK (mode = 'test'),
  status TEXT NOT NULL,              -- 'creating' | 'pending' | 'paid' | 'refunded'
  waffo_session_id TEXT UNIQUE,
  waffo_order_id TEXT UNIQUE,
  created_at_ms INTEGER NOT NULL,
  expires_at_ms INTEGER NOT NULL,
  paid_at TEXT
);
CREATE INDEX IF NOT EXISTS orders_email ON orders (email, status);

CREATE TABLE IF NOT EXISTS webhook_events (
  event_id TEXT NOT NULL PRIMARY KEY, -- only order.completed is recorded
  mode TEXT NOT NULL CHECK (mode = 'test'),
  waffo_order_id TEXT NOT NULL UNIQUE,
  buyer_email_hash TEXT,
  currency TEXT,
  amount_cents INTEGER,
  payment_status TEXT NOT NULL,
  event_at TEXT,
  received_at TEXT NOT NULL,
  processing_status TEXT NOT NULL
);

-- One row per refund event (event_id PK dedupes webhook replays). waffo_order_id is
-- deliberately NOT unique: an order can receive several distinct partial refunds and
-- each must record + notify (pre-merge P2). See migrations/0003 for existing DBs.
CREATE TABLE IF NOT EXISTS webhook_refunds (
  event_id TEXT NOT NULL PRIMARY KEY,
  waffo_order_id TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS webhook_refunds_order ON webhook_refunds (waffo_order_id);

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
