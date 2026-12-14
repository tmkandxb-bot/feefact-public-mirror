# MyForm413 static legal routes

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

[Cloudflare Pages serves matching HTML and uses a top-level `404.html` to disable
its default SPA fallback](https://developers.cloudflare.com/pages/configuration/serving-pages/).
The checked-in Wrangler config is for the payment API, not this static site.
Before uploading, confirm that the static host is Pages and that no dashboard
rewrite, catch-all redirect, or Function serves the homepage instead of these
files. If the dashboard is using Workers Static Assets instead, this Pages
default does not apply; its separate asset config must use
`not_found_handling = "404-page"` rather than SPA fallback.

Run the local HTTP acceptance test from the repository root:

```sh
npm test -- sites/myform413/legal-routes.test.js
MF413_STATIC_DIR=/absolute/path/to/assembled-bundle npm test -- sites/myform413/legal-routes.test.js
```

The first command checks the mirror in CI; the second checks the actual staged
asset tree before upload. Both use a local server that models the Pages HTML
directory-index and root 404 behavior; neither reads dashboard settings or
deploys anything. After the owner deploys, recheck the homepage and both live-only
guides, verify the three policies by title, body and footer links (not just HTTP
200), and confirm an unused path returns HTTP 404.
