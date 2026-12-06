# Task PAGE-413-sitewide-nav — MyForm413 header and footer navigation for the first-batch pages

Source: the owner's 18-page framework for myform413.com (2026-11-23): while the
first-batch pages are drafted, add their entries to the header and footer.

## Scope
The homepage (`sites/myform413/index.html`) and the 11 first-batch pages:
`/sba-form-413-instructions/`, `/sba-form-413-mistakes/`, `/net-worth-calculator/`,
`/sba-form-413-example/`, `/sba-form-413-faq/` and its three single-question pages,
`/pricing/`, `/security/`, `/about/`. This is not the whole site.

Out of scope:
- `/personal-financial-statement-for-sba-loan/` and the second-batch pages
  (`/sba-7a-personal-financial-statement/`, `/sba-504-personal-financial-statement/`,
  `/sba-disaster-loan-form-413/`, `/how-to-calculate-net-worth-for-sba-loan/`):
  not linked from the nav and not edited; they keep the old two-link header.
- `/sba-form-413/` and `/personal-financial-statement-template/`: their source and
  `/style.css` are not in this mirror, so they cannot be changed here.

## Deliverables
1. Header nav (7 links, same order on every page in scope): Form 413 Guide,
   Instructions, Example, Net Worth Calculator, PFS Template, FAQ, Pricing.
2. Footer nav (15 links): Form 413 wizard, Form 413 Guide, Instructions, Example,
   Common Mistakes, Net Worth Calculator, PFS Template, FAQ, the three
   single-question FAQ pages, Pricing, Security, About, Sitemap.
3. `aria-current="page"` on the current page's link.
4. `sites/myform413/nav.css`: the header wraps on narrow screens; footer link row.
5. Homepage privacy wording limited to form answers ("Your form answers stay in
   your browser"), because checkout stores a payment email on the server.

## Constraints
- No new fee, price or SBA claims; no change to H1, title, canonical or URLs.
- Merge after the page PRs. The live site serves the homepage (HTTP 200) for a
  path that does not exist yet, so an entry merged early lands on homepage content.
- The checkout PR (#49) edits the same homepage lines; whichever merges later rebases.

## Checks
- Every header and footer link resolves to its own page on the branch.
- No horizontal overflow at 375px.
- Rescan date: 2026-12-06. Post-launch recheck: 1 to 2 weeks after the merge
  (by 2026-12-20 if merged by 2026-12-06): each entry lands on its own page on
  the live site, and the pages appear in the sitemap.
