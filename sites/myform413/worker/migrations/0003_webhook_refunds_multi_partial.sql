-- Migration 0003: allow several distinct partial refunds per order.
-- webhook_refunds.waffo_order_id was UNIQUE, so a second partial refund on the
-- same order conflicted, returned duplicate:true, and its notification email
-- was suppressed. Dedupe stays per refund event via the event_id primary key.
-- SQLite cannot drop a column UNIQUE constraint in place, so rebuild the table.
-- Apply to existing myform413 D1 databases with:
--   wrangler d1 execute myform413 --remote --file=migrations/0003_webhook_refunds_multi_partial.sql
CREATE TABLE IF NOT EXISTS webhook_refunds_new (
  event_id TEXT NOT NULL PRIMARY KEY,
  waffo_order_id TEXT NOT NULL
);
INSERT OR IGNORE INTO webhook_refunds_new (event_id, waffo_order_id)
  SELECT event_id, waffo_order_id FROM webhook_refunds;
DROP TABLE webhook_refunds;
ALTER TABLE webhook_refunds_new RENAME TO webhook_refunds;
CREATE INDEX IF NOT EXISTS webhook_refunds_order ON webhook_refunds (waffo_order_id);
