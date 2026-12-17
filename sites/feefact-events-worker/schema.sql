-- D1 schema for feefact-events Worker (unified 3-site funnel_events + orders.source migration).
-- Apply to FeeFact's D1 database with:
--   wrangler d1 execute <feefact-db-name> --remote --file=schema.sql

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
