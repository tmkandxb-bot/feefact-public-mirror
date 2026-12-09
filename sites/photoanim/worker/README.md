# photoanim-api Worker

Cloudflare Worker backend for `photoanim.net` (`/api/*`). Static pages are served separately by Cloudflare Pages.

> PhotoAnim does not generate images, videos or audio. Uploaded images are processed strictly in memory via Gemini Vision and are never written to disk, D1, KV, R2, or logs.

## Pricing & Quotas (Owner-Approved)

| Tier | Limit / Price | Batch Max | Prompt Formats | Prompt History |
| --- | --- | --- | --- | --- |
| Guest | 1 trial (lifetime) | 1 image | `general` | No |
| Free Pass (email) | 5 / day (UTC) | 1 image | `general` | No |
| Credits Pack (`credits_200`) | **$4.99 USD** one-time / **200 credits** | 10 images | All 4 (`midjourney`, `flux`, `nano_banana`, `general`) | Yes (text only) |
| Pro Monthly (`pro_monthly`) | **$9.99 USD / month** subscription, **1,000 conversions per billing period** | 10 images | All 4 (`midjourney`, `flux`, `nano_banana`, `general`) | Yes (text only) |

### Pro Monthly cap (1,000 per billing period)

- Each image converted counts as 1, so a batch of 10 counts as 10 (same as credits).
- The credit code keeps two separate facts: **until when access is confirmed** (`subscription_expires_at`) and **when the current usage period began** (`usage_period_start`; empty for the first period). Each Pro conversion request is stored with its time in `pro_usage` (one row per successful request: credit code id, time, image count; no image or prompt data). The count of a period is the conversions made since its start. There is no calendar-month fallback.
- **Access end** moves forward only, to the latest end Dodo has confirmed: `next_billing_date` on `subscription.active` / `subscription.renewed`, or `service_periods[].ends_at` of any `payment.succeeded` for that subscription (`new`, `renewal`, `plan_change`). A signal with an earlier end, or with no date, leaves it unchanged. `subscriptions.next_billing_date` is set from it in the same batch, so the two tables always agree.
- **Usage period start** moves forward only, and only on a confirmed renewal: `subscription.renewed` (start = `previous_billing_date`, which Dodo's subscription object defines as the start of the current billing period; source: [Dodo Payments API reference, Get Subscription](https://docs.dodopayments.com/api-reference/subscriptions/get-subscriptions), checked 2026-11-29), or a `payment.succeeded` with `charge_type: "renewal"` and a service period for that subscription (start = `service_periods[].starts_at`). Renewals are told apart by that start alone: when the event and the payment of one renewal both report its start it is the same start, so the second changes nothing; a later renewal has a later start, however short the period and whether or not Dodo names its payment; an old renewal delivered late has an earlier start and changes nothing. No payment id and no closeness of dates is used to match them. Unused conversions do not carry over.
- **Usage is attributed by the time Dodo confirms, not by when the webhook arrives.** Conversions made after a new service period began but before it was confirmed as a renewal count against the new 1,000 once it is confirmed (2 conversions in that gap leave 998). Until then only what is confirmed can be spent: the leftover of the current period. If the payment turns out to be a plan change, the usage stays in the current period; if nothing is ever confirmed, no new allowance appears.
- So: extending the current period (by minutes or by days, with or without a non-renewal payment such as a prorated plan change) keeps the same count and lets the leftover be used during the extension; a renewal starts a new count from the start of its service period.
- If `subscription.renewed` carries no usable `previous_billing_date` (the field is required in Dodo's schema), the event only confirms access: it does not start or move the usage period, because the time of the event is not a confirmed period start and using it would drop conversions already made in the new period. The new count then starts when the renewal payment arrives with its service period start. So the two signals of one renewal report the same start only when the event carries one; when it does not, the payment alone decides.
- If there is no access end on record, or the access end has passed and nothing newer has been confirmed, the period is unconfirmed: `POST /api/convert` returns `402` `PRO_PERIOD_UNCONFIRMED`, nothing is counted, and quota endpoints return `remaining: null`. The old period's leftover cannot be spent.
- The count is taken in one statement that also checks the credit code is still `active` or `cancelled`, its access end is still in the future, and the current usage period has room. If a refund lands first, the request gets `409` `PRO_SUBSCRIPTION_CHANGED`, nothing is counted and Gemini is not called; a refunded subscription stays refunded when a renewal confirmation arrives afterwards. A renewal or an extension landing first does not get in the way: the request is counted in the period that is current when the count is taken.
- All of these decisions are made inside the SQL statements against the row's current values, so webhooks handled at the same time or out of order cannot undo each other.
- Existing database: run `ALTER TABLE credit_codes ADD COLUMN usage_period_start TEXT;` before deploying this version. It is not idempotent: if the column already exists (a retried deploy), skip it. The `pro_usage` table and its index are created by `schema.sql` (`CREATE TABLE IF NOT EXISTS`), like a fresh database gets both. A subscriber row with an empty `usage_period_start` is in its first usage period, so existing subscribers, including cancelled ones, keep working until their access end.
- A request that would go over the cap is rejected whole with `402` `PRO_MONTHLY_LIMIT_REACHED` (`limit`, `remaining`, `required`); nothing is counted. A failed Gemini call removes the request's row, which gives exactly its count back.
- `GET /api/quota` and `GET /api/credits/status` return `limit: 1000` and `remaining` for an active subscription. `POST /api/convert` reports `remaining` as read after the count was taken; if that read fails, `remaining` is `null` (no number is quoted) and only the fixed code `PRO_USAGE_REREAD_FAILED` is logged.
- A cancelled subscription keeps the same count until its period end. A credit pack is a separate credit code and is not drawn on when the cap is reached.

### Free pass email verification

The 5/day free pass is granted only after the user proves they receive mail at the address.

- **Channel:** [Resend](https://resend.com) HTTP API (`POST https://api.resend.com/emails`), plain-text email. Needs the Worker Secret `RESEND_API_KEY` and the var `FREE_PASS_EMAIL_FROM` (a sender on a domain verified in Resend, e.g. `PhotoAnim <verify@photoanim.net>`). If either is missing, `send-code` returns `503 EMAIL_NOT_CONFIGURED` and no free pass can be claimed (fails closed).
- **Code:** 6 random digits, valid 10 minutes, usable once. Only the newest code for a mailbox counts. 5 wrong guesses lock the code (`429 TOO_MANY_ATTEMPTS`).
- **Send limits:** 1 per mailbox per 60 seconds, 5 per mailbox and 10 per IP per rolling 24 hours (`429 SEND_RATE_LIMITED` with `retryAfterSeconds`). The check and the record are one SQL statement, so parallel requests cannot exceed them.
- **Storage (D1 `email_verifications`):** canonical email, `sha256(id:email:code)` (never the code), sha256 of the IP, attempt count, timestamps. Rows older than 24 hours are deleted by an hourly cron (`[triggers]` in `wrangler.toml`) and on every send request. `free_passes.verified_at` records the confirmation; a token without it is treated as a guest. The code and the address are never logged.
- **One mailbox, one pass:** the pass and its daily count belong to the canonical mailbox (lowercased, `+tag` dropped, Gmail dots ignored, `googlemail.com` = `gmail.com`, `me.com`/`mac.com` = `icloud.com`). Verifying the same mailbox again returns the same pass with `alreadyClaimed: true` and the usage already made that day, and retires the token issued before, so repeating the verification neither refreshes nor adds quota. A unique index keeps one verified token per mailbox.
- **Domain rules** (`src/email-domains.js`, checked at send and at claim): domains in `DISPOSABLE_DOMAINS` and their subdomains are refused with `403 DISPOSABLE_EMAIL`; any domain not in `ALLOWED_DOMAINS` (exact match: Gmail, Outlook/Hotmail/Live, Yahoo/AOL, iCloud, Proton, QQ/Foxmail, 163/126/yeah.net, Sina, Sohu, Aliyun, 139/189, GMX/WEB.DE, Yandex, Mail.ru, Zoho, Naver/Daum/Kakao) is refused with `403 EMAIL_DOMAIN_NOT_ALLOWED`.
- **Error codes:** `400 INVALID_EMAIL`, `403 DISPOSABLE_EMAIL`, `403 EMAIL_DOMAIN_NOT_ALLOWED`, `429 SEND_RATE_LIMITED`, `503 EMAIL_NOT_CONFIGURED`, `502 EMAIL_SEND_FAILED`, `403 VERIFICATION_REQUIRED`, `400 INVALID_CODE` (`attemptsRemaining`), `410 CODE_EXPIRED`, `429 TOO_MANY_ATTEMPTS`, `409 TOKEN_EMAIL_MISMATCH`.
- **Existing database:** run `ALTER TABLE free_passes ADD COLUMN verified_at TEXT;` once, then re-apply `schema.sql` (creates `email_verifications` and the unique index). Tokens issued before this version have no `verified_at` and stop granting the free tier until the mailbox is verified.

## Endpoints

- `GET /api/health` — Service status, Dodo mode (`test` or `misconfigured`), and disclaimer.
- `GET /api/quota` — Current caller tier, remaining quota/credits, and feature flags (reads `X-Credit-Code` or `X-Client-Token`).
- `POST /api/send-code` — `{ email }` emails a 6-digit verification code and returns `{ sent, expiresInSeconds: 600, resendAfterSeconds: 60 }`. See "Free pass email verification" below.
- `POST /api/verify-code` — `{ email, code, token? }` checks the emailed code and only then issues the free browser token (5 conversions/UTC day): `{ tier, token, alreadyClaimed, dailyLimit, remaining, features }`. Without a correct, unexpired, unused code nothing is granted.
- `POST /api/free-pass` — `{ email, token }` re-reads the quota of a token whose mailbox is already verified (same response shape). It never accepts a code: an unverified caller gets `403 VERIFICATION_REQUIRED`, with or without a `code` field. Daily limits are enforced per mailbox AND per client IP, so users behind a shared network (NAT/office Wi-Fi) share the per-IP cap of 5/day, and `remaining` reflects `min(emailRemaining, ipRemaining)`.
- `POST /api/convert` — Accepts `multipart/form-data` (`image`/`images`) or JSON (`{ images: [{ mimeType, data }], formats? }`). Streams and enforces the 2 MB/image and 28 MB request body cap even without `Content-Length`, processes batches with bounded concurrency (`2`), deducts credits atomically (tracking unapplied refund revocation debt so rollback on Gemini failure never exceeds `granted - used - revoked`, and blocking rollback on full refunds), logs only fixed error codes/statuses on upstream failure (never raw upstream bodies), and saves text-only prompt history for paid users. The reservation, the Gemini calls, the rollback and the history write run as one promise that is passed to `ctx.waitUntil` before the reservation is taken, so the runtime keeps running them if the client disconnects; `request.signal` (compatibility flag `enable_request_signal`) aborts the in-flight Gemini calls on disconnect and no further Gemini call is started. What happens to the reservation of a request that disconnects before its response is sent, for every tier (guest, free, credits, Pro):
  - Disconnected before the reservation: none is taken.
  - Disconnected and no result saved (guest and free have no history; for a paid request, the history write failed or was not reached): the reservation is given back and the request ends as `499` `CLIENT_DISCONNECTED`.
  - Paid request whose prompts were written to prompt history: it stays charged and ends as a normal `200` (nobody receives it; the result is in the history).
  - The write that gives a reservation back fails (after a disconnect or after a Gemini failure): the reservation is **not** returned. The failure is logged as `QUOTA_ROLLBACK_FAILED` with tier, count and credit code id (no email, no exception text), the response is normal JSON with `quotaReturned: false`, and nothing is retried; it has to be reconciled from the log.
  - `ctx.waitUntil` is not a durable job: Cloudflare extends execution for a limited time after the response or disconnect (30 seconds per its documentation; not verified on a deployed Worker). Work that does not finish in that window, including the give-back, is lost.
  - The history write, the reservation and the give-back are separate D1 statements, not one transaction.
- `POST /api/checkout` — `{ plan: "credits_200" | "pro_monthly", email, token }` creates a Dodo Payments **Test Mode** Checkout Session (`https://test.dodopayments.com/checkouts`; any non-`test` `DODO_ENVIRONMENT` is rejected with 503 without making external requests) and returns `{ orderId, checkoutUrl }`.
- `POST /api/dodo-webhook` — Verifies Standard Webhooks (`webhook-id`, `webhook-timestamp`, `webhook-signature`, HMAC-SHA256 with `DODO_PAYMENTS_WEBHOOK_KEY`), deduplicates by `webhook-id` (and `refund_id` for refunds), rejects incomplete refund payloads (`422`) instead of guessing (explicit full refunds `is_partial: false` with no `amount` may omit `currency` and record incremental receipt amounts), matches refunds against billing or Adaptive Currency settlement currency, handles out-of-order refunds (`409` retry) and subscription termination tombstones (preserving paid grace periods on pre-arrival cancellations while keeping `refunded` terminal), and processes `payment.succeeded`, `subscription.active`, `subscription.renewed`, `subscription.cancelled`, `subscription.expired`, `subscription.failed`, `subscription.on_hold`, and `refund.succeeded`.
  - **Subscription refund behavior:** Pro Monthly grants up to 1,000 conversions per billing period while active (see Pro Monthly cap below; no separate per-cycle credit balance). Initial and renewal subscription charges are recorded in `subscription_payments` (tracking billing & Adaptive Currency settlement currencies plus per-`payment_id` cumulative `refunded_amount_cents`) so `payment_id`-only `refund.succeeded` webhooks reliably identify the subscription without touching unrelated initial or one-time orders. Subscription refunds immediately terminate local access (`status = 'refunded'`), call Dodo Test Mode `PATCH /subscriptions/{id}` (`{ status: 'cancelled' }`) — verifying remote status via `GET /subscriptions/{id}` on `409` and only accepting `cancelled`/`expired`, returning `502` without recording financial refund totals or idempotency receipts on `404`, active `409`, or other failures so Dodo retries — and then record financial partial/full refund accounting (`partially_refunded` vs `refunded`, optimistic CAS accumulation per `payment_id`, per-receipt `is_partial`, and incremental `processed_refunds` receipts) separately from immediate access termination. If a partial/ambiguous subscription refund omits `amount`/`currency` or mixes currencies across refunds/payment (`REFUND_CURRENCY_MISMATCH`), access termination and Dodo cancellation still run immediately while financial accounting returns `422` (`accountingPending: true`) without guessing or summing across currencies. If an out-of-order partial refund arrives after a payment is already fully refunded (or would exceed the payment total), it returns `409` (`REFUND_RECONCILIATION_REQUIRED`) without over-counting `processed_refunds` receipts.
- `GET /api/order-status?order=<orderId>&token=<token>` — Polled by `/payment-success/` to retrieve the issued credit code once paid (including `partially_refunded` orders with remaining credits).
- `GET /api/credits/status` — Validates `X-Credit-Code` (or `?code=`) and returns balance, subscription status, and features.
- `POST /api/credits/recover` — `{ email, orderId | paymentId | sessionId | token }` matches a paid or partially refunded order by email plus a confidential order/payment/session/browser identifier (email ownership is not independently verified; treat order/payment/session IDs and browser tokens as confidential).
- `GET /api/history` & `DELETE /api/history/<id>` — Paid-only prompt history (text only, never images).

## Setup (Test Mode)

1. Create the D1 database and apply the schema:
   ```bash
   wrangler d1 create photoanim
   wrangler d1 execute photoanim --file=schema.sql
   ```
2. Put the resulting `database_id` and Dodo Test Mode product IDs (`DODO_PRODUCT_ID_CREDITS_200`, `DODO_PRODUCT_ID_PRO_MONTHLY`) in `wrangler.toml`. `DODO_ENVIRONMENT` is locked to `"test"` in this build.
3. Set secrets via Wrangler (never commit secrets):
   ```bash
   wrangler secret put GEMINI_API_KEY
   wrangler secret put DODO_PAYMENTS_API_KEY
   wrangler secret put DODO_PAYMENTS_WEBHOOK_KEY
   wrangler secret put RESEND_API_KEY
   ```
4. Register `https://photoanim.net/api/dodo-webhook` in Dodo Payments (Test Mode) for events: `payment.succeeded`, `subscription.active`, `subscription.renewed`, `subscription.cancelled`, `subscription.expired`, `subscription.failed`, `subscription.on_hold`, `refund.succeeded`.
5. DNS reminder: **never modify MX or SPF records** on `photoanim.net` (Tencent Exmail is active).

## Local Tests

```bash
npm test
```
