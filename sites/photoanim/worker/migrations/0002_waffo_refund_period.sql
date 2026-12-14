-- One-time migration for Waffo Pro refund period tracking.
-- Run once before deploying the Worker that needs it:
--   wrangler d1 execute photoanim --remote --file=migrations/0002_waffo_refund_period.sql
-- (A fresh database gets the same column from schema.sql.) Re-running fails on the ALTER.
ALTER TABLE credit_codes ADD COLUMN subscription_period_number INTEGER;

-- Backfill existing Waffo Pro credit_codes rows from confirmed active entitlement records:
-- 1. Match recorded subscription.renewed / subscription.recovered webhooks whose currentPeriodStart
--    matches credit_codes.usage_period_start (so a received-but-unapplied renewal never mislabels the row).
-- 2. Otherwise, if usage_period_start IS NULL (still on initial period 1), backfill 1.
-- Rows renewed prior to this migration whose renewal webhooks omitted periodNumber remain NULL and
-- correlate refunds by order ID + payment/event timestamp against usage_period_start.
UPDATE credit_codes
SET subscription_period_number = COALESCE(
  (
    SELECT MAX(CAST(json_extract(we.payload, '$.data.periodNumber') AS INTEGER))
    FROM webhook_events we
    WHERE we.mode = credit_codes.mode
      AND we.event_type IN ('subscription.renewed', 'subscription.recovered')
      AND (
        we.order_ref = CASE
          WHEN credit_codes.subscription_id LIKE 'live:%' THEN substr(credit_codes.subscription_id, 6)
          ELSE credit_codes.subscription_id
        END
        OR EXISTS (
          SELECT 1 FROM orders o
          WHERE o.credit_code_id = credit_codes.id
            AND o.mode = credit_codes.mode
            AND o.provider = 'waffo'
            AND we.order_ref = o.id
        )
      )
      AND json_extract(we.payload, '$.data.periodNumber') IS NOT NULL
      AND credit_codes.usage_period_start IS NOT NULL
      AND substr(credit_codes.usage_period_start, 1, 10) = substr(json_extract(we.payload, '$.data.currentPeriodStart'), 1, 10)
  ),
  CASE WHEN usage_period_start IS NULL THEN 1 ELSE NULL END
)
WHERE subscription_id IS NOT NULL
  AND subscription_period_number IS NULL
  AND EXISTS (
    SELECT 1 FROM orders o
    WHERE o.credit_code_id = credit_codes.id
      AND o.mode = credit_codes.mode
      AND o.provider = 'waffo'
  );
