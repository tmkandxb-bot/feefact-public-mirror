import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { calcPreOwnedReferralFee } from "./calc";
import { tiktokShopUsReferral } from "./fees";
import { netFor, ratePresets, ratesVerifiedShort, usHighValuePromo, type RatePreset, type Region } from "./tiktokShopCalculator";

type LiveNetFor = (...args: number[]) => ReturnType<typeof netFor>;

// Loads RATES and netFor out of a live inline script without touching the DOM.
function loadLive(page: string, region: Region) {
  const script = readFileSync(join(__dirname, "..", "src", "live-calculator", `${page}.js`), "utf8");
  const rates = script.match(/const RATES = \{[\s\S]*?\n\};/)?.[0];
  const fn = script.match(/function netFor\([\s\S]*?\n\}/)?.[0];
  if (!rates || !fn) throw new Error(`RATES or netFor missing in ${page}.js`);
  const live = new Function("region", `${rates}\n${fn}\nreturn { RATES, netFor };`)(region) as { RATES: Record<Region, RatePreset[]>; netFor: LiveNetFor };
  return { script, ...live };
}

const pages = ["home", "uk", "eu"] as const;

describe("TikTok Shop calculator rate presets", () => {
  it.each(pages)("%s.js presets match lib/tiktokShopCalculator.ts", page => {
    const { RATES } = loadLive(page, "US");
    const withoutSource = Object.fromEntries(Object.entries(ratePresets).map(([region, list]) => [region, list.map(({ source: _source, ...preset }) => preset)]));
    expect(RATES).toEqual(withoutSource);
  });

  it("includes the US 3% new-seller promo preset with eligibility conditions", () => {
    expect(ratePresets.US.map(p => p.v)).toEqual([6, 6, 6, 5, 5, 5, 5, 3]);
    const promo = ratePresets.US.find(p => p.v === 3)!;
    expect(promo.label).toContain("30 days after first order placed within 60 days of onboarding");
    expect(promo.label).toContain("no published end date");
  });

  it("keeps the five listed jewelry sub-categories on the US 5% preset (#3)", () => {
    expect(ratePresets.US[3].label).toMatch(/^5% — Diamond, Gold, Jade, Platinum\/Carat Gold, Ruby\/Sapphire\/Emerald jewelry /);
  });

  it("uses the published 2.9% high-value tiers and no 3% / $10,000 tier (#89, #90, #91)", () => {
    expect(ratePresets.US.map(p => [p.k ?? String(p.v), p.over ?? 0, p.overRate ?? 0])).toEqual([
      ["6", 0, 0], ["6t3000", 3000, 2.9], ["6t4500", 4500, 2.9],
      ["5", 4500, 2.9], ["5po4500", 4500, 2.9], ["5sn", 3000, 2.9], ["5flat", 0, 0], ["3", 0, 0],
    ]);
    for (const p of ratePresets.US) {
      expect(p.label).not.toMatch(/10,000|\b3% on/);
      if (p.over) expect(p.label).toContain("promotion through Dec 31, 2026");
    }
    expect(ratePresets.US[0].label).toContain("Cultural Items, Entertainment");
    // No official base rate is published for the $1,500 scope "Collectible Coins & Money", so there is no preset for it.
    expect(JSON.stringify(ratePresets.US)).not.toMatch(/1,500|Coins/);
    // Old shared links with r=5po (all Pre-Owned, 3% over $10,000) must not open on a new tier.
    expect(ratePresets.US.map(p => p.k)).not.toContain("5po");
    for (const page of pages) expect(loadLive(page, "US").script).not.toMatch(/k:'5po'|6t1500/);
    expect(loadLive("home", "US").script).toContain(`Rates verified ${ratesVerifiedShort} — https://feefact.com/`);
    // lib/fees.ts keeps the same listed pre-owned tier for calcPreOwnedReferralFee.
    expect(tiktokShopUsReferral.preOwned.threshold).toBe(4500);
    expect(tiktokShopUsReferral.preOwned.rate * 100).toBeCloseTo(5, 9);
    expect(tiktokShopUsReferral.preOwned.rateAboveThreshold * 100).toBeCloseTo(usHighValuePromo.rate, 9);
    expect(usHighValuePromo).toEqual({ rate: 2.9, from: "October 30, 2026", through: "December 31, 2026" });
  });

  it("splits the EU new-seller promo by country and adds category rates incl. Poland electronics (#6, #47)", () => {
    expect(ratePresets.EU.map(p => p.v)).toEqual([9, 7, 5, 4, 2]);
    expect(ratePresets.UK.map(p => p.v)).toEqual([9, 5]);
  });

  it("gives every preset an official source and has no reported 8% preset", () => {
    const all = Object.values(ratePresets).flat();
    for (const p of all) expect(p.source).toMatch(/^https:\/\/seller-(us|uk|it)\.tiktok\.com\//);
    expect(all.map(p => p.v)).not.toContain(8);
    for (const page of pages) {
      const { script } = loadLive(page, "US");
      expect(script).not.toMatch(/reported/i);
      expect(script).toContain("const altRate = v.rate+2;");
      expect(script).toContain("Scenario check (hypothetical)");
      expect(script).toContain("not a fee change TikTok Shop has published or announced for your category");
    }
  });
});

describe("netFor", () => {
  it("includes buyer-paid shipping in the referral fee base (#2)", () => {
    expect(netFor({ region: "US", price: 29.99, rate: 6, bship: 3.99 }).referral).toBeCloseTo(2.04, 2);
    expect(netFor({ region: "US", price: 29.99, rate: 6 }).referral).toBeCloseTo(1.8, 2);
  });

  it("charges 2.9% on the portion above the category threshold (#89, #90, #91)", () => {
    const referral = (key: string, price: number, bship = 0) => {
      const tier = ratePresets.US.find(p => (p.k ?? String(p.v)) === key)!;
      return netFor({ region: "US", price, bship, rate: tier.v, over: tier.over, overRate: tier.overRate }).referral;
    };
    // The official page's own examples: 6% base, $3,000 threshold, $5,000 and $4,000 bases.
    expect(referral("6t3000", 5000)).toBeCloseTo(238, 9);
    expect(referral("6t3000", 4000)).toBeCloseTo(209, 9);
    expect(referral("6t3000", 12000)).toBeCloseTo(441, 9);
    expect(referral("6t3000", 3000)).toBeCloseTo(180, 9);
    expect(referral("6t4500", 5000)).toBeCloseTo(284.5, 9);
    expect(referral("5", 5000)).toBeCloseTo(239.5, 9);
    expect(referral("5po4500", 12000)).toBeCloseTo(442.5, 9);
    expect(referral("5po4500", 12000)).toBeCloseTo(calcPreOwnedReferralFee(12000), 9);
    expect(referral("5sn", 12000)).toBeCloseTo(411, 9);
    // No tier: unlisted categories, incl. Collectibles > Cultural Items and Entertainment, and other Pre-Owned rows.
    expect(referral("6", 12000)).toBe(720);
    expect(referral("5flat", 12000)).toBe(600);
    // The threshold applies to the fee base, which includes buyer-paid shipping.
    expect(referral("6t3000", 4990, 10)).toBeCloseTo(238, 9);
  });

  it("applies the refund administration fee in the US only (#5)", () => {
    const us = netFor({ region: "US", price: 100, rate: 6, ret: 100 });
    expect(us.adminPer).toBeCloseTo(1.2, 10);
    expect(netFor({ region: "US", price: 500, rate: 6, ret: 100 }).adminPer).toBe(5);
    for (const region of ["UK", "EU"] as const) {
      const r = netFor({ region, price: 100, rate: 9, ret: 100 });
      expect(r.adminPer).toBe(0);
      expect(r.adminExp).toBe(0);
      expect(r.net).toBe(0);
    }
  });

  it.each(pages)("matches the live %s.js netFor", page => {
    const cases = [
      { price: 35, rate: 6, cogs: 8, ship: 3.5, aff: 5, ads: 15, ret: 10, fbt: 0, bship: 3.99, over: 0, overRate: 0 },
      { price: 12000, rate: 5, cogs: 7000, ship: 20, aff: 0, ads: 2, ret: 5, fbt: 3, bship: 15, over: 10000, overRate: 3 },
      { price: 49.99, rate: 2, cogs: 12, ship: 4, aff: 10, ads: 8, ret: 20, fbt: 0, bship: 0, over: 0, overRate: 0 },
    ];
    for (const region of ["US", "UK", "EU"] as const) {
      const live = loadLive(page, region).netFor;
      for (const c of cases) {
        const expected = netFor({ region, ...c });
        const actual = live(c.price, c.rate, c.cogs, c.ship, c.aff, c.ads, c.ret, c.fbt, c.bship, c.over, c.overRate);
        for (const key of Object.keys(expected) as (keyof typeof expected)[]) expect(actual[key]).toBeCloseTo(expected[key], 9);
      }
    }
  });

  it("keeps buyer-paid shipping and the tier in the scenario check and the copied breakdown", () => {
    for (const page of pages) {
      const { script } = loadLive(page, "US");
      expect(script).toContain("netFor(v.price,altRate,v.cogs,v.ship,v.aff,v.ads,v.ret,v.fbt,v.bs,v.over,v.overRate)");
      expect(script).not.toMatch(/r\.admin\b/);
    }
  });
});
