-- One-time migration: persist the UTC day of each guest global daily reservation
-- so a failed conversion rolls back the same day's counter after midnight.
-- Run before deploying the Worker that writes guest_global quota:
--   wrangler d1 execute photoanim --remote --file=migrations/0006_guest_global_daily.sql
-- A fresh database gets the same columns from schema.sql. Not idempotent: skip if
-- the column already exists.

ALTER TABLE quota_reservations ADD COLUMN daily_bucket TEXT;
ALTER TABLE pending_quota_rollbacks ADD COLUMN daily_bucket TEXT;
