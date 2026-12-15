import { tiktokShopRefund, tiktokShopUsReferral } from "./fees";

export type Region = "US" | "UK" | "EU";

export type RatePreset = {
  /** Referral / commission rate in percent. */
  v: number;
  /** Select-option key when two presets share a rate. */
  k?: string;
  /** Sale amount above which `overRate` (percent) applies to the excess. */
  over?: number;
  overRate?: number;
  label: string;
  /** Official source. */
  source: string;
};

const US_TABLE = tiktokShopUsReferral.source;
const US_UPDATES = tiktokShopRefund.source;
const UK_SHEET = "https://seller-uk.tiktok.com/university/essay?knowledge_id=3315312175236897";
const EU_POLICY = "https://seller-it.tiktok.com/university/essay?knowledge_id=1743723416618774";

export const ratesVerified = "December 6, 2026";

/**
 * US High-Value Product Referral Fee Promotion (official page updated 12/01/2026): for listed categories,
 * the portion of the fee base above the category threshold ($3,000 / $4,500 in the presets below) is charged `rate` percent.
 * The page does not say what applies after `through` (未核实).
 * No preset for the $1,500 scope "Collectible Coins & Money": section 3 of the page has no base rate row for it (未核实).
 */
export const usHighValuePromo = { rate: 2.9, from: "October 30, 2026", through: "December 31, 2026" } as const;

/** "Rates verified" line of the copied breakdown in home.js. */
export const ratesVerifiedShort = "Dec 6, 2026";

/** Rate presets of the live TikTok Shop calculator (home, UK and EU pages share them). */
export const ratePresets: Record<Region, RatePreset[]> = {
  US: [
    { v: 6, label: "6% — official published table (categories with no high-value promotion, incl. Collectibles > Cultural Items, Entertainment)", source: US_TABLE },
    { v: 6, k: "6t3000", over: 3000, overRate: usHighValuePromo.rate, label: "6% — Sports Collectibles, new Trading Cards, Fashion Watches & Accessories, Luggage & Bags, Phones & Electronics, Computers & Office Equipment, Toys & Hobbies, Fashion Accessories, Tools & Hardware, Shoes, Sports Footwear (2.9% on the portion over $3,000, promotion through Dec 31, 2026)", source: US_TABLE },
    { v: 6, k: "6t4500", over: 4500, overRate: usHighValuePromo.rate, label: "6% — other Jewelry Accessories & Derivatives (2.9% on the portion over $4,500, promotion through Dec 31, 2026)", source: US_TABLE },
    { v: 5, over: 4500, overRate: usHighValuePromo.rate, label: "5% — Diamond, Gold, Jade, Platinum/Carat Gold, Ruby/Sapphire/Emerald jewelry (2.9% on the portion over $4,500, promotion through Dec 31, 2026)", source: US_TABLE },
    { v: 5, k: "5po4500", over: tiktokShopUsReferral.preOwned.threshold, overRate: usHighValuePromo.rate, label: "5% — Pre-Owned Collectible Trading Cards, Watches, Luggage & Bags, Refurbished Phones & Electronics, Footwear excl. Sneakers (2.9% on the portion over $4,500, promotion through Dec 31, 2026)", source: US_TABLE },
    { v: 5, k: "5sn", over: 3000, overRate: usHighValuePromo.rate, label: "5% — Pre-Owned Sneakers (2.9% on the portion over $3,000, promotion through Dec 31, 2026)", source: US_TABLE },
    { v: 5, k: "5flat", label: "5% — other Pre-Owned categories (no high-value promotion)", source: US_TABLE },
    { v: 3, label: "3% — US new seller promo (30 days after first order placed within 60 days of onboarding; no published end date)", source: US_UPDATES },
  ],
  UK: [
    { v: 9, label: "9% — UK standard", source: UK_SHEET },
    { v: 5, label: "5% — listed Electronics / Beauty & Personal Care device categories", source: UK_SHEET },
  ],
  EU: [
    { v: 9, label: "9% — EU standard (VAT included)", source: EU_POLICY },
    { v: 7, label: "7% — listed Electronics (incl. Beauty & Personal Care Electronics) when properly categorized (Poland: 5% from Oct 1, 2026)", source: EU_POLICY },
    { v: 5, label: "5% — Poland ONLY: listed Electronics (incl. Beauty & Personal Care Electronics) from Oct 1, 2026", source: EU_POLICY },
    { v: 4, label: "4% — EU new seller promo (60 days: FR, DE, ES, IT, IE; first-time EU sellers since Jun 15, 2026 after accepting Seller Center mission & listing 5+ in-stock products within 15 days)", source: EU_POLICY },
    { v: 2, label: "2% — EU new seller promo (90 days: PL, NL, BE, CZ, AT, GR, PT, HU; first-time EU sellers since Jun 15, 2026 after accepting Seller Center mission & listing 5+ in-stock products within 15 days)", source: EU_POLICY },
  ],
};

export type NetInput = {
  region: Region;
  price: number;
  /** Referral / commission rate in percent. */
  rate: number;
  cogs?: number;
  ship?: number;
  aff?: number;
  ads?: number;
  /** Return rate in percent, applied as an expected value. */
  ret?: number;
  fbt?: number;
  /** Shipping the buyer pays; part of the fee base. */
  bship?: number;
  over?: number;
  overRate?: number;
};

/** Per-sale expected net, matching `netFor` in src/live-calculator/*.js. */
export function netFor({ region, price, rate, cogs = 0, ship = 0, aff = 0, ads = 0, ret = 0, fbt = 0, bship = 0, over = 0, overRate = 0 }: NetInput) {
  const base = price + bship;
  const referral = over > 0 && base > over ? (over * rate + (base - over) * overRate) / 100 : (base * rate) / 100;
  const affAmt = (price * aff) / 100;
  const adsAmt = (price * ads) / 100;
  // The refund administration fee is a US rule; UK and EU refund the commission in full.
  const adminPer = region === "US" ? Math.min(referral * tiktokShopRefund.adminShareOfReferral, tiktokShopRefund.capPerSku) : 0;
  const frac = Math.min(Math.max(ret, 0), 100) / 100;
  const kept = base - referral - affAmt - cogs - ship - adsAmt - fbt;
  const returned = -adminPer - adsAmt - ship - fbt;
  const net = (1 - frac) * kept + frac * returned;
  const refKept = (1 - frac) * referral;
  const adminExp = frac * adminPer;
  const affExp = (1 - frac) * affAmt;
  const payout = (1 - frac) * (base - referral - affAmt - fbt) + frac * (-adminPer - fbt);
  return { referral, adminPer, adminExp, affAmt, affExp, adsAmt, refKept, referralExp: refKept + adminExp, revAdj: frac * (referral - adminPer), payout, net, kept, returned, frac };
}
