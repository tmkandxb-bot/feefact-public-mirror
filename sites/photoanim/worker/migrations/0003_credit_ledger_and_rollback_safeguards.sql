-- One-time migration for PhotoAnim credit ledger (with reason) and rollback compensation queue.
-- Run before deploying the Worker that writes to these tables:
--   wrangler d1 execute photoanim --remote --file=migrations/0003_credit_ledger_and_rollback_safeguards.sql
-- (A fresh database gets the same tables from schema.sql.) Safe to re-run (IF NOT EXISTS).

CREATE TABLE IF NOT EXISTS credit_ledger (
  id TEXT PRIMARY KEY,
  credit_code_id TEXT NOT NULL,
  mode TEXT NOT NULL,
  delta INTEGER NOT NULL,
  balance_after INTEGER,
  reason TEXT NOT NULL,
  ref_id TEXT,
  created_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS credit_ledger_code_created ON credit_ledger (credit_code_id, created_at DESC);
CREATE INDEX IF NOT EXISTS credit_ledger_ref ON credit_ledger (ref_id);
-- One payment_refund_revoke row per refund identity. Replays cannot insert a second revocation.
CREATE UNIQUE INDEX IF NOT EXISTS credit_ledger_refund_revoke_once
  ON credit_ledger (credit_code_id, ref_id)
  WHERE reason = 'payment_refund_revoke';

CREATE TABLE IF NOT EXISTS pending_quota_rollbacks (
  id TEXT PRIMARY KEY,
  conversion_id TEXT,
  tier TEXT NOT NULL,
  credit_code_id TEXT,
  pro_reservation_id TEXT,
  subject_key TEXT,
  ip_subject_key TEXT,
  bucket TEXT,
  count INTEGER NOT NULL,
  reason TEXT NOT NULL,
  attempts INTEGER NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'pending',
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  resolved_at TEXT
);
CREATE INDEX IF NOT EXISTS pending_quota_rollbacks_status ON pending_quota_rollbacks (status, created_at);

CREATE TABLE IF NOT EXISTS credit_conversions (
  conversion_id TEXT PRIMARY KEY,
  credit_code_id TEXT NOT NULL,
  count INTEGER NOT NULL,
  status TEXT NOT NULL DEFAULT 'in_flight', -- 'in_flight' | 'completed' | 'refunded' | 'skipped'
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS credit_conversions_status_created ON credit_conversions (status, created_at);

CREATE TABLE IF NOT EXISTS quota_reservations (
  conversion_id TEXT PRIMARY KEY,
  subject_key TEXT NOT NULL,
  ip_subject_key TEXT,
  bucket TEXT NOT NULL,
  count INTEGER NOT NULL,
  status TEXT NOT NULL DEFAULT 'reserved', -- 'reserved' | 'rolled_back'
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS quota_reservations_status ON quota_reservations (status, created_at);
