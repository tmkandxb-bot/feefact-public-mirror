# MyForm413 payment Worker (Waffo Pancake, Test Mode)

Filling the form is free. The download button on Step 6 opens checkout: **$29** per
statement, **$19** for a customer's first order. These amounts are fixed; see `src/pricing.js`.

| Route | What it does |
| - | - |
| `POST /api/checkout` | Takes `{email, token, formId}`, picks the tier server-side, creates a Test Mode session with Store Slug auth, saves the returned session ID, and returns `checkoutUrl`. |
| `POST /api/waffo-webhook` | Verifies `X-Waffo-Signature` (RSA-SHA256 over `${t}.${rawBody}`, 45-minute tolerance). Stores only selected fields for successful Test Mode `order.completed` events, deduplicated by event and Waffo order IDs. It does not store the raw body. |
| `GET /api/order-status` | `{paid}` only when the order, form ID, and browser token match. |

`../paywall.js` keeps the random form ID, its orders, and answers together in the
tab's `sessionStorage` across edits, reloads, and checkout redirects. A new statement
opens in a fresh tab with a new ID. Form answers are never sent to the Worker.

Store Slug ignores merchant order references and metadata, and the documented webhook
has no session ID. Signed payments are recorded as `unmatched` and **do not unlock
a download** until Waffo provides a documented correlation ID. There is no email-
or redirect-based automatic matching.

## How "first order $19" is decided

By email: an email with no paid order in this mode gets the $19 product, otherwise the
$29 product. The browser cannot choose the tier. A different email gets $19 again.

## Setup still needed (Test Mode)

None of this is in the repo, and no credential has been used so far:

1. In the Waffo dashboard, **Test Mode**: two one-time USD products, $29.00 and $19.00.
   Configure their `PROD_` IDs and the public `WAFFO_STORE_SLUG` via Worker variables.
2. `wrangler d1 create myform413`, put the id in `wrangler.toml`, then
   `wrangler d1 execute myform413 --remote --file=schema.sql`.
3. Configure `WAFFO_WEBHOOK_PUBLIC_KEY` with the Test webhook verification public key.
   Store Slug checkout does not use an API key.
4. Register `https://myform413.com/api/waffo-webhook` as the Test webhook for `order.completed`.
5. Do not publish the paywall until the Worker is deployed and the Test Mode
   end-to-end flow can match payments to orders.

Until the Worker is deployed, do not publish `paywall.js`: the download button would
show the paywall with no working checkout behind it.

The Worker rejects configurations other than `WAFFO_ENVIRONMENT = "test"`.
Use a fresh Test D1 schema; `CREATE TABLE IF NOT EXISTS` will not upgrade the
pre-Store-Slug local schema.

## Tests

```
npm test                                                          # unit tests, Node 22.5+
MF413_SITE_DIR=/path/to/live-site-files node test/dev-server.js   # local end-to-end with a fake Waffo
```

## Known limits

- The PDF is built in the browser, so the paywall is enforced by page script; someone
  who edits the page's JavaScript can skip it. Enforcing it fully would mean building
  the PDF on the server, which conflicts with "your data never leaves your browser".
- An order unlocks only its own statement. Keep the tab open for free corrections
  and re-downloads; closing it discards the draft and its local order tokens.
- Waffo shows tax on top of the list price where it applies; the check compares the pre-tax list price.
