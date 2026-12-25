# MyForm413 payment Worker (Waffo Pancake, Test Mode)

Filling and downloading are free in the checked-in launch mode. Only the separate
Test checkout preview intercepts Step 6. It quotes **$29** per applicant, or **$19**
for a customer's first order. See `src/pricing.js`.

| Route | What it does |
| - | - |
| `POST /api/checkout` | Takes `{email, token, applicantHash}`, reserves the email and saves the applicant hash before creating a Store Slug Test session, then saves the session ID and expiry before returning the URL and expiry. An active checkout for that email returns HTTP 409. |
| `POST /api/waffo-webhook` | Verifies `X-Waffo-Signature` against the raw body (RSA-SHA256 over `${t}.${rawBody}`, 45-minute tolerance) for both successful `order.completed` and `refund.succeeded` events from the configured Test store. Stores selected fields, deduplicates by event and Waffo order IDs, and never stores the raw body. |
| `GET /api/order-status` | Returns payment status when the order, applicant-name hash, and bearer token match. Refunded orders return `paid: false, refunded: true` so the browser discards the completed checkout link instead of resuming it. |
| `POST /api/recover` | Returns the paid order ID only for the original checkout email, applicant-name hash, and private recovery code. Never creates a checkout. |

`../paywall.js` keeps one draft in the browser's `localStorage`, excluding the
Social Security number. It sends a SHA-256 hash of the normalized applicant name
for checkout, not the name or the other answers.
The browser keeps tokens by applicant hash for re-downloads. Before payment, the token
is shown as a private recovery code. Save it for use with the original email and
applicant name on a new browser. The server stores only its hash; order-status
checks send it in an Authorization header rather than the URL.
When continuing to checkout, the tab keeps a snapshot of the same answers,
excluding the Social Security number, so another tab's draft cannot change
the returning applicant. After Prepare, the tab also keeps the checkout email, link, recovery code and
expiry in `sessionStorage`. After refreshing, use Download to continue the same
applicant's unexpired checkout. The Worker does not disclose that link on a
duplicate request; losing the tab storage may require waiting for expiry.

Store Slug ignores merchant order references and metadata, and the current webhook
has neither the session ID nor the applicant name. As a **Test Mode fallback**, a
verified payment can unlock only a unique pending local order for the signed buyer
email, mapped product name, currency, pre-tax amount, and session validity window
at the signed payment time. Zero candidates are `unmatched`; multiple candidates
are `ambiguous`. Neither unlocks. This is not proof of session identity: a
separate purchase of the same product can coincide with a pending order; an
edited checkout email can also leave a payment unmatched. To prevent overlapping
local sessions, only one can be created for an email until payment matches or the
provider's expiry passes. We do not locally supersede a link the provider could
still accept. The trusted session ID seam remains; the browser return URL cannot
confirm payment.

A successful refund revokes the entitlement for its Waffo order ID only,
blocking new downloads and recovery. Refunds are recorded separately from
payment events, so a refund delivered before payment confirmation still blocks
that order from unlocking. Files already downloaded cannot be recalled.

## How "first order $19" is decided

By email: an email with no previously paid order in this mode gets the $19
product, otherwise the $29 product. A refunded order still counts as a previous
purchase for pricing. The browser cannot choose the tier. A different email
gets $19 again.

## Deployment status

The public static site is deployed. Waffo qualification is approved, but that
does not activate Live payments. This mirror is still Test-only: checkout
sends `X-Environment: test`, webhook and Worker configuration reject other
modes, and the D1 schema constrains payment data to `test`. The checked-in
launch page keeps downloads free. Do not treat repository values as a copy of
the deployed Cloudflare configuration.

Before the owner rolls this Worker update out to Test, apply `schema.sql` to
the confirmed Test D1 binding so the additive `webhook_refunds` table exists.
Keep `order.completed` subscribed and add `refund.succeeded` to the Test
callback. Use a fresh schema for a new Test database; `CREATE TABLE IF NOT
EXISTS` cannot upgrade a pre-Store-Slug orders table.

## Live cutover (owner only)

Do not deploy or switch modes from this PR. The requester and account owner
handle the following after QA, Fee Watcher, and final approval:

1. `wrangler.toml` uses the owner-confirmed Waffo store slug
   (`myform413-iihk7of0`) and Cloudflare D1 `database_id`
   (`1ca53fc7-abe9-48d7-84a0-d89168f06c2c`), with the existing $19/$29 prices
   and product IDs unchanged. Verify these match the target Cloudflare binding
   before any owner-run deployment.
2. Review the Live-capable Worker and static paywall separately. Flipping
   `WAFFO_ENVIRONMENT` alone will fail: the checkout header, webhook mode
   check, D1 schema and queries, and download-mode gate must support an explicit
   Live setup. Use a production D1 binding separate from Test, apply its
   reviewed schema (including the refund table), and validate how a payment
   maps to one local statement; the Test fallback does not prove session
   identity.
3. The owner sets up the Waffo Live (`prod`) webhook for MyForm413 at
   `https://myform413.com/api/waffo-webhook`, subscribing to both
   `order.completed` and `refund.succeeded`. Configure the corresponding
   `WAFFO_WEBHOOK_PUBLIC_KEY` in the Worker runtime, not in the repository or
   group chat. Verify the production Cloudflare routes and D1 binding before
   enabling paid downloads.
4. The owner runs controlled small real-payment acceptance: confirm the correct
   amount and statement, download and recover it, refund it from Waffo, and
   verify download and recovery are blocked only for that order (including
   after webhook redelivery). Publish the approved paid-download copy only
   after acceptance; if acceptance fails, halt cutover and keep or restore the
   free-download entry point.

## Tests

```
npm test                                                          # unit tests, Node 22.5+
MF413_TEST_CHECKOUT=1 MF413_SITE_DIR=/path/to/live-site-files node test/dev-server.js
```

## Known limits

- The PDF is built in the browser, so the paywall is enforced by page script; someone
  who edits the page's JavaScript can skip it. Enforcing it fully would mean building
  the PDF on the server, which conflicts with "your data never leaves your browser".
- An order unlocks only the same normalized applicant name. A separately saved
  recovery code is needed if local order tokens are lost.
- Waffo shows tax on top of the list price where it applies; the check compares the pre-tax list price.
