-- Migration 0002: Persistent order notification log for MyForm413 payment succeeded/failed/refunded alerts.
-- Apply to existing myform413 D1 databases with:
--   wrangler d1 execute myform413 --remote --file=migrations/0002_order_notifications.sql

-- dedupe_key = site:mode:provider:event_type:source_event_id
-- Claimed with INSERT before Resend so a replayed webhook cannot insert a second row or send a second email.
-- Distinct provider event / refund / payment ids produce distinct keys.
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
