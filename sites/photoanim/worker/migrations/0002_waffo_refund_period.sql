-- One-time migration for Waffo Pro refund period tracking and manual-review queue.
-- Run once before deploying the Worker that needs it:
--   wrangler d1 execute photoanim --remote --file=migrations/0002_waffo_refund_period.sql
-- (A fresh database gets the same column and table from schema.sql.) Re-running fails on the ALTER.
ALTER TABLE credit_codes ADD COLUMN subscription_period_number INTEGER;

CREATE TABLE IF NOT EXISTS pending_refund_reviews (
  refund_id TEXT PRIMARY KEY,
  mode TEXT NOT NULL,
  order_id TEXT,
  waffo_order_id TEXT,
  payment_id TEXT,
  credit_code_id TEXT,
  amount_cents INTEGER NOT NULL,
  currency TEXT NOT NULL,
  event_timestamp TEXT NOT NULL,
  reason TEXT NOT NULL,
  payload TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending',
  created_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS pending_refund_reviews_mode_status ON pending_refund_reviews (mode, status, created_at);

-- Backfill existing Waffo Pro credit_codes rows from confirmed active entitlement records:
-- 1. Match recorded subscription.renewed / subscription.recovered webhooks whose full UTC-normalized
--    currentPeriodStart equals credit_codes.usage_period_start (so same-day failed renewals or
--    timezone-shifted timestamps never mislabel the row).
-- 2. Otherwise, if usage_period_start IS NULL (still on initial period 1), backfill 1.
-- Rows renewed prior to this migration whose renewal webhooks omitted periodNumber remain NULL;
-- indeterminate refunds for those rows are queued in pending_refund_reviews for manual review.
UPDATE credit_codes
SET subscription_period_number = COALESCE(
  (
    SELECT CASE
      WHEN COUNT(*) > 0
        AND SUM(CASE WHEN json_extract(we.payload, '$.data.periodNumber') IS NULL THEN 1 ELSE 0 END) = 0
        AND COUNT(DISTINCT CAST(json_extract(we.payload, '$.data.periodNumber') AS INTEGER)) = 1
        THEN MAX(CAST(json_extract(we.payload, '$.data.periodNumber') AS INTEGER))
      ELSE NULL
    END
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
      AND credit_codes.usage_period_start IS NOT NULL
      AND strftime('%Y-%m-%dT%H:%M:%fZ', credit_codes.usage_period_start) =
          strftime('%Y-%m-%dT%H:%M:%fZ', json_extract(we.payload, '$.data.currentPeriodStart'))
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
