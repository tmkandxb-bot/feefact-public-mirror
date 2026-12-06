# Live TikTok Shop calculator scripts

Corrected copies of the inline calculator `<script>` of three feefact.com pages, whose static source is not in this repo:

| File | Live page |
|---|---|
| `home.js` | `/` |
| `uk.js` | `/tiktok-shop-fee-calculator-uk/` |
| `eu.js` | `/tiktok-shop-fee-calculator-eu/` |

Each file is the live script (fetched November 29, 2026) with only the calculator fixes for issues #2, #3, #5, #6, #46, #47 and #74 applied, and the unverified US 8% preset removed. The US presets follow the official table as updated 12/01/2026 (read December 6, 2026): the 3% over $10,000 tier is gone, and listed high-value categories are charged 2.9% on the portion above $3,000 / $4,500 from October 30 through December 31, 2026 (issues #89, #90, #91). The official page does not say what applies after December 31, 2026 (未核实), so re-check the presets then. There is no preset for the $1,500 scope "Collectible Coins & Money": the official table publishes no base rate row for it (未核实). `lib/tiktokShopCalculator.ts` holds the same presets with their official sources, and `lib/tiktokShopCalculator.test.ts` fails if the three scripts drift from it.

## Porting

1. Replace the calculator `<script>` body of each page with its file (on `/`, the waitlist-form script that follows it stays as is).
2. On `/`, delete `<button class="preset" id="presetNew" type="button">New seller · 3% promo</button>`: its handler is gone because the US 3% / 30-day rate is 未核实.
3. Page copy, tables and FAQ numbers are not part of these files.

Old shared links with `r=3`, `r=8` or `r=5po` open on the general 6% preset, so the seller picks the category again (`r=5po` used to mean every Pre-Owned category at 3% over $10,000). Presets that share a rate are saved by key: `r=6t3000`, `r=6t4500`, `r=5po4500`, `r=5sn`, `r=5flat`; `r=6` is the general 6% preset and `r=5` the jewelry 5% preset.
