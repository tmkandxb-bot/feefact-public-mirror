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
  paid_at TEXT,
  source TEXT                         -- JSON first-touch attribution { referrer, utm_*, landing_page }
);
CREATE INDEX IF NOT EXISTS orders_email ON orders (email, status);

CREATE TABLE IF NOT EXISTS funnel_events (
  id TEXT PRIMARY KEY,
  site TEXT NOT NULL,
  event TEXT NOT NULL,
  referrer TEXT,
  utm_source TEXT,
  utm_medium TEXT,
  utm_campaign TEXT,
  utm_content TEXT,
  utm_term TEXT,
  landing_page TEXT,
  page_path TEXT,
  order_id TEXT,
  amount_cents INTEGER,
  currency TEXT,
  meta_json TEXT,
  created_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS funnel_events_event_created ON funnel_events (event, created_at);
CREATE INDEX IF NOT EXISTS funnel_events_order ON funnel_events (order_id);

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
