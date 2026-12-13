-- One-time migration of the existing photoanim D1 database for Waffo checkout + Prompt Sift.
-- Run once, before deploying the Worker that needs it:
--   wrangler d1 execute photoanim --remote --file=migrations/0001_waffo.sql
-- (A fresh database gets the same shape from schema.sql.) Re-running fails on the ALTERs.
ALTER TABLE orders ADD COLUMN provider TEXT NOT NULL DEFAULT 'dodo';
ALTER TABLE orders ADD COLUMN waffo_session_id TEXT;
ALTER TABLE orders ADD COLUMN waffo_order_id TEXT;
ALTER TABLE orders ADD COLUMN waffo_payment_id TEXT;
CREATE INDEX IF NOT EXISTS orders_waffo_order ON orders (waffo_order_id);
ALTER TABLE prompt_history ADD COLUMN conversion_id TEXT;

CREATE TABLE IF NOT EXISTS moderation_checks (
  id TEXT PRIMARY KEY,
  conversion_id TEXT NOT NULL,
  stage TEXT NOT NULL,
  image_index INTEGER NOT NULL,
  action TEXT NOT NULL,
  reason_code TEXT,
  request_id TEXT,
  tier TEXT NOT NULL,
  credit_code_id TEXT,
  created_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS moderation_checks_conversion ON moderation_checks (conversion_id);
CREATE INDEX IF NOT EXISTS moderation_checks_created ON moderation_checks (created_at);

CREATE TABLE IF NOT EXISTS waffo_payments (
  payment_id TEXT PRIMARY KEY,
  event_type TEXT NOT NULL,
  waffo_order_id TEXT,
  order_id TEXT,
  period_number INTEGER,
  amount_cents INTEGER,
  currency TEXT,
  created_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS waffo_payments_order ON waffo_payments (waffo_order_id);
