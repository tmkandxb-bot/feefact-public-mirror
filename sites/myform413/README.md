# MyForm413 deployment

The public site is deployed at [myform413.com](https://myform413.com/). The
checked-in launch page keeps filling and PDF downloads free; the payment Worker
in this mirror only supports Waffo Test Mode. Waffo approved the MyForm413 store
at 01:50 Singapore time, per the 04:00 update. Approval is not a switch to
Live: production callback configuration, cutover and small real-payment
acceptance remain with the requester and account owner.

See the [payment Worker README](worker/README.md#live-cutover-owner-only) for the
Live checklist. Leave the D1 database ID and real store slug pending until the
requester provides the exact values.

Wave 0A security headers, CSP, checkout URL allowlisting, the clear-all control,
and the Pages operations checklist are in [WAVE-0A-OPS.md](WAVE-0A-OPS.md).
`www.myform413.com` → apex is a required Cloudflare Zone Redirect Rule; Pages
`_redirects` cannot do domain-level redirects. This repository change does not
deploy the site or change live Cloudflare configuration.

## Static legal routes

### Previous diagnosis

The original report found that the site returned the homepage body with HTTP 200 for `/terms/`,
`/privacy/`, `/refund/`, `/terms/index.html`, and a random missing URL. In
contrast, `/sba-form-413/index.html` served the guide via a redirect to
`/sba-form-413/`. A missing policy file in the published bundle or a production
rewrite could explain those historical results. The repository's Wrangler configuration only routes
the payment API.

[Cloudflare Pages serves matching HTML before applying its SPA fallback](https://developers.cloudflare.com/pages/configuration/serving-pages/#single-page-application-spa-rendering).
A missing root `404.html` affects unmatched requests only. Adding it makes
random paths return 404 on Pages; it does not replace the three policy files.

### Before any future static bundle upload

This mirror is not a complete copy of the published site. For the legal routing
fix, overlay these files at the same paths in a copy of the current site's
complete static bundle. Do not replace that bundle with this directory.

| Public URL | File in the static bundle |
| --- | --- |
| `/terms/` | `terms/index.html` |
| `/privacy/` | `privacy/index.html` |
| `/refund/` | `refund/index.html` |
| Unmatched paths | `404.html` at the bundle root |

Preserve the homepage, shared `style.css`, wizard assets (including `app.js` and
the PDF assets), and existing pages, especially `/sba-form-413/` and
`/personal-financial-statement-template/`. Do not include the payment Worker,
tests, or other repository files in this overlay.

Before uploading, confirm that the static host is Pages and that no dashboard
rewrite, catch-all redirect, or Function serves the homepage instead of these
files. If the dashboard is using Workers Static Assets instead, this Pages
default does not apply; its separate asset config must use
`not_found_handling = "404-page"` rather than SPA fallback.

Before uploading, run the local HTTP acceptance test against the **actual
candidate bundle** from the repository root and paste the result into the PR:

```sh
MF413_STATIC_DIR=/absolute/path/to/assembled-bundle npm test -- sites/myform413/legal-routes.test.js
```

Without `MF413_STATIC_DIR`, CI tests only the mirror. The test models Pages'
HTML directory-index and root 404 behavior locally; it does not verify dashboard
settings or deploy anything.

### After the owner publishes a static bundle

Check the public responses by status, final URL, title, and body hash:

```sh
(
  set -e
  body=$(mktemp)
  trap 'rm -f "$body"' EXIT
  for path in / /terms/ /privacy/ /refund/ /terms/index.html /sba-form-413/ \
    /personal-financial-statement-template/ "/missing-$(uuidgen)/"; do
    printf '\n%s\n' "$path"
    curl -sSL --max-redirs 3 -A 'Mozilla/5.0' -H 'Accept: text/html' \
      -o "$body" -w '%{http_code} %{url_effective}\n' "https://myform413.com$path"
    sed -n 's:.*<title>\([^<]*\)</title>.*:\1:p' "$body"
    sha256sum "$body" | cut -d ' ' -f1
  done
)
```

- The homepage, three canonical policies, and both guides must return 200
  with distinct titles and body hashes. The policies must show **Terms of
  Use**, **Privacy Policy**, and **Refund Policy**, respectively. Check each
  policy's body and footer links, not just its status.
- On Pages, `/terms/index.html` redirects to `/terms/` and must have the same
  final title and body hash as `/terms/`, not those of the homepage.
- The random URL must return HTTP 404 and show **Page Not Found | MyForm413**,
  not the homepage.
