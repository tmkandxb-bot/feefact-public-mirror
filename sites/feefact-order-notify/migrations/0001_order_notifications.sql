-- Migration: Persistent order notification log for FeeFact payment succeeded/failed/refunded alerts.
-- Apply to FeeFact's D1 database when ready:
--   wrangler d1 execute <feefact-db-name> --remote --file=migrations/0001_order_notifications.sql

CREATE TABLE IF NOT EXISTS order_notifications (
  id TEXT PRIMARY KEY,
  site TEXT NOT NULL,
  event_type TEXT NOT NULL,
  mode TEXT NOT NULL,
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
CREATE INDEX IF NOT EXISTS order_notifications_event_created ON order_notifications (event_type, created_at);
CREATE INDEX IF NOT EXISTS order_notifications_order ON order_notifications (order_id);
