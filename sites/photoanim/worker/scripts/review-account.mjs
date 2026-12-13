#!/usr/bin/env node
// Prints the SQL that creates the Pro review account Waffo's account review asks for
// (highest tier: Pro Monthly, all formats, batch 10, history, 1,000 conversions per period),
// and the credit code to hand to the reviewer. Nothing is written anywhere by this script.
//
//   node scripts/review-account.mjs --email waffotester@gmail.com --expires 2027-03-31 > review.sql
//   wrangler d1 execute photoanim --remote --file=review.sql
//
// The code is printed on stderr (not into the SQL file's comments) so it only reaches the
// operator. The account has no payment behind it: subscription_id is "review:<email>", which
// no webhook ever matches, and access ends at --expires (UTC end of that day). Running it again
// for the same email fails on the unique subscription_id instead of creating a second account.
import crypto from 'node:crypto';
import { pathToFileURL } from 'node:url';

const CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

function sqlString(v) {
  return `'${String(v).replace(/'/g, "''")}'`;
}

export function generateCreditCode() {
  let raw = '';
  for (let i = 0; i < 12; i++) raw += CODE_ALPHABET[crypto.randomInt(CODE_ALPHABET.length)];
  return `PA-${raw.slice(0, 4)}-${raw.slice(4, 8)}-${raw.slice(8, 12)}`;
}

export function buildReviewAccountSql({ email, expires, code = generateCreditCode(), nowIso = new Date().toISOString() }) {
  const addr = String(email || '').trim().toLowerCase();
  if (!EMAIL_RE.test(addr)) throw new Error('--email must be a valid email address');
  if (!/^\d{4}-\d{2}-\d{2}$/.test(String(expires || ''))) throw new Error('--expires must be YYYY-MM-DD');
  const endMs = Date.parse(`${expires}T00:00:00Z`) + 24 * 60 * 60 * 1000;
  if (!Number.isFinite(endMs) || endMs <= Date.parse(nowIso)) throw new Error('--expires must be a future date');
  const id = 'pa_cc_' + crypto.randomBytes(12).toString('hex');
  const codeHash = crypto.createHash('sha256').update(code).digest('hex');
  const sql = `INSERT INTO credit_codes (
  id, code, code_hash, email, mode, credits_balance, credits_total_granted,
  subscription_id, subscription_status, subscription_expires_at, usage_period_start, created_at, updated_at
) VALUES (
  ${sqlString(id)}, ${sqlString(code)}, ${sqlString(codeHash)}, ${sqlString(addr)}, 'test', 0, 0,
  ${sqlString('review:' + addr)}, 'active', ${sqlString(new Date(endMs).toISOString())}, NULL, ${sqlString(nowIso)}, ${sqlString(nowIso)}
);
`;
  return { sql, code, id };
}

function arg(name) {
  const i = process.argv.indexOf(name);
  return i > 0 ? process.argv[i + 1] : undefined;
}

if (import.meta.url === pathToFileURL(process.argv[1] || '').href) {
  try {
    const { sql, code } = buildReviewAccountSql({ email: arg('--email'), expires: arg('--expires') });
    process.stdout.write(sql);
    process.stderr.write(`Review account credit code: ${code}\n`);
  } catch (err) {
    process.stderr.write(`${err.message}\n`);
    process.exit(1);
  }
}
