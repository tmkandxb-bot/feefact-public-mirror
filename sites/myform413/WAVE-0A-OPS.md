# MyForm413 Wave 0A operations checklist

This file is documentation only. Do not deploy from this branch, and do not
change payment amounts, Waffo signature verification, webhooks, or the order
state machine as part of Wave 0A. Do not change live Cloudflare configuration
from this repository change.

## 1. Disable Cloudflare Pages Web Analytics

Code already omits `cloudflareinsights.com` and `beacon.min.js`. The site CSP
does not allow `static.cloudflareinsights.com`. After the owner publishes this
static bundle, turn analytics off in the dashboard so Pages cannot inject a
beacon later:

1. Open the Cloudflare dashboard.
2. Go to **Workers & Pages → myform413 → Settings / Metrics → Web Analytics**.
3. Choose **Disable**.

Confirm the live HTML has no beacon:

```sh
curl -sSL -A 'Mozilla/5.0' -D - -o /tmp/myform413-home.html https://myform413.com/ \
  | tr -d '\r' | grep -Ei 'HTTP/|content-security-policy|strict-transport-security|referrer-policy|x-frame-options'
grep -Ei 'cloudflareinsights|beacon\.min\.js' /tmp/myform413-home.html && echo 'beacon still present' || echo 'no analytics beacon in HTML'
```

The homepage response must include the Wave 0A security headers and a CSP with
`script-src 'self'` and no `'unsafe-inline'` / `'unsafe-eval'`.

## 2. www → apex 301 is a required Zone Redirect Rule

Cloudflare Pages does **not** support domain-level redirects in `_redirects`.
A `www.myform413.com` rule in that file is ignored at deploy time and produces
a build warning. This branch therefore does not ship `_redirects`.

**REQUIRED before or at the same time as publish** (this is a mandatory
precondition, not a fallback): create a Cloudflare Zone **Single Redirect
Rule** or **Bulk Redirects** entry on the `myform413.com` zone.

Rule condition:

- Hostname equals `www.myform413.com`
- Path matches `/*` (preserve the path and query string)

Target expression:

- `https://myform413.com/${uri}`  
  or the equivalent splat form `https://myform413.com/${1}`
- Status **301**
- Preserve query string

Dashboard path: **Rules → Redirect Rules** (Single Redirect) or **Bulk
Redirects**. This checklist does not change the live zone.

Acceptance after the owner publishes and enables the zone rule:

```sh
curl -sSI -A 'Mozilla/5.0' https://www.myform413.com/ | tr -d '\r' | grep -Ei 'HTTP/|location:'
curl -sSI -A 'Mozilla/5.0' http://www.myform413.com/privacy/ | tr -d '\r' | grep -Ei 'HTTP/|location:'
curl -sSI -A 'Mozilla/5.0' https://www.myform413.com/sba-form-413/?utm_source=check | tr -d '\r' | grep -Ei 'HTTP/|location:'
```

Each response must be `301` to the matching `https://myform413.com/...` URL.

## 3. Frontend paywall option A

Wave 0A keeps option A:

- The browser still builds the official Form 413 PDF locally with `pdf-lib`.
- SSN and financial answers stay in the browser; they are not uploaded for PDF
  rendering. Drafts written to `sessionStorage` or `localStorage` omit
  `personal.ssn`. Corrupt stored JSON is deleted and does not throw.
- `#downloadBtn` stays `data-download-mode="live-checkout"`.
- Download unlocks only after `/api/order-status` returns `paid: true` for the
  current applicant hash. A `?paid=1` query string or a local boolean is not
  enough.
- Changing the applicant name relocks the download button until the server
  confirms payment for the new name.
- Checkout redirects only to `https://checkout.waffo.ai` or
  `https://pancake.waffo.ai` on the default HTTPS port. Non-standard ports
  such as `https://checkout.waffo.ai:8443/...` are rejected.
- **Clear all data** asks for confirmation first. Cancel leaves the form,
  drafts, and paid-download credentials unchanged. Confirm clears those
  browser values and empties the paywall email and recovery-code inputs.

Tradeoff: a person who edits this site's JavaScript can still skip the browser
paywall, because the PDF is assembled locally. Closing that gap would require
server-side PDF rendering and uploading form answers, which conflicts with
keeping SSN and financial data off the server. Prices remain **$29** per
statement and **$19** for a first statement.

## 4. Header and CSP acceptance after publish

Cloudflare Pages `_headers` applies only to static assets. It does **not**
cover Worker `/api/*` routes. Worker responses already send
`Cache-Control: no-store`.

```sh
curl -sSI -A 'Mozilla/5.0' https://myform413.com/ | tr -d '\r'
curl -sSI -A 'Mozilla/5.0' https://myform413.com/sba-form-413/ | tr -d '\r'
curl -sSI -A 'Mozilla/5.0' https://myform413.com/ | tr -d '\r' | grep -i '^access-control-allow-origin:' || echo 'no Access-Control-Allow-Origin on HTML'
```

Expect HSTS, `nosniff`, `DENY`, `Referrer-Policy: no-referrer`, the listed
Permissions-Policy, COOP/CORP `same-origin`, and the Wave 0A CSP. The HTML
response must **not** include `Access-Control-Allow-Origin: *`.
