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
