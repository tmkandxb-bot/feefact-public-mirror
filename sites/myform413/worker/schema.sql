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

CREATE TABLE IF NOT EXISTS webhook_refunds (
  event_id TEXT NOT NULL PRIMARY KEY,
  waffo_order_id TEXT NOT NULL UNIQUE
);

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
