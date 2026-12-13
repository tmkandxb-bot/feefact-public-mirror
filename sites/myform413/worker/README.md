# MyForm413 payment Worker (Waffo Pancake, Test Mode)

Filling and downloading are free in the checked-in launch mode. Only the separate
Test checkout preview intercepts Step 6. It quotes **$29** per applicant, or **$19**
for a customer's first order. See `src/pricing.js`.

| Route | What it does |
| - | - |
| `POST /api/checkout` | Takes `{email, token, applicantHash}`, reserves the email and saves the applicant hash before creating a Store Slug Test session, then saves the session ID and expiry before returning the URL and expiry. An active checkout for that email returns HTTP 409. |
| `POST /api/waffo-webhook` | Verifies `X-Waffo-Signature` against the raw body (RSA-SHA256 over `${t}.${rawBody}`, 45-minute tolerance). Accepts successful `order.completed` events only for the configured Test store; stores selected fields, deduplicates by event and Waffo order IDs, and never stores the raw body. |
| `GET /api/order-status` | `{paid}` only when the order, applicant-name hash, and bearer token match. |
| `POST /api/recover` | Returns the paid order ID only for the original checkout email, applicant-name hash, and private recovery code. Never creates a checkout. |

`../paywall.js` keeps answers in the tab's `sessionStorage`. It sends a SHA-256
hash of the normalized applicant name, not the name or the other answers.
The browser keeps tokens by applicant hash for re-downloads. Before payment, the token
is shown as a private recovery code. Save it for use with the original email and
applicant name on a new browser. The server stores only its hash; order-status
checks send it in an Authorization header rather than the URL.
After Prepare, the tab also keeps the checkout email, link, recovery code and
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

## How "first order $19" is decided

By email: an email with no paid order in this mode gets the $19 product, otherwise the
$29 product. The browser cannot choose the tier. A different email gets $19 again.

## Setup still needed (Test Mode)

None of this is in the repo, and no credential has been used so far:

1. The MyForm413 Test storefront ID, public slug and two one-time product IDs
   ($29.00 and $19.00 USD) are set in `wrangler.toml`. The signed product names
   must match the names in `src/pricing.js`.
2. `wrangler d1 create myform413`, put the id in `wrangler.toml`, then
   `wrangler d1 execute myform413 --remote --file=schema.sql`.
3. Configure `WAFFO_WEBHOOK_PUBLIC_KEY` with the Test webhook verification public key.
   Store Slug checkout does not use an API key.
4. Register `https://myform413.com/api/waffo-webhook` as the Test webhook for `order.completed`.
5. Do not publish the paywall until the Worker is deployed and the Test Mode
   flow has been verified end to end. The launch-period free-download copy remains
   until production checkout goes live.

Until the Worker is deployed, do not publish `paywall.js`: the download button would
show the paywall with no working checkout behind it.

The Worker rejects configurations other than `WAFFO_ENVIRONMENT = "test"`.
Use a fresh Test D1 schema; `CREATE TABLE IF NOT EXISTS` will not upgrade the
pre-Store-Slug local schema.

## Tests

```
npm test                                                          # unit tests, Node 22.5+
MF413_TEST_CHECKOUT=1 MF413_SITE_DIR=/path/to/live-site-files node test/dev-server.js
```

## Known limits

- The PDF is built in the browser, so the paywall is enforced by page script; someone
  who edits the page's JavaScript can skip it. Enforcing it fully would mean building
  the PDF on the server, which conflicts with "your data never leaves your browser".
- An order unlocks only the same normalized applicant name. Closing the tab
  discards the answers; a separately saved recovery code is needed if local
  order tokens are lost.
- Waffo shows tax on top of the list price where it applies; the check compares the pre-tax list price.
