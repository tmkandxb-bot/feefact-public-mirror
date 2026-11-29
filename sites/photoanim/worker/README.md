# photoanim-api Worker

Cloudflare Worker backend for `photoanim.net` (`/api/*`). Static pages are served separately by Cloudflare Pages.

> PhotoAnim does not generate images, videos or audio. Uploaded images are processed strictly in memory via Gemini Vision and are never written to disk, D1, KV, R2, or logs.

## Pricing & Quotas (Owner-Approved)

| Tier | Limit / Price | Batch Max | Prompt Formats | Prompt History |
| --- | --- | --- | --- | --- |
| Guest | 1 trial (lifetime) | 1 image | `general` | No |
| Free Pass (email) | 5 / day (UTC) | 1 image | `general` | No |
| Credits Pack (`credits_200`) | **$4.99 USD** one-time / **200 credits** | 10 images | All 4 (`midjourney`, `flux`, `nano_banana`, `general`) | Yes (text only) |
| Pro Monthly (`pro_monthly`) | **$9.99 USD / month** subscription | 10 images | All 4 (`midjourney`, `flux`, `nano_banana`, `general`) | Yes (text only) |

## Endpoints

- `GET /api/health` — Service status, active Dodo mode (`test`/`live`), and disclaimer.
- `GET /api/quota` — Current caller tier, remaining quota/credits, and feature flags (reads `X-Credit-Code` or `X-Client-Token`).
- `POST /api/free-pass` — `{ email, token? }` registers a free browser token for 5 conversions/day.
- `POST /api/convert` — Accepts `multipart/form-data` (`image`/`images`) or JSON (`{ images: [{ mimeType, data }], formats? }`). Enforces guest/free/paid limits, deducts credits atomically (with rollback on Gemini failure), and saves text-only prompt history for paid users.
- `POST /api/checkout` — `{ plan: "credits_200" | "pro_monthly", email, token }` creates a Dodo Payments Checkout Session and returns `{ orderId, checkoutUrl }`.
- `POST /api/dodo-webhook` — Verifies Standard Webhooks (`webhook-id`, `webhook-timestamp`, `webhook-signature`, HMAC-SHA256 with `DODO_PAYMENTS_WEBHOOK_KEY`), deduplicates by `webhook-id`, and handles `payment.succeeded`, `subscription.active`, `subscription.renewed`, `subscription.cancelled`, `subscription.expired`, `subscription.failed`, `subscription.on_hold`, and `refund.succeeded`.
- `GET /api/order-status?order=<orderId>&token=<token>` — Polled by `/payment-success/` to retrieve the issued credit code once paid.
- `GET /api/credits/status` — Validates `X-Credit-Code` (or `?code=`) and returns balance, subscription status, and features.
- `POST /api/credits/recover` — `{ email, orderId | paymentId | sessionId | token }` verifies ownership of a paid order and returns the credit code.
- `GET /api/history` & `DELETE /api/history/<id>` — Paid-only prompt history (text only, never images).

## Setup (Test Mode)

1. Create the D1 database and apply the schema:
   ```bash
   wrangler d1 create photoanim
   wrangler d1 execute photoanim --file=schema.sql
   ```
2. Put the resulting `database_id` and Dodo Test Mode product IDs (`DODO_PRODUCT_ID_CREDITS_200`, `DODO_PRODUCT_ID_PRO_MONTHLY`) in `wrangler.toml`. Keep `DODO_ENVIRONMENT = "test"` until Dodo live review passes.
3. Set secrets via Wrangler (never commit secrets):
   ```bash
   wrangler secret put GEMINI_API_KEY
   wrangler secret put DODO_PAYMENTS_API_KEY
   wrangler secret put DODO_PAYMENTS_WEBHOOK_KEY
   ```
4. Register `https://photoanim.net/api/dodo-webhook` in Dodo Payments (Test Mode) for events: `payment.succeeded`, `subscription.active`, `subscription.renewed`, `subscription.cancelled`, `subscription.expired`, `subscription.failed`, `subscription.on_hold`, `refund.succeeded`.
5. DNS reminder: **never modify MX or SPF records** on `photoanim.net` (Tencent Exmail is active).

## Local Tests

```bash
npm test
```
