-- One-time migration for Waffo Pro refund period tracking.
-- Run once before deploying the Worker that needs it:
--   wrangler d1 execute photoanim --remote --file=migrations/0002_waffo_refund_period.sql
-- (A fresh database gets the same column from schema.sql.) Re-running fails on the ALTER.
ALTER TABLE credit_codes ADD COLUMN subscription_period_number INTEGER;
