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
  /** Official source, or null when the rate is 未核实 (not on an official page). */
  source: string | null;
};

const US_TABLE = tiktokShopUsReferral.source;
const UK_SHEET = "https://seller-uk.tiktok.com/university/essay?knowledge_id=3315312175236897";
const EU_POLICY = "https://seller-it.tiktok.com/university/essay?knowledge_id=1743723416618774";

export const ratesVerified = "November 29, 2026";

/** Rate presets of the live TikTok Shop calculator (home, UK and EU pages share them). */
export const ratePresets: Record<Region, RatePreset[]> = {
  US: [
    { v: 6, label: "6% — official published table (for Collectibles, pick the Collectibles preset)", source: US_TABLE },
    {
      v: tiktokShopUsReferral.collectibles.rate * 100,
      k: "6co",
      over: tiktokShopUsReferral.collectibles.threshold,
      overRate: tiktokShopUsReferral.collectibles.rateAboveThreshold * 100,
      label: "6% — Collectibles (3% on the portion over $10,000)",
      source: US_TABLE,
    },
    { v: 8, label: "8% — reported from Aug 2026", source: null },
    { v: 5, label: `5% — ${tiktokShopUsReferral.reducedJewelry.slice(0, -1).join(", ")}, ${tiktokShopUsReferral.reducedJewelry.at(-1)} jewelry`, source: US_TABLE },
    {
      v: tiktokShopUsReferral.preOwned.rate * 100,
      k: "5po",
      over: tiktokShopUsReferral.preOwned.threshold,
      overRate: tiktokShopUsReferral.preOwned.rateAboveThreshold * 100,
      label: "5% — pre-owned (3% on the portion over $10,000)",
      source: US_TABLE,
    },
  ],
  UK: [
    { v: 9, label: "9% — UK standard", source: UK_SHEET },
    { v: 5, label: "5% — listed Electronics / Beauty & Personal Care device categories", source: UK_SHEET },
  ],
  EU: [
    { v: 9, label: "9% — EU standard", source: EU_POLICY },
    { v: 7, label: "7% — listed Electronics categories", source: EU_POLICY },
    { v: 4, label: "4% — new seller promo (60 days: FR, DE, ES, IT, IE)", source: EU_POLICY },
    { v: 2, label: "2% — new seller promo (90 days: PL, NL, BE, CZ, AT, GR, PT, HU)", source: EU_POLICY },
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
