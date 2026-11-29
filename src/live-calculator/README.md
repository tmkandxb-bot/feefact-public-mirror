# Live TikTok Shop calculator scripts

Corrected copies of the inline calculator `<script>` of three feefact.com pages, whose static source is not in this repo:

| File | Live page |
|---|---|
| `home.js` | `/` |
| `uk.js` | `/tiktok-shop-fee-calculator-uk/` |
| `eu.js` | `/tiktok-shop-fee-calculator-eu/` |

Each file is the live script (fetched November 29, 2026) with only the calculator fixes for issues #2, #3, #5, #6, #46, #47 and #74 applied, and the unverified US 8% preset removed. `lib/tiktokShopCalculator.ts` holds the same presets with their official sources, and `lib/tiktokShopCalculator.test.ts` fails if the three scripts drift from it.

## Porting

1. Replace the calculator `<script>` body of each page with its file (on `/`, the waitlist-form script that follows it stays as is).
2. On `/`, delete `<button class="preset" id="presetNew" type="button">New seller · 3% promo</button>`: its handler is gone because the US 3% / 30-day rate is 未核实.
3. Page copy, tables and FAQ numbers are not part of these files.

Old shared links with `r=3` or `r=8` open on the 6% preset; `r=5` opens the jewelry 5% preset; the pre-owned preset is saved as `r=5po` and the Collectibles preset as `r=6co` (`r=6` stays the general 6% preset).
