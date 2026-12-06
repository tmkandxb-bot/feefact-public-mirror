# FeeFact: five-page Worker asset handoff

This is a one-time export based on mirror main `361bbc39e2a0ed956db33e5eecd1ff8efbef731c` and the source revisions in PR #101. It combines five pre-rendered Next pages with the public production site header and footer and preserves existing CTA and related-tool link destinations without duplicating groups. `app/` and `lib/` remain the source for fee content; do not edit rates in this snapshot. The HTML embeds its CSS and contains no runtime JS, Next chunks, fonts, or image asset dependencies. FAQ JSON-LD is included as data, not as executable JavaScript.

## Apply and preview (site owner)

1. From this directory run `sha256sum -c SHA256SUMS`. Each manifest entry maps `site/<route>/index.html` here to `feefact-deploy/site/<route>/index.html`. Copy **only those five files** into a staging copy of the current bundle, retaining its `wrangler.toml`, other routes, assets and sitemap. Do not deploy this directory or the entire Next export.
2. From the staged `feefact-deploy/` directory run `npx wrangler deployments list --config wrangler.toml --name feefact` and record the current production version ID for rollback. Run `npx wrangler versions upload --config wrangler.toml --name feefact` to upload without promotion. The config should point to `./site`. Use the preview Version URL; if disabled, enable `preview_urls` per the [Cloudflare documentation](https://developers.cloudflare.com/workers/versions-and-deployments/version-urls/). Version URLs share production bindings: preview static pages without writing production data.
3. On the preview check the five canonical routes, referral tiers, EU eligibility, refund tables, FBT rates, mobile table scrolling, and navigation into untouched pages. Also spot-check a live-only page, the homepage, and sitemap. Keep the existing bundle and the old version ID. If there's no working preview, do not deploy. After approval, promote the tested version with `npx wrangler versions deploy "<NEW_VERSION_ID>@100%" --config wrangler.toml --name feefact` and repeat the checks on feefact.com. If verification fails, use `npx wrangler rollback "<OLD_VERSION_ID>" --config wrangler.toml --name feefact` and verify the restored routes.

## Production → export review

| Route | Production before → static export |
| --- | --- |
| Referral fee | Replaces the reported 8% and its $0.70/$70/$840 scenarios with the official US 6%/5% category rates, retaining UK/EU 9% and detailing the listed EU electronics 7% exception. Uses the eligible product’s fee base in one sub-order, including buyer-paid shipping, for the 2.9% tier above eligible $1,500/$3,000/$4,500 thresholds through Dec 31; the $5,000 fee base at a $3,000 threshold remains $238.00. |
| New-seller referral fee | US 3%/30-day promotion, savings and 8% scenarios → no new-seller rate in the US official category table. EU eligibility is spelled out: 4%/60 days or 2%/90 days, then 9% for most categories or 7% for eligible electronics; a €35 order is €1.40 or €0.70 vs €3.15 at 9%. UK 9% remains the standard; no reduced UK rate is quoted. |
| Fee changes | Removes the reported 8% entry and unsupported US 3% new-seller claim; replaces the live Nov 1.09% US pre-order assertion with main's July eligibility change that states no fee change. Retains 2.9% high-value and the separate Q4 LIVE Auction reduction (4%/3%, $400,000 weekly qualified-sales cap), not a Black Friday daily auction rate. Expands the official dated log and examples. |
| Refund fee | Keeps 20% of the referral fee capped at $5 per SKU for most US refunds, documents exemptions and return-shipping rules, and removes the 3%/8% columns, $833.33/$312.50 thresholds and related examples. The 5%/$500 and 6%/$416.67 thresholds remain; the $35 example at 6% is still $0.42. |
| Shipping fees | Drops 8% referral and net columns (e.g. $0.80 fee/$4.39 kept on a $9.99 order). At 6%, the same order remains $0.60/$4.59 with $4.80 shipping; the break-even example still uses $14.14 vs $10.39 kept and about 36% more orders. Adds the Nov 1 FBT rate card, retaining the distinct Nov 10 date in the exit-fee section. |

All five retain their production canonical and Open Graph URL, and existing link destinations; referral and new-seller titles and outdated related-card text change intentionally. Descriptions and Open Graph descriptions follow the merged content. Headings in those two pages are reorganized around official fees and the dated policy rather than the removed US claims. There is no sitemap change.

The five pages use December 6, 2026 for FeeFact’s verification date, including the header, article, footer, FAQs and source read notes. The verification date records the source review, not the deploy date. The refund guide cites the November 23, 2026 update to TikTok’s return policy; its return-shipping table and the policy effective dates are unchanged.

## Pre-PR QA (manual §8)

1. Keyword metrics (KDROI/KGR/difficulty): 未核实.
2. Titles: 52 / 51 / 52 / 51 / 43 characters in the route order above, all under 60.
3. Each page has a relevant description and no meta keywords.
4. Each has one H1, aligned with the title.
5. All five exceed 600 English words; formal keyword-density figures 未核实.
6. Existing fee-guide refresh; owner requested no new modules. The complete 12-module core-page format 未核实; these exports are not a new core-page build.
7. Visible FAQ/JSON-LD: 9 / 5 / 7 / 6 / 8; independent user-question provenance 未核实.
8. Existing CTA and trust/footer text retained or corrected; three independent classes of social proof 未核实, none fabricated.
9. Topic synonyms appear in the content (e.g. referral fee / commission, refund admin fee / administration fee, FBT / Fulfilled by TikTok).
10. Image alt and dimensions: not applicable; no content images.
11. Existing internal destinations retained, including homepage, calculator and settlement checker. Site-wide incoming anchor coverage 未核实.
12. Site-wide click depth 未核实.
13. Self-canonical retained on each page.
14. Existing lowercase trailing-slash URLs retained; no new public routes.
15. Server-pre-rendered HTML, readable without JS. Cloudflare Pages root 404 check not applicable to this Worker patch.
16. No locale routes added; translation QA not applicable.
17. SERP top 10 comparison 未核实. Concrete content additions include threshold examples, country-by-country eligibility, return-shipping rules and the FBT rate card.
18. UGC detail noindex/robots not applicable; no UGC pages added.
19. GSC, Crawler Hints and IndexNow 未核实; no production access.
20. Screaming Frog pre/post crawls 未核实. For a December 6, 2026 launch, schedule the rescan for December 7 and the review for December 20, 2026. For a December 7 launch, schedule the rescan for December 8 and the review for December 21, 2026. If launch moves, use D+1 and D+14.

Production bundle, Worker preview and deployment remain owner-side; the five static files were checked locally, not against the staged bundle.
